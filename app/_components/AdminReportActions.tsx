"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminReportActions({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [resolution, setResolution] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function act(action: "DISMISS" | "REVIEW" | "HIDE") {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, resolution }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      error?: { message?: string };
    };
    setBusy(false);
    if (!payload.ok) {
      setMessage(payload.error?.message ?? "처리하지 못했습니다.");
      return;
    }
    setMessage("처리 상태와 감사 로그를 저장했습니다.");
    router.refresh();
  }

  return (
    <div className="admin-actions">
      <label className="field">
        <span>검토 메모</span>
        <textarea
          maxLength={1000}
          onChange={(event) => setResolution(event.target.value)}
          rows={3}
          value={resolution}
        />
      </label>
      <div className="button-row">
        <button className="button button-secondary button-small" disabled={busy} onClick={() => act("DISMISS")} type="button">
          신고 기각
        </button>
        <button className="button button-secondary button-small" disabled={busy} onClick={() => act("REVIEW")} type="button">
          추가 검토
        </button>
        <button className="button button-danger button-small" disabled={busy} onClick={() => act("HIDE")} type="button">
          임시 비공개
        </button>
      </div>
      <p aria-live="polite">{message}</p>
    </div>
  );
}
