import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import {
  audit,
  getDatabase,
  getOwnerEntries,
  getProfileByUserId,
} from "@/lib/database";
import { normalizeVisibility } from "@/lib/policies";
import { newId } from "@/lib/security";
import { entryInputSchema } from "@/lib/validation";

export async function GET() {
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  return apiSuccess({ entries: await getOwnerEntries(user.id) });
}

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
    const profile = await getProfileByUserId(user.id);
    if (!profile) {
      return apiError(409, "CONFLICT", "먼저 나의 기록 페이지를 만들어주세요.");
    }
    const input = entryInputSchema.parse(await request.json());
    const normalized = normalizeVisibility(input.visibility, input.discoverable);
    const id = newId("entry");
    const db = await getDatabase();
    await db
      .prepare(
        `INSERT INTO archive_entries
         (id, profile_id, author_user_id, prompt_question_id, type, title, body,
          event_date, event_date_precision, location_text, tags, visibility,
          discoverable, sensitive_content, content_origin, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SELF_AUTHORED', ?, ?)`,
      )
      .bind(
        id,
        profile.id,
        user.id,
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
        input.status === "PUBLISHED" ? new Date().toISOString() : null,
      )
      .run();
    await audit(user.id, "ENTRY_CREATED", "ArchiveEntry", id, {
      visibility: normalized.visibility,
      status: input.status,
    });
    return apiSuccess({ id }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
