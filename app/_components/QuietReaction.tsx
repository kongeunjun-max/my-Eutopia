"use client";

import { useState } from "react";

const reactions = [
  ["READ_WITH_GRATITUDE", "감사한 마음으로 읽었습니다."],
  ["WILL_REMEMBER", "이 이야기를 기억하겠습니다."],
  ["REFLECTED_ON_MY_LIFE", "제 삶을 돌아보게 되었습니다."],
  ["STAYED_WITH_ME", "당신이 남긴 이야기가 오래 마음에 남았습니다."],
] as const;

export function QuietReaction({ profileId }: { profileId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(reactionType: (typeof reactions)[number][0]) {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/reactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId, reactionType }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      error?: { message?: string };
    };
    setBusy(false);
    setMessage(
      payload.ok
        ? "감사의 마음을 조용히 전했습니다."
        : payload.error?.message ?? "마음을 전하지 못했습니다.",
    );
  }

  return (
    <section className="quiet-reaction" aria-labelledby="reaction-title">
      <p className="eyebrow">조용한 감사</p>
      <h2 id="reaction-title">마음에 남은 기록이 있었나요?</h2>
      <p>반응 수는 공개되지 않습니다. 평가가 아닌 감사의 전달입니다.</p>
      <div className="reaction-grid">
        {reactions.map(([value, label]) => (
          <button disabled={busy} key={value} onClick={() => send(value)} type="button">
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="reaction-message">{message}</p>
    </section>
  );
}
