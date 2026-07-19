import Link from "next/link";
import type { MediaAsset, PublicEntry, PublicProfile } from "@/lib/types";
import { QuietReaction } from "./QuietReaction";

type EntryWithMedia = {
  entry: PublicEntry;
  media: MediaAsset[];
};

function displayDate(entry: PublicEntry): string | null {
  if (!entry.eventDate) return null;
  const date = new Date(`${entry.eventDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return entry.eventDate;
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: entry.eventDatePrecision === "YEAR" ? undefined : "long",
    day: entry.eventDatePrecision === "DAY" ? "numeric" : undefined,
  }).format(date);
}

export function PublicProfileView({
  profile,
  entries,
  shareToken,
  ownerPreview = false,
}: {
  profile: PublicProfile;
  entries: EntryWithMedia[];
  shareToken?: string;
  ownerPreview?: boolean;
}) {
  return (
    <article className={`profile-page profile-theme-${profile.themePreference}`}>
      {ownerPreview ? (
        <div className="preview-banner">
          <div className="shell">
            <strong>로그아웃한 방문자 관점 미리 보기</strong>
            <span>비공개 및 링크 전용 기록은 보이지 않습니다.</span>
          </div>
        </div>
      ) : null}
      <header className="profile-hero">
        <div className="shell profile-hero-grid">
          <div className="profile-monogram" aria-hidden="true">
            <span>{profile.displayName.slice(0, 1)}</span>
          </div>
          <div>
            <p className="eyebrow">한 사람의 기록</p>
            <h1>{profile.displayName}</h1>
            <p className="profile-intro">{profile.shortIntroduction}</p>
            {profile.biography ? <p className="profile-bio">{profile.biography}</p> : null}
          </div>
        </div>
      </header>
      <div className="shell profile-entries">
        {entries.length ? (
          entries.map(({ entry, media }, index) => (
            <section className="public-entry" key={entry.id}>
              <div className="entry-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </div>
              <div className="entry-body">
                <div className="entry-meta">
                  {entry.contentOrigin !== "SELF_AUTHORED" ? (
                    <span className="origin-label">
                      {entry.contentOrigin === "FAMILY_CONTRIBUTION"
                        ? "가족이 남긴 기억"
                        : entry.contentOrigin === "GUARDIAN_NOTE"
                          ? "관리인이 남긴 설명"
                          : "출처가 구분된 기록"}
                    </span>
                  ) : (
                    <span>본인이 직접 남긴 기록</span>
                  )}
                  {displayDate(entry) ? <time>{displayDate(entry)}</time> : null}
                </div>
                <h2>{entry.title}</h2>
                {entry.sensitiveContent ? (
                  <details className="sensitive-notice">
                    <summary>민감한 내용 안내 후 기록 읽기</summary>
                    <div className="entry-copy">
                      {entry.body.split(/\n{2,}/).map((paragraph, paragraphIndex) => (
                        <p key={paragraphIndex}>{paragraph}</p>
                      ))}
                    </div>
                  </details>
                ) : (
                  <div className="entry-copy">
                    {entry.body.split(/\n{2,}/).map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex}>{paragraph}</p>
                    ))}
                  </div>
                )}
                {media.length ? (
                  <div className="public-media">
                    {media.map((asset) => (
                      <figure key={asset.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          alt={asset.altText}
                          loading="lazy"
                          src={`/api/media/${asset.id}${shareToken ? `?token=${encodeURIComponent(shareToken)}` : ""}`}
                        />
                        <figcaption>{asset.altText}</figcaption>
                      </figure>
                    ))}
                  </div>
                ) : null}
                {entry.locationText ? <p className="entry-place">기억의 장소 · {entry.locationText}</p> : null}
              </div>
            </section>
          ))
        ) : (
          <div className="empty-card">
            <p>아직 모두에게 공개한 기록이 없습니다.</p>
          </div>
        )}
      </div>
      {!ownerPreview ? (
        <div className="shell profile-closing">
          <p>이 사람의 기록에서 오래 남은 문장은 무엇인가요?</p>
          <p className="profile-pause">
            다음 사람을 만나기 전에 잠시 여백을 두어도 좋습니다.
          </p>
          <QuietReaction profileId={profile.id} />
          <div className="profile-links">
            <Link className="button button-secondary" href="/meet-someone">
              다른 한 사람 만나기
            </Link>
            <Link
              className="muted-link"
              href={`/report?profileId=${encodeURIComponent(profile.id)}`}
            >
              이 페이지 신고하기
            </Link>
          </div>
        </div>
      ) : null}
    </article>
  );
}
