import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api";
import { getDatabase } from "@/lib/database";
import { newId, randomToken, sha256 } from "@/lib/security";

type Candidate = {
  id: string;
  slug: string;
  displayName: string;
  shortIntroduction: string;
};

function cookieValue(request: Request): { value: string; created: boolean } {
  const cookie = request.headers.get("cookie") ?? "";
  const found = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("memory_discovery="));
  if (found) return { value: found.slice("memory_discovery=".length), created: false };
  return { value: randomToken(), created: true };
}

export async function GET(request: Request) {
  try {
    const user = await getOptionalAppUser();
    const db = await getDatabase();
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode") ?? "random";
    const session = cookieValue(request);
    const sessionHash = await sha256(session.value);
    const recent = await db
      .prepare(
        `SELECT profile_id AS profileId FROM discovery_history
         WHERE (viewer_user_id = ? OR anonymous_session_hash = ?)
         ORDER BY viewed_at DESC LIMIT 12`,
      )
      .bind(user?.id ?? null, sessionHash)
      .all<{ profileId: string }>();
    const excluded = recent.results.map((row) => row.profileId);
    const placeholders = excluded.length
      ? ` AND p.id NOT IN (${excluded.map(() => "?").join(",")})`
      : "";
    const promptFilter =
      mode === "small-joy"
        ? ` AND EXISTS (
          SELECT 1 FROM archive_entries px
          JOIN prompt_questions q ON q.id = px.prompt_question_id
          WHERE px.profile_id = p.id AND q.category = '작은 행복'
          AND px.status = 'PUBLISHED'
          AND px.visibility IN ('PUBLIC', 'PUBLIC_DISCOVERABLE')
        )`
        : "";
    const base = `SELECT p.id, p.slug, p.display_name AS displayName,
      p.short_introduction AS shortIntroduction
      FROM person_profiles p
      WHERE p.public_page_enabled = 1 AND p.discoverable = 1
      AND p.lifecycle_status NOT IN ('UNDER_REVIEW', 'ARCHIVED')
      AND p.user_id <> ?
      AND EXISTS (
        SELECT 1 FROM archive_entries e
        WHERE e.profile_id = p.id AND e.deleted_at IS NULL
        AND e.status = 'PUBLISHED' AND e.discoverable = 1
        AND e.visibility = 'PUBLIC_DISCOVERABLE'
      )${promptFilter}`;
    let candidate = await db
      .prepare(`${base}${placeholders} ORDER BY RANDOM() LIMIT 1`)
      .bind(user?.id ?? "", ...excluded)
      .first<Candidate>();
    if (!candidate) {
      candidate = await db
        .prepare(`${base} ORDER BY RANDOM() LIMIT 1`)
        .bind(user?.id ?? "")
        .first<Candidate>();
    }
    if (!candidate) {
      return apiError(
        404,
        "NOT_FOUND",
        "지금 만날 수 있는 공개 기록이 없습니다. 잠시 후 다시 찾아주세요.",
      );
    }
    await db
      .prepare(
        `INSERT INTO discovery_history
         (id, viewer_user_id, anonymous_session_hash, profile_id)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(newId("discovery"), user?.id ?? null, sessionHash, candidate.id)
      .run();
    const response = apiSuccess({ profile: candidate });
    if (session.created) {
      response.headers.set(
        "Set-Cookie",
        `memory_discovery=${session.value}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${url.protocol === "https:" ? "; Secure" : ""}`,
      );
    }
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
