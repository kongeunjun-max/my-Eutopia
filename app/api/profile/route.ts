import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import { audit, getDatabase, getProfileByUserId } from "@/lib/database";
import { newId } from "@/lib/security";
import { profileInputSchema } from "@/lib/validation";

export async function GET() {
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const profile = await getProfileByUserId(user.id);
  return apiSuccess({ profile });
}

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
    const input = profileInputSchema.parse(await request.json());
    const db = await getDatabase();
    const conflict = await db
      .prepare("SELECT user_id AS userId FROM person_profiles WHERE slug = ?")
      .bind(input.slug)
      .first<{ userId: string }>();
    if (conflict && conflict.userId !== user.id) {
      return apiError(409, "CONFLICT", "이미 사용 중인 공개 주소입니다.");
    }

    const existing = await getProfileByUserId(user.id);
    const discoverable = input.publicPageEnabled && input.discoverable ? 1 : 0;
    const searchIndexable =
      input.publicPageEnabled && input.searchIndexable ? 1 : 0;
    if (existing) {
      await db
        .prepare(
          `UPDATE person_profiles SET
           slug = ?, display_name = ?, short_introduction = ?, biography = ?,
           public_page_enabled = ?, discoverable = ?, search_indexable = ?,
           theme_preference = ?, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = ?`,
        )
        .bind(
          input.slug,
          input.displayName,
          input.shortIntroduction,
          input.biography,
          input.publicPageEnabled ? 1 : 0,
          discoverable,
          searchIndexable,
          input.themePreference,
          user.id,
        )
        .run();
      await audit(user.id, "PROFILE_UPDATED", "PersonProfile", existing.id);
    } else {
      const profileId = newId("profile");
      const sectionId = newId("section");
      await db.batch([
        db
          .prepare(
            `INSERT INTO person_profiles
             (id, user_id, slug, display_name, short_introduction, biography,
              public_page_enabled, discoverable, search_indexable, theme_preference)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            profileId,
            user.id,
            input.slug,
            input.displayName,
            input.shortIntroduction,
            input.biography,
            input.publicPageEnabled ? 1 : 0,
            discoverable,
            searchIndexable,
            input.themePreference,
          ),
        db
          .prepare(
            `INSERT INTO archive_sections
             (id, profile_id, title, description, sort_order, visibility)
             VALUES (?, ?, '삶의 작은 장면들', '천천히 쌓여가는 나의 기록', 0, 'PRIVATE')`,
          )
          .bind(sectionId, profileId),
        db
          .prepare(
            `INSERT INTO legacy_settings
             (id, profile_id, enabled, allow_guardian_edits)
             VALUES (?, ?, 0, 0)`,
          )
          .bind(newId("legacy"), profileId),
      ]);
      await audit(user.id, "PROFILE_CREATED", "PersonProfile", profileId);
    }
    return apiSuccess({ profile: await getProfileByUserId(user.id) });
  } catch (error) {
    return handleRouteError(error);
  }
}
