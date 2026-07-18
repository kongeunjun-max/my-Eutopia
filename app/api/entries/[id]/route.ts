import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import {
  audit,
  getDatabase,
  getEntryById,
  getMediaForEntry,
  getProfileByUserId,
} from "@/lib/database";
import { canEditEntry, normalizeVisibility } from "@/lib/policies";
import { entryInputSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Context) {
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const { id } = await params;
  const entry = await getEntryById(id);
  if (!entry || entry.authorUserId !== user.id || entry.deletedAt) {
    return apiError(404, "NOT_FOUND", "기록을 찾을 수 없습니다.");
  }
  return apiSuccess({ entry, media: await getMediaForEntry(id) });
}

export async function PATCH(request: Request, { params }: Context) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
    const { id } = await params;
    const entry = await getEntryById(id);
    const profile = await getProfileByUserId(user.id);
    if (!entry || !profile || entry.deletedAt) {
      return apiError(404, "NOT_FOUND", "기록을 찾을 수 없습니다.");
    }
    if (!canEditEntry(entry, user, profile.lifecycleStatus)) {
      return apiError(403, "FORBIDDEN", "이 기록을 수정할 권한이 없습니다.");
    }
    const input = entryInputSchema.parse(await request.json());
    const normalized = normalizeVisibility(input.visibility, input.discoverable);
    const db = await getDatabase();
    await db
      .prepare(
        `UPDATE archive_entries SET
         prompt_question_id = ?, type = ?, title = ?, body = ?, event_date = ?,
         event_date_precision = ?, location_text = ?, tags = ?, visibility = ?,
         discoverable = ?, sensitive_content = ?, status = ?,
         published_at = CASE
           WHEN ? = 'PUBLISHED' AND published_at IS NULL THEN CURRENT_TIMESTAMP
           WHEN ? = 'DRAFT' THEN NULL ELSE published_at END,
         updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
      )
      .bind(
        input.promptQuestionId ?? null,
        input.type,
        input.title,
        input.body,
        input.eventDate || null,
        input.eventDatePrecision,
        input.locationText || null,
        JSON.stringify(input.tags),
        normalized.visibility,
        normalized.discoverable ? 1 : 0,
        input.sensitiveContent ? 1 : 0,
        input.status,
        input.status,
        input.status,
        id,
      )
      .run();
    await audit(user.id, "ENTRY_UPDATED", "ArchiveEntry", id, {
      visibility: normalized.visibility,
      status: input.status,
    });
    return apiSuccess({ id });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const { id } = await params;
  const entry = await getEntryById(id);
  if (!entry || entry.authorUserId !== user.id || entry.deletedAt) {
    return apiError(404, "NOT_FOUND", "기록을 찾을 수 없습니다.");
  }
  const db = await getDatabase();
  await db
    .prepare(
      "UPDATE archive_entries SET deleted_at = CURRENT_TIMESTAMP, status = 'ARCHIVED', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    )
    .bind(id)
    .run();
  await audit(user.id, "ENTRY_DELETED", "ArchiveEntry", id);
  return apiSuccess({ deleted: true });
}
