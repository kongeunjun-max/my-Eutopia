import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDatabase } from "@/lib/database";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "감사 로그" };

export default async function AuditLogsPage() {
  await requireAdmin("/admin/audit-logs");
  const db = await getDatabase();
  const logs = await db
    .prepare(
      `SELECT id, actor_user_id AS actorUserId, action,
       entity_type AS entityType, entity_id AS entityId,
       metadata, created_at AS createdAt
       FROM audit_logs ORDER BY created_at DESC LIMIT 100`,
    )
    .all<{
      id: string;
      actorUserId: string | null;
      action: string;
      entityType: string;
      entityId: string;
      metadata: string;
      createdAt: string;
    }>();
  return (
    <div className="shell dashboard-shell">
      <div className="dashboard-head compact">
        <div>
          <p className="eyebrow">관리자</p>
          <h1>감사 로그</h1>
          <p>민감한 원문이나 비밀번호는 기록하지 않습니다.</p>
        </div>
      </div>
      <div className="audit-table" role="region" aria-label="감사 로그 목록" tabIndex={0}>
        <table>
          <thead><tr><th>시각</th><th>행동</th><th>대상</th><th>행위자</th></tr></thead>
          <tbody>
            {logs.results.map((log) => (
              <tr key={log.id}>
                <td>{new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short" }).format(new Date(log.createdAt))}</td>
                <td>{log.action}</td>
                <td>{log.entityType} · {log.entityId}</td>
                <td>{log.actorUserId ?? "익명 또는 시스템"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
