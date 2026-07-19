import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, mutationGuard } from "@/lib/api";
import { audit, getDatabase } from "@/lib/database";
import { newId } from "@/lib/security";

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  const user = await getOptionalAppUser();
  if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
  const payload = (await request.json()) as { confirmation?: string };
  if (payload.confirmation !== "내 기록 삭제 요청") {
    return apiError(
      400,
      "BAD_REQUEST",
      "확인 문구 ‘내 기록 삭제 요청’을 정확히 입력해주세요.",
    );
  }
  const executeAfter = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const db = await getDatabase();
  const id = newId("delete");
  await db.batch([
    db
      .prepare(
        `INSERT INTO deletion_requests
         (id, user_id, status, execute_after)
         VALUES (?, ?, 'PENDING', ?)
         ON CONFLICT(user_id) DO UPDATE SET
         status = 'PENDING', execute_after = excluded.execute_after,
         requested_at = CURRENT_TIMESTAMP`,
      )
      .bind(id, user.id, executeAfter),
    db
      .prepare(
        "UPDATE person_profiles SET public_page_enabled = 0, discoverable = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      )
      .bind(user.id),
  ]);
  await audit(user.id, "ACCOUNT_DELETION_REQUESTED", "User", user.id, {
    executeAfter,
  });
  return apiSuccess({
    requested: true,
    executeAfter,
    message:
      "삭제 요청을 접수했고 공개 페이지를 닫았습니다. 7일의 유예기간 뒤 삭제 작업이 진행됩니다.",
  });
}
