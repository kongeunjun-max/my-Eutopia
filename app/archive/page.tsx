import type { Metadata } from "next";
import Link from "next/link";
import { requireAppUser } from "@/lib/auth";
import { getOwnerEntries } from "@/lib/database";
import { DeleteEntryButton, ShareButton } from "../_components/EntryActions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "기록 보관함" };

const labels: Record<string, string> = {
  PRIVATE: "나만 보기",
  LINK: "링크 전용",
  PUBLIC: "모두에게 공개",
  PUBLIC_DISCOVERABLE: "공개 · 랜덤 발견 허용",
};

export default async function ArchivePage() {
  const user = await requireAppUser("/archive");
  const entries = await getOwnerEntries(user.id);
  return (
    <div className="shell dashboard-shell">
      <div className="dashboard-head compact">
        <div>
          <p className="eyebrow">기록 보관함</p>
          <h1>내가 남긴 기억</h1>
          <p>공개 여부는 언제든 바꿀 수 있습니다.</p>
        </div>
        <Link className="button button-primary" href="/archive/new">새 기록</Link>
      </div>
      <div className="archive-list">
        {entries.map((entry) => (
          <article key={entry.id}>
            <div className="archive-entry-copy">
              <div className="entry-meta">
                <span className={`status-pill status-${entry.visibility.toLowerCase()}`}>
                  {labels[entry.visibility] ?? entry.visibility}
                </span>
                <span>{entry.status === "DRAFT" ? "임시 저장" : "저장됨"}</span>
              </div>
              <h2>{entry.title}</h2>
              <p>{entry.body.slice(0, 170)}{entry.body.length > 170 ? "…" : ""}</p>
              <small>마지막 수정 {new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }).format(new Date(entry.updatedAt))}</small>
            </div>
            <div className="archive-actions">
              <Link className="mini-button" href={`/archive/${entry.id}/edit`}>수정</Link>
              {entry.status === "PUBLISHED" ? <ShareButton entryId={entry.id} /> : null}
              <DeleteEntryButton entryId={entry.id} />
            </div>
          </article>
        ))}
        {!entries.length ? (
          <div className="empty-card">
            <p>아직 기록이 없습니다. 오늘은 작은 장면 하나만 남겨보세요.</p>
            <Link className="button button-secondary" href="/archive/new">첫 기록 쓰기</Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
