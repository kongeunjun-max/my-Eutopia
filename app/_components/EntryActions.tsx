"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ShareButton({ entryId }: { entryId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    const response = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { path?: string };
      error?: { message?: string };
    };
    setBusy(false);
    if (!payload.ok || !payload.data?.path) {
      setMessage(payload.error?.message ?? "공유 링크를 만들지 못했습니다.");
      return;
    }
    const url = new URL(payload.data.path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setMessage("90일 동안 유효한 링크를 복사했습니다.");
    } catch {
      setMessage(url);
    }
  }

  return (
    <span className="inline-action">
      <button className="mini-button" disabled={busy} onClick={create} type="button">
        링크 공유
      </button>
      {message ? <small aria-live="polite">{message}</small> : null}
    </span>
  );
}

export function DeleteEntryButton({ entryId }: { entryId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    const response = await fetch(`/api/entries/${entryId}`, { method: "DELETE" });
    if (response.ok) {
      router.refresh();
      return;
    }
    setBusy(false);
  }

  if (!confirming) {
    return (
      <button className="mini-button danger-text" onClick={() => setConfirming(true)} type="button">
        삭제
      </button>
    );
  }
  return (
    <span className="confirm-inline" role="group" aria-label="기록 삭제 확인">
      <span>정말 보관함에서 삭제할까요?</span>
      <button className="mini-button danger-text" disabled={busy} onClick={remove} type="button">
        {busy ? "삭제 중…" : "삭제 확인"}
      </button>
      <button className="mini-button" onClick={() => setConfirming(false)} type="button">
        취소
      </button>
    </span>
  );
}
