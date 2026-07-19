import type { Metadata } from "next";
import Link from "next/link";
import { requireAppUser } from "@/lib/auth";
import {
  getDatabase,
  getOwnerEntries,
  getProfileByUserId,
} from "@/lib/database";
import { chatGPTSignOutPath } from "../chatgpt-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "내 기록" };

const visibilityLabel: Record<string, string> = {
  PRIVATE: "나만 보기",
  LINK: "링크 전용",
  PUBLIC: "공개",
  PUBLIC_DISCOVERABLE: "공개 · 한 사람 만나기",
};

export default async function DashboardPage() {
  const user = await requireAppUser("/home");
  const [profile, entries] = await Promise.all([
    getProfileByUserId(user.id),
    getOwnerEntries(user.id),
  ]);
  if (!profile) {
    return (
      <div className="shell empty-state">
        <p className="eyebrow">첫 기록</p>
        <h1>작은 장면 하나부터 시작해보세요.</h1>
        <Link className="button button-primary" href="/onboarding">
          천천히 시작하기
        </Link>
      </div>
    );
  }
  const db = await getDatabase();
  const reactions = await db
    .prepare(
      `SELECT reaction_type AS reactionType, created_at AS createdAt
       FROM quiet_reactions WHERE profile_id = ?
       ORDER BY created_at DESC LIMIT 4`,
    )
    .bind(profile.id)
    .all<{ reactionType: string; createdAt: string }>();

  return (
    <div className="shell dashboard-shell">
      <div className="dashboard-head">
        <div>
          <p className="eyebrow">내 기록</p>
          <h1>{profile.displayName}님, 오늘은 어떤 장면을 남기고 싶나요?</h1>
          <p>서두르지 않아도 괜찮습니다. 기억은 천천히 쌓여갑니다.</p>
        </div>
        <Link className="button button-primary" href="/archive/new">
          새 기록 남기기
        </Link>
      </div>

      <nav className="dashboard-nav" aria-label="내 기록 관리">
        <Link href="/archive"><span>기록 보관함</span><small>내가 남긴 기록 보기</small></Link>
        <Link href="/profile/edit"><span>나의 페이지</span><small>소개와 공개 주소 수정</small></Link>
        <Link href="/profile/preview"><span>공개 미리 보기</span><small>방문자에게 보이는 모습</small></Link>
        <Link href="/settings/privacy"><span>공개 설정</span><small>발견과 검색엔진 설정</small></Link>
        <Link href="/settings/legacy"><span>내 기록의 미래</span><small>관리인과 보존 의사</small></Link>
        <Link href="/settings/export"><span>데이터 내보내기</span><small>JSON · HTML · Markdown</small></Link>
      </nav>

      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">최근 기록</p>
              <h2>천천히 쌓인 장면들</h2>
            </div>
            <Link className="text-link" href="/archive">모두 보기 →</Link>
          </div>
          {entries.length ? (
            <div className="recent-list">
              {entries.slice(0, 4).map((entry) => (
                <Link href={`/archive/${entry.id}/edit`} key={entry.id}>
                  <span>
                    <strong>{entry.title}</strong>
                    <small>{new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }).format(new Date(entry.updatedAt))}</small>
                  </span>
                  <em>{visibilityLabel[entry.visibility] ?? entry.visibility}</em>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-card">
              <p>아직 기록이 없습니다. 오늘의 작은 장면 하나만 남겨보세요.</p>
            </div>
          )}
        </section>
        <aside className="dashboard-panel quiet-panel">
          <p className="eyebrow">도착한 감사</p>
          <h2>숫자 대신 마음만 전합니다</h2>
          {reactions.results.length ? (
            <ul>
              {reactions.results.map((reaction, index) => (
                <li key={`${reaction.createdAt}-${index}`}>
                  {reaction.reactionType === "READ_WITH_GRATITUDE"
                    ? "감사한 마음으로 읽었습니다."
                    : reaction.reactionType === "WILL_REMEMBER"
                      ? "이 이야기를 기억하겠습니다."
                      : reaction.reactionType === "REFLECTED_ON_MY_LIFE"
                        ? "제 삶을 돌아보게 되었습니다."
                        : "당신의 이야기가 오래 마음에 남았습니다."}
                </li>
              ))}
            </ul>
          ) : (
            <p>공개 반응 수는 어디에도 표시되지 않습니다.</p>
          )}
        </aside>
      </div>

      <div className="account-links">
        {user.role === "ADMIN" ? <Link href="/admin">관리자 검토</Link> : null}
        <Link href="/settings/account">계정 및 삭제 설정</Link>
        <Link href={chatGPTSignOutPath("/")}>로그아웃</Link>
      </div>
    </div>
  );
}
