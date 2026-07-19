import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDatabase } from "@/lib/database";
import { AdminReportActions } from "../../_components/AdminReportActions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "신고 검토" };

type ReportRow = {
  id: string;
  category: string;
  description: string;
  status: string;
  profileId: string | null;
  archiveEntryId: string | null;
  createdAt: string;
  profileName: string | null;
  entryTitle: string | null;
};

export default async function AdminReportsPage() {
  await requireAdmin("/admin/reports");
  const db = await getDatabase();
  const reports = await db
    .prepare(
      `SELECT r.id, r.category, r.description, r.status,
       r.profile_id AS profileId, r.archive_entry_id AS archiveEntryId,
       r.created_at AS createdAt, p.display_name AS profileName,
       e.title AS entryTitle
       FROM reports r
       LEFT JOIN person_profiles p ON p.id = r.profile_id
       LEFT JOIN archive_entries e ON e.id = r.archive_entry_id
       ORDER BY CASE r.status WHEN 'OPEN' THEN 0 WHEN 'REVIEWING' THEN 1 ELSE 2 END,
       r.created_at DESC`,
    )
    .all<ReportRow>();
  return (
    <div className="shell dashboard-shell">
      <div className="dashboard-head compact">
        <div><p className="eyebrow">관리자</p><h1>신고 검토</h1></div>
      </div>
      <div className="report-list">
        {reports.results.map((report) => (
          <article key={report.id}>
            <div className="entry-meta">
              <span className="status-pill">{report.status}</span>
              <span>{new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }).format(new Date(report.createdAt))}</span>
            </div>
            <h2>{report.entryTitle ?? report.profileName ?? "신고 대상"}</h2>
            <p><strong>{report.category}</strong></p>
            <p>{report.description || "추가 설명 없음"}</p>
            <AdminReportActions reportId={report.id} />
          </article>
        ))}
        {!reports.results.length ? <div className="empty-card"><p>검토할 신고가 없습니다.</p></div> : null}
      </div>
    </div>
  );
}
