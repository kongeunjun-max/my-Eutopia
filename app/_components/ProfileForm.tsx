"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PersonProfile } from "@/lib/types";

export function ProfileForm({ profile }: { profile: PersonProfile }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: formData.get("displayName"),
        slug: formData.get("slug"),
        shortIntroduction: formData.get("shortIntroduction"),
        biography: formData.get("biography"),
        publicPageEnabled: formData.get("publicPageEnabled") === "on",
        discoverable: formData.get("discoverable") === "on",
        searchIndexable: formData.get("searchIndexable") === "on",
        themePreference: formData.get("themePreference"),
      }),
    });
    const result = (await response.json()) as {
      ok: boolean;
      error?: { message?: string };
    };
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error?.message ?? "저장하지 못했습니다.");
      return;
    }
    setMessage("프로필을 저장했습니다.");
    router.refresh();
  }

  return (
    <form className="stack-form" action={submit}>
      <div className="form-grid">
        <label className="field">
          <span>표시 이름</span>
          <input defaultValue={profile.displayName} maxLength={60} name="displayName" required />
        </label>
        <label className="field">
          <span>공개 페이지 주소</span>
          <span className="input-prefix">
            <i>/people/</i>
            <input
              defaultValue={profile.slug}
              maxLength={48}
              name="slug"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
            />
          </span>
        </label>
      </div>
      <label className="field">
        <span>나를 표현하는 한 문장</span>
        <input
          defaultValue={profile.shortIntroduction}
          maxLength={160}
          name="shortIntroduction"
        />
      </label>
      <label className="field">
        <span>삶을 소개하는 짧은 글</span>
        <textarea defaultValue={profile.biography} maxLength={3000} name="biography" rows={7} />
      </label>
      <fieldset className="choice-list compact-choices">
        <legend>페이지 분위기</legend>
        {[
          ["clay", "따뜻한 흙빛"],
          ["moss", "차분한 초록"],
          ["sunrise", "부드러운 햇살"],
        ].map(([value, label]) => (
          <label key={value}>
            <input
              defaultChecked={profile.themePreference === value}
              name="themePreference"
              type="radio"
              value={value}
            />
            <span><strong>{label}</strong></span>
          </label>
        ))}
      </fieldset>
      <div className="settings-box">
        <label className="check-field">
          <input defaultChecked={Boolean(profile.publicPageEnabled)} name="publicPageEnabled" type="checkbox" />
          <span><strong>공개 페이지 사용</strong><small>명시적으로 공개한 기록만 보입니다.</small></span>
        </label>
        <label className="check-field">
          <input defaultChecked={Boolean(profile.discoverable)} name="discoverable" type="checkbox" />
          <span><strong>한 사람 만나기에 참여</strong><small>조회 수나 인기도를 사용하지 않는 공정한 발견에 동의합니다.</small></span>
        </label>
        <label className="check-field">
          <input defaultChecked={Boolean(profile.searchIndexable)} name="searchIndexable" type="checkbox" />
          <span><strong>검색엔진 노출 허용</strong><small>기본값은 비노출입니다.</small></span>
        </label>
      </div>
      <div className="form-actions">
        <button className="button button-primary" disabled={busy} type="submit">
          {busy ? "저장 중…" : "프로필 저장"}
        </button>
        <p aria-live="polite" className={message.includes("못") ? "form-error" : "form-success"}>
          {message}
        </p>
      </div>
    </form>
  );
}
