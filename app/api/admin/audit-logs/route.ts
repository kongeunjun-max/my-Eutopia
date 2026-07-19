import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api";
import { getDatabase } from "@/lib/database";

export async function GET(request: Request) {
  const user = await getOptionalAppUser();
  if (!user || user.role !== "ADMIN") {
    return apiError(403, "FORBIDDEN", "관리자 권한이 필요합니다.");
  }
  const search = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const db = await getDatabase();
  const rows = search
    ? await db
        .prepare(
          `SELECT id, actor_user_id AS actorUserId, action, entity_type AS entityType,
           entity_id AS entityId, metadata, created_at AS createdAt
           FROM audit_logs
           WHERE action LIKE ? OR entity_id LIKE ?
           ORDER BY created_at DESC LIMIT 100`,
        )
        .bind(`%${search}%`, `%${search}%`)
        .all()
    : await db
        .prepare(
          `SELECT id, actor_user_id AS actorUserId, action, entity_type AS entityType,
           entity_id AS entityId, metadata, created_at AS createdAt
           FROM audit_logs ORDER BY created_at DESC LIMIT 100`,
        )
        .all();
  return apiSuccess({ logs: rows.results });
}
