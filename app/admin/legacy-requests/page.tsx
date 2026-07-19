import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDatabase } from "@/lib/database";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "사후 상태 검토" };

export default async function LegacyRequestsPage() {
  await requireAdmin("/admin/legacy-requests");
  const db = await getDatabase();
  const rows = await db
    .prepare(
      `SELECT id, display_name AS displayName, slug,
       lifecycle_status AS lifecycleStatus, updated_at AS updatedAt
       FROM person_profiles
       WHERE lifecycle_status IN ('LEGACY_READY', 'UNDER_REVIEW')
       ORDER BY updated_at DESC`,
    )
    .all<{
      id: string;
      displayName: string;
      slug: string;
      lifecycleStatus: string;
      updatedAt: string;
    }>();
  return (
    <div className="shell dashboard-shell">
      <div className="dashboard-head compact">
        <div>
          <p className="eyebrow">관리자</p>
          <h1>사후 상태 변경 검토</h1>
          <p>공식 확인 자동화 없이 요청 상태만 관리합니다. 자동 공개는 하지 않습니다.</p>
        </div>
      </div>
      <div className="report-list">
        {rows.results.map((row) => (
          <article key={row.id}>
            <span className="status-pill">{row.lifecycleStatus}</span>
            <h2>{row.displayName}</h2>
            <p>/people/{row.slug}</p>
            <p>이 MVP에서는 검토 자료를 영구 저장하지 않으며, 별도 검증 서비스 확장 전 상태 변경을 제한합니다.</p>
          </article>
        ))}
        {!rows.results.length ? <div className="empty-card"><p>검토 대기 중인 요청이 없습니다.</p></div> : null}
      </div>
    </div>
  );
}
