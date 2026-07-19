import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import { consumeRateLimit, getDatabase } from "@/lib/database";
import { newId, sha256 } from "@/lib/security";
import { reportInputSchema } from "@/lib/validation";

export async function GET() {
  const user = await getOptionalAppUser();
  if (!user || user.role !== "ADMIN") {
    return apiError(403, "FORBIDDEN", "관리자 권한이 필요합니다.");
  }
  const db = await getDatabase();
  const rows = await db
    .prepare(
      `SELECT r.id, r.category, r.description, r.status,
       r.profile_id AS profileId, r.archive_entry_id AS archiveEntryId,
       r.created_at AS createdAt, p.display_name AS profileName,
       e.title AS entryTitle
       FROM reports r
       LEFT JOIN person_profiles p ON p.id = r.profile_id
       LEFT JOIN archive_entries e ON e.id = r.archive_entry_id
       ORDER BY CASE r.status WHEN 'OPEN' THEN 0 WHEN 'REVIEWING' THEN 1 ELSE 2 END,
       r.created_at DESC`,
    )
    .all();
  return apiSuccess({ reports: rows.results });
}

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    const input = reportInputSchema.parse(await request.json());
    if (!input.profileId && !input.archiveEntryId) {
      return apiError(400, "BAD_REQUEST", "신고 대상을 확인할 수 없습니다.");
    }
    const fingerprint = user?.id
      ? user.id
      : await sha256(
          `${request.headers.get("cf-connecting-ip") ?? "anonymous"}:${request.headers.get("user-agent") ?? ""}`,
        );
    if (!(await consumeRateLimit(`report:${fingerprint}`, 5, 60 * 60 * 1000))) {
      return apiError(
        429,
        "RATE_LIMITED",
        "신고가 접수되었습니다. 잠시 뒤 다시 이용해주세요.",
      );
    }
    const id = newId("report");
    const db = await getDatabase();
    await db
      .prepare(
        `INSERT INTO reports
         (id, reporter_user_id, profile_id, archive_entry_id, category, description)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        user?.id ?? null,
        input.profileId ?? null,
        input.archiveEntryId ?? null,
        input.category,
        input.description,
      )
      .run();
    return apiSuccess(
      {
        id,
        message:
          "신고를 접수했습니다. 안전을 위해 필요한 경우 먼저 임시 비공개 후 검토합니다.",
      },
      201,
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
