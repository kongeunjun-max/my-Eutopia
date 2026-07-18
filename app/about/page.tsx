import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "프로젝트 소개" };

export default function AboutPage() {
  return (
    <article className="shell reading-page">
      <p className="eyebrow">프로젝트 소개</p>
      <h1>사람의 삶이 왜곡되지 않은 채 미래에 남도록</h1>
      <p className="lead">
        사람의 기억은 수익이나 체류 시간을 늘리기 위한 서비스가 아닙니다.
        사람들이 자신의 언어로 삶을 기록하고, 서로 다른 삶을 존중하며 만나는
        비영리 아카이브입니다.
      </p>
      <div className="reading-columns">
        <section>
          <h2>삶의 현재를 기록합니다</h2>
          <p>
            이곳은 죽음을 준비하게 하는 추모 사이트가 아닙니다. 좋아하는 것,
            평범한 하루, 감사와 가치관처럼 지금의 삶을 알아가는 기록이 중심입니다.
          </p>
        </section>
        <section>
          <h2>사람을 콘텐츠로 만들지 않습니다</h2>
          <p>
            숫자로 사람을 평가하지 않고, 빠르게 넘기는 화면도 만들지 않습니다.
            한 번에 한 사람의 기록을 충분히 읽는 만남을 설계합니다.
          </p>
        </section>
        <section>
          <h2>기록한 사람의 뜻을 지킵니다</h2>
          <p>
            공개 여부와 기록의 미래는 기록자가 정합니다. 가족이나 관리인이
            추가한 내용은 본인의 생전 기록과 분명히 구분합니다.
          </p>
        </section>
      </div>
      <div className="button-row">
        <Link className="button button-primary" href="/onboarding">
          내 기록 시작하기
        </Link>
        <Link className="button button-secondary" href="/principles">
          운영 원칙 보기
        </Link>
      </div>
    </article>
  );
}
