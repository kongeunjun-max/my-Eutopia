import { env } from "cloudflare:workers";
import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, mutationGuard } from "@/lib/api";
import { audit, getDatabase } from "@/lib/database";
import { sha256 } from "@/lib/security";

type Context = { params: Promise<{ id: string }> };

type MediaAccessRow = {
  id: string;
  ownerUserId: string;
  archiveEntryId: string;
  storageKey: string;
  mimeType: string;
  originalFilename: string;
  altText: string;
  authorUserId: string;
  visibility: string;
  entryStatus: string;
  entryDeletedAt: string | null;
  publicPageEnabled: number;
  lifecycleStatus: string;
};

async function mediaRow(id: string): Promise<MediaAccessRow | null> {
  const db = await getDatabase();
  return db
    .prepare(
      `SELECT m.id, m.owner_user_id AS ownerUserId,
       m.archive_entry_id AS archiveEntryId, m.storage_key AS storageKey,
       m.mime_type AS mimeType, m.original_filename AS originalFilename,
       m.alt_text AS altText, e.author_user_id AS authorUserId,
       e.visibility, e.status AS entryStatus, e.deleted_at AS entryDeletedAt,
       p.public_page_enabled AS publicPageEnabled,
       p.lifecycle_status AS lifecycleStatus
       FROM media_assets m
       JOIN archive_entries e ON e.id = m.archive_entry_id
       JOIN person_profiles p ON p.id = e.profile_id
       WHERE m.id = ? AND m.deleted_at IS NULL AND m.upload_status = 'READY'`,
    )
    .bind(id)
    .first<MediaAccessRow>();
}

export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  const row = await mediaRow(id);
  if (!row) return apiError(404, "NOT_FOUND", "사진을 찾을 수 없습니다.");
  const user = await getOptionalAppUser();
  let allowed = user?.id === row.authorUserId || user?.role === "ADMIN";
  const isPublic =
    row.publicPageEnabled === 1 &&
    row.entryStatus === "PUBLISHED" &&
    !row.entryDeletedAt &&
    ["PUBLIC", "PUBLIC_DISCOVERABLE"].includes(row.visibility) &&
    !["UNDER_REVIEW", "ARCHIVED"].includes(row.lifecycleStatus);
  allowed ||= isPublic;

  if (!allowed && row.visibility === "LINK") {
    const token = new URL(request.url).searchParams.get("token");
    if (token) {
      const db = await getDatabase();
      const tokenHash = await sha256(token);
      const shared = await db
        .prepare(
          `SELECT id FROM share_tokens
           WHERE entry_id = ? AND token_hash = ? AND revoked_at IS NULL
           AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)`,
        )
        .bind(row.archiveEntryId, tokenHash)
        .first<{ id: string }>();
      allowed = Boolean(shared);
    }
  }
  if (!allowed) return apiError(404, "NOT_FOUND", "사진을 찾을 수 없습니다.");

  const bucket = env.MEDIA as R2Bucket | undefined;
  const object = await bucket?.get(row.storageKey);
  if (!object) return apiError(404, "NOT_FOUND", "사진 파일을 찾을 수 없습니다.");
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Content-Type", row.mimeType);
  headers.set("Content-Disposition", `inline; filename="memory-image"`);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set(
    "Cache-Control",
    isPublic ? "public, max-age=3600" : "private, no-store",
  );
  return new Response(object.body, { headers });
}

export async function DELETE(request: Request, { params }: Context) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const { id } = await params;
  const row = await mediaRow(id);
  if (!row || row.ownerUserId !== user.id) {
    return apiError(404, "NOT_FOUND", "사진을 찾을 수 없습니다.");
  }
  const db = await getDatabase();
  const bucket = env.MEDIA as R2Bucket | undefined;
  await bucket?.delete(row.storageKey);
  await db
    .prepare(
      "UPDATE media_assets SET deleted_at = CURRENT_TIMESTAMP, upload_status = 'DELETED' WHERE id = ?",
    )
    .bind(id)
    .run();
  await audit(user.id, "MEDIA_DELETED", "MediaAsset", id);
  return apiSuccess({ deleted: true });
}
