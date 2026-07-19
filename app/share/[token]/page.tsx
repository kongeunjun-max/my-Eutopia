import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDatabase, getMediaForEntry } from "@/lib/database";
import { sha256 } from "@/lib/security";
import type { PublicEntry, PublicProfile } from "@/lib/types";
import { PublicProfileView } from "../../_components/PublicProfileView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "링크로 공유된 기록",
  robots: { index: false, follow: false },
};

export default async function SharedPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const tokenHash = await sha256(token);
  const db = await getDatabase();
  const row = await db
    .prepare(
      `SELECT p.id AS profileId, p.slug, p.display_name AS displayName,
       p.short_introduction AS shortIntroduction, p.biography,
       p.lifecycle_status AS lifecycleStatus, p.theme_preference AS themePreference,
       p.search_indexable AS searchIndexable,
       e.id AS entryId, e.type, e.title, e.body,
       e.event_date AS eventDate, e.event_date_precision AS eventDatePrecision,
       e.location_text AS locationText, e.tags,
       e.sensitive_content AS sensitiveContent, e.content_origin AS contentOrigin,
       e.published_at AS publishedAt, e.created_at AS createdAt
       FROM share_tokens s
       JOIN archive_entries e ON e.id = s.entry_id
       JOIN person_profiles p ON p.id = e.profile_id
       WHERE s.token_hash = ? AND s.revoked_at IS NULL
       AND (s.expires_at IS NULL OR s.expires_at > CURRENT_TIMESTAMP)
       AND e.deleted_at IS NULL AND e.status = 'PUBLISHED'
       AND p.lifecycle_status NOT IN ('UNDER_REVIEW', 'ARCHIVED')`,
    )
    .bind(tokenHash)
    .first<
      PublicProfile &
        Omit<PublicEntry, "id" | "profileId"> & {
          profileId: string;
          entryId: string;
        }
    >();
  if (!row) notFound();
  const profile: PublicProfile = {
    id: row.profileId,
    slug: row.slug,
    displayName: row.displayName,
    shortIntroduction: row.shortIntroduction,
    biography: row.biography,
    lifecycleStatus: row.lifecycleStatus,
    themePreference: row.themePreference,
    searchIndexable: false,
  };
  const entry: PublicEntry = {
    id: row.entryId,
    profileId: row.profileId,
    type: row.type,
    title: row.title,
    body: row.body,
    eventDate: row.eventDate,
    eventDatePrecision: row.eventDatePrecision,
    locationText: row.locationText,
    tags: row.tags,
    sensitiveContent: row.sensitiveContent,
    contentOrigin: row.contentOrigin,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
  };
  return (
    <PublicProfileView
      entries={[{ entry, media: await getMediaForEntry(entry.id) }]}
      profile={profile}
      shareToken={token}
    />
  );
}
