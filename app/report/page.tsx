import type { Metadata } from "next";
import { ReportForm } from "../_components/ReportForm";

export const metadata: Metadata = { title: "신고하기" };

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ profileId?: string; entryId?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="shell form-page narrow-form">
      <div className="form-page-head">
        <p className="eyebrow">안전과 존중</p>
        <h1>신고하기</h1>
        <p>
          개인정보 노출, 사칭, 괴롭힘, 본인의 뜻에 반하는 공개가 의심되면
          알려주세요. 심각한 신고는 먼저 임시 비공개 후 검토할 수 있습니다.
        </p>
      </div>
      {params.profileId || params.entryId ? (
        <ReportForm archiveEntryId={params.entryId} profileId={params.profileId} />
      ) : (
        <aside className="notice">
          <strong>신고 대상을 먼저 열어주세요.</strong>
          <p>공개 프로필 하단의 ‘이 페이지 신고하기’를 이용하면 대상을 안전하게 연결할 수 있습니다.</p>
        </aside>
      )}
    </div>
  );
}
