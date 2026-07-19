"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

function generatedSlug(name: string): string {
  const ascii = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (ascii.length >= 3) return ascii.slice(0, 32);
  const encoded = Array.from(name)
    .slice(0, 5)
    .map((char) => char.codePointAt(0)?.toString(36) ?? "")
    .join("");
  return `story-${encoded || "mine"}`;
}

async function responseData(response: Response) {
  const payload = (await response.json()) as {
    ok: boolean;
    data?: Record<string, unknown>;
    error?: { message?: string };
  };
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error?.message ?? "저장하지 못했습니다.");
  }
  return payload.data ?? {};
}

export function OnboardingFlow({
  initialName,
}: {
  initialName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName);
  const [introduction, setIntroduction] = useState("");
  const [smallJoy, setSmallJoy] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [visibility, setVisibility] = useState<
    "PRIVATE" | "LINK" | "PUBLIC" | "PUBLIC_DISCOVERABLE"
  >("PRIVATE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const previewUrl = useMemo(
    () => (photo ? URL.createObjectURL(photo) : null),
    [photo],
  );

  const canContinue =
    (step === 0 && name.trim().length > 0) ||
    (step === 1 && introduction.trim().length > 0) ||
    (step === 2 && smallJoy.trim().length > 0) ||
    step === 3 ||
    step === 4;

  async function finish() {
    setBusy(true);
    setError("");
    try {
      await responseData(
        await fetch("/api/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: name,
            slug: generatedSlug(name),
            shortIntroduction: introduction,
            biography: "",
            publicPageEnabled:
              visibility === "PUBLIC" || visibility === "PUBLIC_DISCOVERABLE",
            discoverable: visibility === "PUBLIC_DISCOVERABLE",
            searchIndexable: false,
            themePreference: "clay",
          }),
        }),
      );
      const entryResult = await responseData(
        await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "최근 나를 기쁘게 한 작은 일",
            body: smallJoy,
            type: photo ? "PHOTO" : "PROMPT",
            promptQuestionId: "small-joy",
            eventDate: null,
            eventDatePrecision: "DAY",
            locationText: null,
            tags: ["작은 행복"],
            visibility,
            discoverable: visibility === "PUBLIC_DISCOVERABLE",
            sensitiveContent: false,
            status: "PUBLISHED",
          }),
        }),
      );
      const entryId = String(entryResult.id);
      if (photo) {
        const form = new FormData();
        form.set("file", photo);
        form.set("entryId", entryId);
        form.set("altText", altText || "첫 기록과 함께 남긴 사진");
        await responseData(await fetch("/api/upload", { method: "POST", body: form }));
      }
      router.push("/home");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "저장하지 못했습니다.");
      setBusy(false);
    }
  }

  const steps = [
    <div className="onboarding-step" key="name">
      <p className="eyebrow">나를 부르는 이름</p>
      <h1>어떤 이름으로 기록할까요?</h1>
      <p>실명이 아니어도 괜찮습니다. 공개 페이지에도 이 이름이 표시됩니다.</p>
      <label className="field">
        <span>이름 또는 별칭</span>
        <input
          autoFocus
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
      </label>
    </div>,
    <div className="onboarding-step" key="intro">
      <p className="eyebrow">한 문장으로 소개하기</p>
      <h1>요즘의 나를 어떻게 표현하고 싶나요?</h1>
      <p>직업이나 성과 대신, 지금의 마음과 일상을 적어도 좋습니다.</p>
      <label className="field">
        <span>나를 표현하는 한 문장</span>
        <input
          autoFocus
          maxLength={160}
          placeholder="예: 저녁 산책에서 계절을 알아차리는 사람"
          onChange={(event) => setIntroduction(event.target.value)}
          value={introduction}
        />
      </label>
    </div>,
    <div className="onboarding-step" key="joy">
      <p className="eyebrow">첫 번째 작은 기억</p>
      <h1>최근 나를 기쁘게 한 사소한 일은 무엇인가요?</h1>
      <p>대단한 이야기가 아니어도 충분합니다.</p>
      <label className="field">
        <span>나의 답</span>
        <textarea
          autoFocus
          maxLength={20000}
          rows={7}
          onChange={(event) => setSmallJoy(event.target.value)}
          value={smallJoy}
        />
      </label>
    </div>,
    <div className="onboarding-step" key="photo">
      <p className="eyebrow">사진 한 장</p>
      <h1>함께 간직할 사진이 있나요?</h1>
      <p>지금은 건너뛰어도 됩니다. JPEG, PNG, WebP 파일을 8MB까지 올릴 수 있습니다.</p>
      <label className="file-field">
        <span>{photo ? "다른 사진 선택" : "사진 선택"}</span>
        <input
          accept="image/jpeg,image/png,image/webp"
          type="file"
          onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
        />
      </label>
      {previewUrl ? (
        <div className="photo-preview">
          {/* Blob preview is intentionally rendered with a native image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="" />
          <label className="field">
            <span>사진 대체 텍스트</span>
            <input
              maxLength={300}
              placeholder="사진에 무엇이 보이는지 설명해주세요"
              onChange={(event) => setAltText(event.target.value)}
              value={altText}
            />
          </label>
        </div>
      ) : null}
    </div>,
    <div className="onboarding-step" key="privacy">
      <p className="eyebrow">공개 범위</p>
      <h1>이 첫 기록을 누구에게 보여줄까요?</h1>
      <p>기본값은 비공개이며, 공개 여부는 언제든 바꿀 수 있습니다.</p>
      <fieldset className="choice-list">
        <legend>공개 범위 선택</legend>
        {[
          ["PRIVATE", "나만 보기", "로그인한 나만 볼 수 있습니다."],
          ["LINK", "링크를 아는 사람", "안전한 공유 링크를 받은 사람만 봅니다."],
          ["PUBLIC", "모두에게 공개", "공개 페이지에서 볼 수 있지만 랜덤 발견에는 나오지 않습니다."],
          ["PUBLIC_DISCOVERABLE", "공개하고 한 사람 만나기에 포함", "공개 페이지와 공정한 랜덤 발견에 동의합니다."],
        ].map(([value, title, copy]) => (
          <label key={value}>
            <input
              checked={visibility === value}
              name="visibility"
              type="radio"
              value={value}
              onChange={() =>
                setVisibility(
                  value as
                    | "PRIVATE"
                    | "LINK"
                    | "PUBLIC"
                    | "PUBLIC_DISCOVERABLE",
                )
              }
            />
            <span>
              <strong>{title}</strong>
              <small>{copy}</small>
            </span>
          </label>
        ))}
      </fieldset>
    </div>,
  ];

  return (
    <section className="shell onboarding-shell">
      <div className="onboarding-progress" aria-label={`5단계 중 ${step + 1}단계`}>
        <span>단계 {step + 1} / 5</span>
        <div aria-hidden="true">
          {steps.map((_, index) => (
            <i className={index <= step ? "active" : ""} key={index} />
          ))}
        </div>
      </div>
      {steps[step]}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="onboarding-actions">
        {step > 0 ? (
          <button className="button button-secondary" onClick={() => setStep(step - 1)}>
            이전
          </button>
        ) : <span />}
        {step < 4 ? (
          <button
            className="button button-primary"
            disabled={!canContinue}
            onClick={() => setStep(step + 1)}
          >
            계속
          </button>
        ) : (
          <button className="button button-primary" disabled={busy} onClick={finish}>
            {busy ? "기록을 안전하게 저장하는 중…" : "첫 기록 남기기"}
          </button>
        )}
      </div>
    </section>
  );
}
