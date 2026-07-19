"use client";

import { useState } from "react";

export function ReportForm({
  profileId,
  archiveEntryId,
}: {
  profileId?: string;
  archiveEntryId?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profileId: profileId || null,
        archiveEntryId: archiveEntryId || null,
        category: formData.get("category"),
        description: formData.get("description"),
      }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { message?: string };
      error?: { message?: string };
    };
    setBusy(false);
    setMessage(
      payload.ok
        ? payload.data?.message ?? "신고를 접수했습니다."
        : payload.error?.message ?? "신고를 접수하지 못했습니다.",
    );
  }

  return (
    <form className="stack-form" action={submit}>
      <label className="field">
        <span>신고 유형</span>
        <select name="category" required>
          <option value="PRIVACY">개인정보 노출</option>
          <option value="IMPERSONATION">사칭</option>
          <option value="FALSE_INFORMATION">허위 정보</option>
          <option value="DEFAMATION">명예훼손 우려</option>
          <option value="HARASSMENT">괴롭힘 또는 혐오</option>
          <option value="VIOLENCE">폭력적 또는 충격적 콘텐츠</option>
          <option value="MINOR_SAFETY">미성년자 안전 문제</option>
          <option value="COPYRIGHT">저작권 또는 초상권 침해</option>
          <option value="AGAINST_WISHES">본인의 의사에 반하는 공개 의심</option>
          <option value="OTHER">기타</option>
        </select>
      </label>
      <label className="field">
        <span>상황 설명</span>
        <textarea
          maxLength={2000}
          name="description"
          placeholder="운영자가 판단하는 데 필요한 내용만 적어주세요. 새로운 민감정보는 입력하지 마세요."
          rows={7}
        />
      </label>
      <button className="button button-primary" disabled={busy} type="submit">
        {busy ? "신고를 안전하게 접수하는 중…" : "신고 접수"}
      </button>
      <p aria-live="polite" className="form-success">{message}</p>
    </form>
  );
}
