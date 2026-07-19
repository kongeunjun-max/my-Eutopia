import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import {
  consumeRateLimit,
  getDatabase,
} from "@/lib/database";
import { newId, sha256 } from "@/lib/security";
import { reactionInputSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const input = reactionInputSchema.parse(await request.json());
    const user = await getOptionalAppUser();
    const fingerprint = user?.id
      ? user.id
      : await sha256(
          `${request.headers.get("cf-connecting-ip") ?? "anonymous"}:${request.headers.get("user-agent") ?? ""}`,
        );
    if (
      !(await consumeRateLimit(
        `reaction:${fingerprint}:${input.profileId}`,
        3,
        60 * 60 * 1000,
      ))
    ) {
      return apiError(
        429,
        "RATE_LIMITED",
        "감사의 마음은 잘 전해졌습니다. 잠시 뒤 다시 이용해주세요.",
      );
    }
    const db = await getDatabase();
    const profile = await db
      .prepare(
        `SELECT id FROM person_profiles
         WHERE id = ? AND public_page_enabled = 1
         AND lifecycle_status NOT IN ('UNDER_REVIEW', 'ARCHIVED')`,
      )
      .bind(input.profileId)
      .first<{ id: string }>();
    if (!profile) return apiError(404, "NOT_FOUND", "공개 페이지를 찾을 수 없습니다.");
    const id = newId("reaction");
    await db
      .prepare(
        `INSERT INTO quiet_reactions
         (id, sender_user_id, profile_id, archive_entry_id, reaction_type)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        user?.id ?? null,
        input.profileId,
        input.archiveEntryId ?? null,
        input.reactionType,
      )
      .run();
    return apiSuccess({ delivered: true }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
