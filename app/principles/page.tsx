import type { Metadata } from "next";

export const metadata: Metadata = { title: "운영 원칙" };

const principles = [
  ["감동을 연출하지 않습니다", "비극이나 불행을 더 노출하지 않습니다. 감동은 진실한 기록과 차분한 만남에서 자연스럽게 생겨야 합니다."],
  ["사람을 콘텐츠로 만들지 않습니다", "조회 수, 체류 시간, 좋아요와 순위로 한 사람을 평가하지 않습니다."],
  ["모든 삶을 동등하게 대합니다", "유명함, 직업, 자산, 극적인 사연과 무관하게 모든 공개 페이지에 공정한 발견 기회를 줍니다."],
  ["현재의 삶에 초점을 둡니다", "지금의 나를 알아가고, 일상의 기억을 남기며, 가족과 대화를 시작하는 경험을 중심에 둡니다."],
  ["기록자가 통제합니다", "기본값은 비공개입니다. 기록자는 언제든 공개 범위를 바꾸고 내보내거나 삭제할 수 있습니다."],
  ["사람이 남긴 말을 지킵니다", "고인을 흉내 내거나 본인이 하지 않은 말을 생성하지 않습니다. 가족의 기록은 출처를 분명히 표시합니다."],
];

export default function PrinciplesPage() {
  return (
    <article className="shell reading-page">
      <p className="eyebrow">운영 원칙</p>
      <h1>기술보다 먼저 지키는 여섯 가지 기준</h1>
      <p className="lead">
        모든 기능은 “삶을 더 깊이 이해하게 만드는가, 아니면 삶을 소비하게
        만드는가”라는 질문을 통과해야 합니다.
      </p>
      <ol className="principle-list">
        {principles.map(([title, body], index) => (
          <li key={title}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h2>{title}</h2>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
