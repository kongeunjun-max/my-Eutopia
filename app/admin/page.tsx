import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDatabase } from "@/lib/database";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "관리자 검토" };

export default async function AdminPage() {
  await requireAdmin("/admin");
  const db = await getDatabase();
  const [openReports, underReview, legacyRequests] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS count FROM reports WHERE status IN ('OPEN', 'REVIEWING')").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM archive_entries WHERE status = 'UNDER_REVIEW'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM person_profiles WHERE lifecycle_status = 'UNDER_REVIEW'").first<{ count: number }>(),
  ]);
  return (
    <div className="shell dashboard-shell">
      <div className="dashboard-head compact">
        <div>
          <p className="eyebrow">운영 검토</p>
          <h1>보호와 상태 변경을 검토합니다.</h1>
          <p>관리자는 기록을 편집하지 않고 상태 변경과 검토 근거를 남깁니다.</p>
        </div>
      </div>
      <div className="admin-summary">
        <Link href="/admin/reports"><strong>{openReports?.count ?? 0}</strong><span>열린 신고</span></Link>
        <Link href="/admin/reports"><strong>{underReview?.count ?? 0}</strong><span>검토 중인 기록</span></Link>
        <Link href="/admin/legacy-requests"><strong>{legacyRequests?.count ?? 0}</strong><span>생애주기 검토</span></Link>
      </div>
      <nav className="dashboard-nav" aria-label="관리자 메뉴">
        <Link href="/admin/reports"><span>신고 검토</span><small>임시 비공개와 기각</small></Link>
        <Link href="/admin/legacy-requests"><span>사후 상태 요청</span><small>자동 판정 없이 수동 검토</small></Link>
        <Link href="/admin/audit-logs"><span>감사 로그</span><small>관리자 상태 변경 기록</small></Link>
      </nav>
    </div>
  );
}
