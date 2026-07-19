import { getDatabase, getProfileByUserId } from "./database";
import { sanitizeDownloadName, sha256 } from "./security";
import type { AppUser } from "./types";

type ExportEntry = {
  id: string;
  title: string;
  body: string;
  type: string;
  visibility: string;
  status: string;
  eventDate: string | null;
  locationText: string | null;
  tags: string;
  contentOrigin: string;
  createdAt: string;
  updatedAt: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseTags(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((tag) => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

export async function buildExport(user: AppUser) {
  const db = await getDatabase();
  const profile = await getProfileByUserId(user.id);
  if (!profile) throw new Error("내보낼 프로필이 없습니다.");
  const [sections, entries, media, legacy, guardians] = await Promise.all([
    db
      .prepare(
        `SELECT id, title, description, sort_order AS sortOrder, visibility,
         created_at AS createdAt, updated_at AS updatedAt
         FROM archive_sections WHERE profile_id = ? ORDER BY sort_order`,
      )
      .bind(profile.id)
      .all(),
    db
      .prepare(
        `SELECT id, title, body, type, visibility, status,
         event_date AS eventDate, location_text AS locationText, tags,
         content_origin AS contentOrigin, created_at AS createdAt,
         updated_at AS updatedAt
         FROM archive_entries
         WHERE profile_id = ? AND deleted_at IS NULL ORDER BY created_at`,
      )
      .bind(profile.id)
      .all<ExportEntry>(),
    db
      .prepare(
        `SELECT id, archive_entry_id AS archiveEntryId,
         original_filename AS originalFilename, mime_type AS mimeType,
         byte_size AS byteSize, alt_text AS altText, checksum, created_at AS createdAt
         FROM media_assets WHERE owner_user_id = ? AND deleted_at IS NULL`,
      )
      .bind(user.id)
      .all(),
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
        `SELECT email, name, status,
         relationship_description AS relationshipDescription,
         invited_at AS invitedAt, accepted_at AS acceptedAt
         FROM legacy_guardians WHERE profile_id = ?`,
      )
      .bind(profile.id)
      .all(),
  ]);

  const generatedAt = new Date().toISOString();
  const data = {
    formatVersion: "1.0",
    generatedAt,
    account: { email: user.email, locale: "ko" },
    profile,
    sections: sections.results,
    entries: entries.results.map((entry) => ({ ...entry, tags: parseTags(entry.tags) })),
    media: media.results,
    legacy: legacy ?? null,
    guardians: guardians.results,
  };
  const json = JSON.stringify(data, null, 2);
  const htmlEntries = entries.results
    .map(
      (entry) => `<article>
        <p class="meta">${escapeHtml(entry.visibility)} · ${escapeHtml(entry.status)} · ${escapeHtml(entry.createdAt.slice(0, 10))}</p>
        <h2>${escapeHtml(entry.title)}</h2>
        ${entry.body
          .split(/\n{2,}/)
          .map((paragraph) => `<p>${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`)
          .join("")}
      </article>`,
    )
    .join("\n");
  const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(profile.displayName)}의 기억 아카이브</title>
  <style>
    body{max-width:760px;margin:0 auto;padding:48px 20px;background:#f7f3eb;color:#24302b;font:17px/1.8 system-ui,sans-serif}
    h1,h2{font-family:Georgia,serif;line-height:1.25} header{padding-bottom:40px;border-bottom:1px solid #d9d1c2}
    article{padding:36px 0;border-bottom:1px solid #d9d1c2}.meta{font-size:13px;color:#6b746f}
  </style>
</head>
<body>
  <header>
    <p>사람의 기억 · 내보낸 기록</p>
    <h1>${escapeHtml(profile.displayName)}</h1>
    <p>${escapeHtml(profile.shortIntroduction)}</p>
    <p>${escapeHtml(profile.biography)}</p>
  </header>
  <main>${htmlEntries}</main>
  <footer><p>내보낸 시각: ${generatedAt}</p></footer>
</body>
</html>`;
  const markdown = [
    `# ${profile.displayName}의 기억 아카이브`,
    "",
    profile.shortIntroduction,
    "",
    profile.biography,
    "",
    ...entries.results.flatMap((entry) => [
      `## ${entry.title}`,
      "",
      `- 공개 범위: ${entry.visibility}`,
      `- 상태: ${entry.status}`,
      `- 작성: ${entry.createdAt}`,
      "",
      entry.body,
      "",
    ]),
    `내보낸 시각: ${generatedAt}`,
    "",
  ].join("\n");
  const manifest = {
    formatVersion: "1.0",
    generatedAt,
    files: [
      { path: "archive.json", mediaType: "application/json", sha256: await sha256(json) },
      { path: "archive.html", mediaType: "text/html", sha256: await sha256(html) },
      { path: "archive.md", mediaType: "text/markdown", sha256: await sha256(markdown) },
      ...media.results.map((asset) => ({
        path: `media/${String((asset as { originalFilename?: string }).originalFilename ?? "file")}`,
        mediaType: String((asset as { mimeType?: string }).mimeType ?? "application/octet-stream"),
        sha256: String((asset as { checksum?: string }).checksum ?? ""),
        note: "원본 미디어는 보호된 저장소에서 별도로 내려받을 수 있습니다.",
      })),
    ],
  };
  return {
    baseName: sanitizeDownloadName(profile.displayName),
    json: JSON.stringify({ ...data, manifest }, null, 2),
    html,
    markdown,
    manifest,
  };
}
