import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import { audit, getDatabase, getEntryById } from "@/lib/database";
import { newId, randomToken, sha256 } from "@/lib/security";

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
    const payload = (await request.json()) as { entryId?: string };
    if (!payload.entryId) {
      return apiError(400, "BAD_REQUEST", "공유할 기록을 확인할 수 없습니다.");
    }
    const entry = await getEntryById(payload.entryId);
    if (!entry || entry.authorUserId !== user.id || entry.deletedAt) {
      return apiError(404, "NOT_FOUND", "기록을 찾을 수 없습니다.");
    }
    if (entry.status !== "PUBLISHED") {
      return apiError(
        409,
        "CONFLICT",
        "링크를 만들기 전에 기록을 발행해 주세요.",
      );
    }
    const token = randomToken();
    const tokenHash = await sha256(token);
    const id = newId("share");
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    const db = await getDatabase();
    await db.batch([
      db
        .prepare(
          "UPDATE share_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE entry_id = ? AND revoked_at IS NULL",
        )
        .bind(entry.id),
      db
        .prepare(
          `INSERT INTO share_tokens
           (id, entry_id, owner_user_id, token_hash, expires_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(id, entry.id, user.id, tokenHash, expiresAt),
      db
        .prepare(
          "UPDATE archive_entries SET visibility = 'LINK', discoverable = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        )
        .bind(entry.id),
    ]);
    await audit(user.id, "SHARE_TOKEN_CREATED", "ArchiveEntry", entry.id);
    return apiSuccess({ path: `/share/${token}`, expiresAt }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const entryId = new URL(request.url).searchParams.get("entryId");
  if (!entryId) return apiError(400, "BAD_REQUEST", "공유 기록을 확인할 수 없습니다.");
  const entry = await getEntryById(entryId);
  if (!entry || entry.authorUserId !== user.id) {
    return apiError(404, "NOT_FOUND", "기록을 찾을 수 없습니다.");
  }
  const db = await getDatabase();
  await db
    .prepare(
      "UPDATE share_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE entry_id = ? AND revoked_at IS NULL",
    )
    .bind(entryId)
    .run();
  await audit(user.id, "SHARE_TOKEN_REVOKED", "ArchiveEntry", entryId);
  return apiSuccess({ revoked: true });
}
