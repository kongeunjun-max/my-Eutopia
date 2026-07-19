"use client";

import { useState } from "react";

export function DeleteAccountForm() {
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation: value }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { message?: string };
      error?: { message?: string };
    };
    setBusy(false);
    setMessage(
      payload.ok
        ? payload.data?.message ?? "삭제 요청을 접수했습니다."
        : payload.error?.message ?? "삭제 요청을 접수하지 못했습니다.",
    );
  }

  return (
    <div className="danger-zone">
      <h2>계정과 기록 삭제 요청</h2>
      <p>
        공개 링크가 종료되고 기록과 사진이 삭제 대상이 됩니다. 보안 및 법적
        의무에 필요한 최소 감사 정보는 제한된 기간 보관될 수 있습니다.
      </p>
      <p><strong>먼저 내보내기를 권장합니다.</strong></p>
      <label className="field">
        <span>확인을 위해 ‘내 기록 삭제 요청’을 입력해주세요.</span>
        <input onChange={(event) => setValue(event.target.value)} value={value} />
      </label>
      <button
        className="button button-danger"
        disabled={busy || value !== "내 기록 삭제 요청"}
        onClick={remove}
        type="button"
      >
        {busy ? "요청 접수 중…" : "7일 유예 삭제 요청"}
      </button>
      <p aria-live="polite" className="form-success">{message}</p>
    </div>
  );
}
