import type { Metadata } from "next";

export const metadata: Metadata = { title: "개인정보 원칙" };

export default function PrivacyPage() {
  return (
    <article className="shell reading-page">
      <p className="eyebrow">개인정보와 기록 소유권</p>
      <h1>당신의 기록은 당신의 것입니다.</h1>
      <p className="lead">
        필요한 정보만 수집하고, 명시적으로 공개한 기록만 공개합니다. 기본
        공개 범위는 언제나 비공개입니다.
      </p>
      <div className="policy-grid">
        <section>
          <h2>하지 않는 일</h2>
          <ul>
            <li>광고 추적과 제3자 광고 SDK</li>
            <li>사용자 기록의 판매와 프로파일링</li>
            <li>사용자 기록을 이용한 AI 모델 학습</li>
            <li>공개 반응 수와 조회 수 집계</li>
          </ul>
        </section>
        <section>
          <h2>기록자가 할 수 있는 일</h2>
          <ul>
            <li>기록마다 공개 범위 선택</li>
            <li>언제든 수정, 비공개 전환, 삭제</li>
            <li>JSON, HTML, Markdown으로 내보내기</li>
            <li>계정과 콘텐츠 삭제 요청</li>
          </ul>
        </section>
      </div>
      <aside className="notice">
        <strong>공개 기록에 대한 현실적인 안내</strong>
        <p>
          공개 웹에 게시한 내용은 다른 사람이 복사하거나 보관할 수 있습니다.
          민감한 개인정보는 공개하지 말고, 공개 여부는 언제든 다시 점검해주세요.
        </p>
      </aside>
    </article>
  );
}
