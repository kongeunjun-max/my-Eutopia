import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import { audit, getDatabase } from "@/lib/database";
import { adminReportActionSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    if (!user || user.role !== "ADMIN") {
      return apiError(403, "FORBIDDEN", "관리자 권한이 필요합니다.");
    }
    const { id } = await params;
    const input = adminReportActionSchema.parse(await request.json());
    const db = await getDatabase();
    const report = await db
      .prepare(
        `SELECT id, profile_id AS profileId, archive_entry_id AS archiveEntryId
         FROM reports WHERE id = ?`,
      )
      .bind(id)
      .first<{ id: string; profileId: string | null; archiveEntryId: string | null }>();
    if (!report) return apiError(404, "NOT_FOUND", "신고를 찾을 수 없습니다.");
    const status =
      input.action === "DISMISS"
        ? "DISMISSED"
        : input.action === "HIDE"
          ? "RESOLVED"
          : "REVIEWING";
    const statements = [
      db
        .prepare(
          `UPDATE reports SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP,
           resolution = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        )
        .bind(status, user.id, input.resolution, id),
    ];
    if (input.action === "HIDE" && report.archiveEntryId) {
      statements.push(
        db
          .prepare(
            `UPDATE archive_entries SET status = 'UNDER_REVIEW',
             updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          )
          .bind(report.archiveEntryId),
      );
    } else if (input.action === "HIDE" && report.profileId) {
      statements.push(
        db
          .prepare(
            `UPDATE person_profiles SET lifecycle_status = 'UNDER_REVIEW',
             updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          )
          .bind(report.profileId),
      );
    }
    await db.batch(statements);
    await audit(user.id, `REPORT_${input.action}`, "Report", id, {
      resolution: input.resolution,
    });
    return apiSuccess({ status });
  } catch (error) {
    return handleRouteError(error);
  }
}
