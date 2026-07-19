"use client";

import { useState } from "react";

type Settings = {
  enabled?: number | boolean;
  inactivityContactEnabled?: number | boolean;
  posthumousDefaultVisibility?: string;
  allowFamilyContributions?: number | boolean;
  allowGuardianExport?: number | boolean;
  userInstructions?: string;
} | null;

export function LegacyForm({ settings }: { settings: Settings }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    const guardianEmail = String(formData.get("guardianEmail") ?? "").trim();
    const response = await fetch("/api/legacy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enabled: formData.get("enabled") === "on",
        inactivityContactEnabled: formData.get("inactivityContactEnabled") === "on",
        posthumousDefaultVisibility: formData.get("posthumousDefaultVisibility"),
        allowFamilyContributions: formData.get("allowFamilyContributions") === "on",
        allowGuardianExport: formData.get("allowGuardianExport") === "on",
        userInstructions: formData.get("userInstructions"),
        guardian: guardianEmail
          ? {
              email: guardianEmail,
              name: formData.get("guardianName"),
              relationshipDescription: formData.get("relationshipDescription"),
            }
          : null,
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
        ? payload.data?.message ?? "저장했습니다."
        : payload.error?.message ?? "저장하지 못했습니다.",
    );
  }

  return (
    <form className="stack-form" action={submit}>
      <aside className="notice">
        <strong>보수적인 기본값</strong>
        <p>
          자동 공개나 자동 사망 판정은 하지 않습니다. 관리인은 생전 기록을
          직접 수정할 수 없으며, 상태 변경에는 운영자의 검토가 필요합니다.
        </p>
      </aside>
      <label className="check-field">
        <input defaultChecked={Boolean(settings?.enabled)} name="enabled" type="checkbox" />
        <span><strong>내 기록의 미래 설정 사용</strong><small>설정을 켜도 현재 공개 범위는 바뀌지 않습니다.</small></span>
      </label>
      <label className="check-field">
        <input
          defaultChecked={Boolean(settings?.inactivityContactEnabled)}
          name="inactivityContactEnabled"
          type="checkbox"
        />
        <span><strong>오랫동안 접속하지 못할 때 연락</strong><small>자동 상태 변경 없이 연락 절차만 시작합니다.</small></span>
      </label>
      <fieldset className="choice-list compact-choices">
        <legend>사후 검토 뒤의 기본 공개 원칙</legend>
        <label>
          <input
            defaultChecked={(settings?.posthumousDefaultVisibility ?? "PRIVATE") === "PRIVATE"}
            name="posthumousDefaultVisibility"
            type="radio"
            value="PRIVATE"
          />
          <span><strong>계속 비공개</strong><small>가장 보수적인 기본값입니다.</small></span>
        </label>
        <label>
          <input
            defaultChecked={settings?.posthumousDefaultVisibility === "REVIEW_REQUIRED"}
            name="posthumousDefaultVisibility"
            type="radio"
            value="REVIEW_REQUIRED"
          />
          <span><strong>관리자 검토 필요</strong><small>자동 공개하지 않고 의사와 정책을 함께 확인합니다.</small></span>
        </label>
      </fieldset>
      <div className="settings-box">
        <label className="check-field">
          <input
            defaultChecked={Boolean(settings?.allowFamilyContributions)}
            name="allowFamilyContributions"
            type="checkbox"
          />
          <span><strong>가족의 추가 기억 허용</strong><small>본인 기록과 출처를 명확히 분리합니다.</small></span>
        </label>
        <label className="check-field">
          <input
            defaultChecked={Boolean(settings?.allowGuardianExport)}
            name="allowGuardianExport"
            type="checkbox"
          />
          <span><strong>검토 후 관리인 내보내기 허용</strong><small>관리인 지정만으로 즉시 권한이 생기지 않습니다.</small></span>
        </label>
      </div>
      <label className="field">
        <span>내가 남기는 지침</span>
        <textarea
          defaultValue={settings?.userInstructions ?? ""}
          maxLength={3000}
          name="userInstructions"
          rows={7}
        />
      </label>
      <section className="subform">
        <div>
          <p className="eyebrow">선택 사항</p>
          <h2>레거시 관리인 초대</h2>
          <p>초대받은 사람은 지정 사실만 확인하며 비공개 기록을 볼 수 없습니다.</p>
        </div>
        <div className="form-grid">
          <label className="field">
            <span>관리인 이름</span>
            <input maxLength={80} name="guardianName" />
          </label>
          <label className="field">
            <span>관리인 이메일</span>
            <input maxLength={254} name="guardianEmail" type="email" />
          </label>
        </div>
        <label className="field">
          <span>관계 설명</span>
          <input maxLength={160} name="relationshipDescription" />
        </label>
      </section>
      <button className="button button-primary" disabled={busy} type="submit">
        {busy ? "설정을 저장하는 중…" : "기록의 미래 설정 저장"}
      </button>
      <p aria-live="polite" className="form-success">{message}</p>
    </form>
  );
}
