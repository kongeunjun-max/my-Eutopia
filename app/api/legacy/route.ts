import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import {
  audit,
  getDatabase,
  getProfileByUserId,
} from "@/lib/database";
import { newId } from "@/lib/security";
import { legacyInputSchema } from "@/lib/validation";

export async function GET() {
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const profile = await getProfileByUserId(user.id);
  if (!profile) return apiSuccess({ settings: null, guardians: [] });
  const db = await getDatabase();
  const [settings, guardians] = await Promise.all([
    db
      .prepare(
        `SELECT enabled, inactivity_contact_enabled AS inactivityContactEnabled,
         posthumous_default_visibility AS posthumousDefaultVisibility,
         allow_family_contributions AS allowFamilyContributions,
         allow_guardian_export AS allowGuardianExport,
         allow_guardian_edits AS allowGuardianEdits,
         user_instructions AS userInstructions
         FROM legacy_settings WHERE profile_id = ?`,
      )
      .bind(profile.id)
      .first(),
    db
      .prepare(
        `SELECT id, email, name, status,
         relationship_description AS relationshipDescription,
         invited_at AS invitedAt, accepted_at AS acceptedAt
         FROM legacy_guardians WHERE profile_id = ? ORDER BY created_at DESC`,
      )
      .bind(profile.id)
      .all(),
  ]);
  return apiSuccess({ settings, guardians: guardians.results });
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
    const input = legacyInputSchema.parse(await request.json());
    const db = await getDatabase();
    const existing = await db
      .prepare("SELECT id FROM legacy_settings WHERE profile_id = ?")
      .bind(profile.id)
      .first<{ id: string }>();
    const statements = existing
      ? [
          db
            .prepare(
              `UPDATE legacy_settings SET enabled = ?,
               inactivity_contact_enabled = ?,
               posthumous_default_visibility = ?,
               allow_family_contributions = ?, allow_guardian_export = ?,
               allow_guardian_edits = 0, user_instructions = ?,
               updated_at = CURRENT_TIMESTAMP WHERE profile_id = ?`,
            )
            .bind(
              input.enabled ? 1 : 0,
              input.inactivityContactEnabled ? 1 : 0,
              input.posthumousDefaultVisibility,
              input.allowFamilyContributions ? 1 : 0,
              input.allowGuardianExport ? 1 : 0,
              input.userInstructions,
              profile.id,
            ),
        ]
      : [
          db
            .prepare(
              `INSERT INTO legacy_settings
               (id, profile_id, enabled, inactivity_contact_enabled,
                posthumous_default_visibility, allow_family_contributions,
                allow_guardian_export, allow_guardian_edits, user_instructions)
               VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
            )
            .bind(
              newId("legacy"),
              profile.id,
              input.enabled ? 1 : 0,
              input.inactivityContactEnabled ? 1 : 0,
              input.posthumousDefaultVisibility,
              input.allowFamilyContributions ? 1 : 0,
              input.allowGuardianExport ? 1 : 0,
              input.userInstructions,
            ),
        ];
    if (input.guardian?.email) {
      const duplicate = await db
        .prepare(
          "SELECT id FROM legacy_guardians WHERE profile_id = ? AND email = ? AND status <> 'DECLINED'",
        )
        .bind(profile.id, input.guardian.email.toLowerCase())
        .first<{ id: string }>();
      if (!duplicate) {
        statements.push(
          db
            .prepare(
              `INSERT INTO legacy_guardians
               (id, profile_id, email, name, relationship_description, status)
               VALUES (?, ?, ?, ?, ?, 'PENDING')`,
            )
            .bind(
              newId("guardian"),
              profile.id,
              input.guardian.email.toLowerCase(),
              input.guardian.name,
              input.guardian.relationshipDescription,
            ),
        );
      }
    }
    await db.batch(statements);
    await audit(user.id, "LEGACY_SETTINGS_UPDATED", "PersonProfile", profile.id, {
      enabled: input.enabled,
      guardianInvited: Boolean(input.guardian?.email),
    });
    return apiSuccess({
      saved: true,
      message:
        "기록의 미래 설정을 저장했습니다. 자동 공개나 자동 사망 판정은 이루어지지 않습니다.",
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
