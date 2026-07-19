import type { Metadata } from "next";
import Link from "next/link";
import { requireAppUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "데이터 내보내기" };

export default async function ExportSettingsPage() {
  await requireAppUser("/settings/export");
  return (
    <div className="shell form-page narrow-form">
      <div className="form-page-head">
        <p className="eyebrow">데이터 이동권</p>
        <h1>내 기록을 내 컴퓨터에 보관합니다.</h1>
        <p>
          특정 서비스에 종속되지 않도록 구조화된 데이터와 사람이 바로 읽을
          수 있는 파일을 제공합니다.
        </p>
      </div>
      <div className="export-grid">
        <article>
          <span>JSON</span>
          <h2>구조화된 전체 데이터</h2>
          <p>프로필, 모든 기록, 공개 범위, 사진 목록, 레거시 설정과 무결성 manifest를 포함합니다.</p>
          <a className="button button-secondary" download href="/api/export?format=json">JSON 내려받기</a>
        </article>
        <article>
          <span>HTML</span>
          <h2>브라우저로 읽는 보관본</h2>
          <p>서비스가 없어도 일반 브라우저에서 열어 읽을 수 있는 정적 문서입니다.</p>
          <a className="button button-secondary" download href="/api/export?format=html">HTML 내려받기</a>
        </article>
        <article>
          <span>Markdown</span>
          <h2>간단하고 오래가는 문서</h2>
          <p>다른 노트나 문서 도구로 옮기기 쉬운 공개 형식입니다.</p>
          <a className="button button-secondary" download href="/api/export?format=markdown">Markdown 내려받기</a>
        </article>
      </div>
      <aside className="notice">
        <strong>사진 원본에 대하여</strong>
        <p>
          현재 MVP 내보내기에는 보호된 사진의 파일 목록과 체크섬이 포함됩니다.
          원본 사진을 하나의 압축 파일에 묶는 기능은 다음 버전에서 추가됩니다.
        </p>
      </aside>
      <Link className="text-link" href="/settings/account">계정과 삭제 설정으로 이동 →</Link>
    </div>
  );
}
