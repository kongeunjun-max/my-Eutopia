"use client";

import { useState } from "react";

export function MeetSomeoneClient() {
  const [mode, setMode] = useState("random");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function meet() {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/discover?mode=${encodeURIComponent(mode)}`);
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { profile?: { slug?: string; displayName?: string } };
      error?: { message?: string };
    };
    if (!response.ok || !payload.ok || !payload.data?.profile?.slug) {
      setMessage(payload.error?.message ?? "지금 만날 수 있는 기록이 없습니다.");
      setBusy(false);
      return;
    }
    setMessage(`${payload.data.profile.displayName ?? "한 사람"}의 기록으로 이동합니다.`);
    window.location.assign(`/people/${payload.data.profile.slug}`);
  }

  return (
    <div className="meet-card">
      <div className="meet-symbol" aria-hidden="true">
        <i />
        <i />
      </div>
      <fieldset className="choice-list">
        <legend>어떤 방식으로 만날까요?</legend>
        <label>
          <input checked={mode === "random"} name="mode" onChange={() => setMode("random")} type="radio" />
          <span><strong>완전히 우연한 한 사람</strong><small>인기도와 조회 수를 전혀 사용하지 않습니다.</small></span>
        </label>
        <label>
          <input checked={mode === "small-joy"} name="mode" onChange={() => setMode("small-joy")} type="radio" />
          <span><strong>작은 행복을 기록한 한 사람</strong><small>평범한 기쁨에 답한 공개 기록에서 만납니다.</small></span>
        </label>
      </fieldset>
      <button className="button button-primary button-wide" disabled={busy} onClick={meet} type="button">
        {busy ? "천천히 한 사람을 찾는 중…" : "한 사람을 만나보세요"}
      </button>
      <p aria-live="polite" className="meet-message">{message}</p>
    </div>
  );
}
