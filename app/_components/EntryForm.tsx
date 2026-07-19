"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ArchiveEntry, MediaAsset } from "@/lib/types";

type Prompt = { id: string; category: string; question: string };

function uploadWithProgress(
  file: File,
  entryId: string,
  altText: string,
  onProgress: (value: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.set("file", file);
    form.set("entryId", entryId);
    form.set("altText", altText);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else {
        try {
          const payload = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          reject(new Error(payload.error?.message ?? "사진 업로드에 실패했습니다."));
        } catch {
          reject(new Error("사진 업로드에 실패했습니다."));
        }
      }
    });
    xhr.addEventListener("error", () => reject(new Error("사진 업로드 연결이 끊겼습니다.")));
    xhr.send(form);
  });
}

export function EntryForm({
  prompts,
  entry,
  media = [],
}: {
  prompts: Prompt[];
  entry?: ArchiveEntry;
  media?: MediaAsset[];
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  async function save(formData: FormData, status: "DRAFT" | "PUBLISHED") {
    setBusy(true);
    setMessage("");
    try {
      const visibility = String(formData.get("visibility"));
      const response = await fetch(entry ? `/api/entries/${entry.id}` : "/api/entries", {
        method: entry ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          body: formData.get("body"),
          type: formData.get("type"),
          promptQuestionId: formData.get("promptQuestionId") || null,
          eventDate: formData.get("eventDate") || null,
          eventDatePrecision: formData.get("eventDatePrecision"),
          locationText: formData.get("locationText") || null,
          tags: String(formData.get("tags") ?? "")
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          visibility,
          discoverable: visibility === "PUBLIC_DISCOVERABLE",
          sensitiveContent: formData.get("sensitiveContent") === "on",
          status,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        data?: { id?: string };
        error?: { message?: string };
      };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error?.message ?? "기록을 저장하지 못했습니다.");
      }
      const entryId = entry?.id ?? String(payload.data?.id);
      if (file) {
        if (!altText.trim()) throw new Error("사진의 대체 텍스트를 입력해주세요.");
        setProgress(0);
        await uploadWithProgress(file, entryId, altText, setProgress);
      }
      router.push("/archive");
      router.refresh();
    } catch (cause) {
      setBusy(false);
      setMessage(cause instanceof Error ? cause.message : "저장하지 못했습니다.");
    }
  }

  return (
    <form className="stack-form" action={(data) => save(data, "PUBLISHED")}>
      <label className="field">
        <span>기록을 돕는 질문</span>
        <select defaultValue={entry?.promptQuestionId ?? ""} name="promptQuestionId">
          <option value="">질문 없이 자유롭게 쓰기</option>
          {prompts.map((prompt) => (
            <option key={prompt.id} value={prompt.id}>
              [{prompt.category}] {prompt.question}
            </option>
          ))}
        </select>
      </label>
      <div className="form-grid">
        <label className="field">
          <span>기록 유형</span>
          <select defaultValue={entry?.type ?? "STORY"} name="type">
            <option value="SHORT">짧은 글</option>
            <option value="STORY">긴 이야기</option>
            <option value="PROMPT">질문에 대한 답</option>
            <option value="PHOTO">사진과 설명</option>
          </select>
        </label>
        <label className="field">
          <span>제목</span>
          <input defaultValue={entry?.title ?? ""} maxLength={120} name="title" required />
        </label>
      </div>
      <label className="field">
        <span>기억의 내용</span>
        <textarea defaultValue={entry?.body ?? ""} maxLength={20000} name="body" rows={12} required />
        <small>당신이 직접 쓴 문장을 그대로 보존합니다.</small>
      </label>
      <div className="form-grid three">
        <label className="field">
          <span>관련 날짜</span>
          <input defaultValue={entry?.eventDate ?? ""} name="eventDate" type="date" />
        </label>
        <label className="field">
          <span>날짜 정확도</span>
          <select defaultValue={entry?.eventDatePrecision ?? "DAY"} name="eventDatePrecision">
            <option value="DAY">정확한 날짜</option>
            <option value="MONTH">월 정도</option>
            <option value="YEAR">연도 정도</option>
            <option value="APPROXIMATE">대략적인 시기</option>
          </select>
        </label>
        <label className="field">
          <span>장소</span>
          <input defaultValue={entry?.locationText ?? ""} maxLength={120} name="locationText" />
        </label>
      </div>
      <label className="field">
        <span>태그</span>
        <input
          defaultValue={
            entry
              ? (() => {
                  try { return (JSON.parse(entry.tags) as string[]).join(", "); }
                  catch { return ""; }
                })()
              : ""
          }
          name="tags"
          placeholder="일상, 가족, 작은 행복"
        />
        <small>쉼표로 구분해주세요. 태그는 인기 순위에 사용하지 않습니다.</small>
      </label>
      <fieldset className="choice-list">
        <legend>공개 범위</legend>
        {[
          ["PRIVATE", "나만 보기", "로그인한 나만 볼 수 있습니다."],
          ["LINK", "링크 전용", "안전한 공유 링크를 받은 사람만 봅니다."],
          ["PUBLIC", "모두에게 공개", "공개 페이지에 표시됩니다."],
          ["PUBLIC_DISCOVERABLE", "공개 + 공정한 발견", "한 사람 만나기에도 포함됩니다."],
        ].map(([value, title, copy]) => (
          <label key={value}>
            <input
              defaultChecked={(entry?.visibility ?? "PRIVATE") === value}
              name="visibility"
              type="radio"
              value={value}
            />
            <span><strong>{title}</strong><small>{copy}</small></span>
          </label>
        ))}
      </fieldset>
      <label className="check-field">
        <input defaultChecked={Boolean(entry?.sensitiveContent)} name="sensitiveContent" type="checkbox" />
        <span><strong>민감한 내용 안내 표시</strong><small>읽기 전에 한 번 더 선택할 수 있도록 안내합니다.</small></span>
      </label>

      <section className="upload-panel">
        <div>
          <h2>사진</h2>
          <p>JPEG, PNG, WebP · 장당 8MB 이하 · 기록당 최대 6장</p>
        </div>
        {media.length ? (
          <div className="existing-media">
            {media.map((asset) => (
              <figure key={asset.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={asset.altText} src={`/api/media/${asset.id}`} />
                <figcaption>{asset.altText}</figcaption>
              </figure>
            ))}
          </div>
        ) : null}
        <label className="file-field">
          <span>{file ? "다른 사진 선택" : "사진 추가"}</span>
          <input
            accept="image/jpeg,image/png,image/webp"
            type="file"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>
        {previewUrl ? (
          <div className="photo-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={previewUrl} />
            <label className="field">
              <span>사진 대체 텍스트</span>
              <input maxLength={300} onChange={(event) => setAltText(event.target.value)} value={altText} />
            </label>
          </div>
        ) : null}
        {progress !== null ? (
          <div className="upload-progress" aria-live="polite">
            <span>사진 업로드 {progress}%</span>
            <progress max={100} value={progress} />
          </div>
        ) : null}
      </section>

      <div className="future-media">
        <span>음성 기록</span><small>접근 가능한 전사 구조를 준비 중입니다.</small>
        <span>영상 기록</span><small>자동 재생 없이 제공할 예정입니다.</small>
      </div>
      {message ? <p className="form-error" role="alert">{message}</p> : null}
      <div className="form-actions split-actions">
        <button
          className="button button-secondary"
          disabled={busy}
          type="button"
          onClick={(event) => {
            const form = event.currentTarget.form;
            if (form) void save(new FormData(form), "DRAFT");
          }}
        >
          임시 저장
        </button>
        <button className="button button-primary" disabled={busy} type="submit">
          {busy ? "안전하게 저장하는 중…" : "기록 저장"}
        </button>
      </div>
    </form>
  );
}
