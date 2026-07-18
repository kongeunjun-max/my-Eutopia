import type { Metadata } from "next";
import Link from "next/link";
import { ko } from "@/lib/i18n/ko";

export const metadata: Metadata = {
  title: "모든 삶은 기록할 가치가 있습니다",
  description: ko.home.description,
};

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
        <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
        <div className="shell hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{ko.home.eyebrow}</p>
            <h1>{ko.home.title}</h1>
            <p className="hero-description">{ko.home.description}</p>
            <div className="button-row">
              <Link className="button button-primary" href="/onboarding">
                {ko.home.write}
              </Link>
              <Link className="button button-secondary" href="/meet-someone">
                {ko.home.meet}
              </Link>
            </div>
          </div>
          <div className="memory-window" aria-label="기억의 작은 장면 예시">
            <div className="window-sky">
              <span className="window-sun" />
              <span className="window-cloud window-cloud-one" />
              <span className="window-cloud window-cloud-two" />
            </div>
            <blockquote>
              “비가 그친 저녁, 사람들이 하나둘 우산을 접었습니다.”
              <cite>어느 평범한 하루의 기록</cite>
            </blockquote>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell reason-grid">
          <div>
            <p className="eyebrow">이곳이 존재하는 이유</p>
            <h2>
              삶을 보여주기보다,
              <br />
              삶을 남기는 곳
            </h2>
          </div>
          <div className="prose-large">
            <p>
              이름난 업적이 없어도, 극적인 사연이 없어도 괜찮습니다.
              좋아하는 냄새, 오래 지킨 원칙, 누군가에게 전하고 싶은 한
              문장도 한 사람의 삶을 이룹니다.
            </p>
            <p>
              기록은 완성해야 하는 과제가 아닙니다. 오늘의 작은 장면부터
              당신이 편안한 만큼만 천천히 쌓아가세요.
            </p>
          </div>
        </div>
      </section>

      <section className="section soft-section">
        <div className="shell">
          <div className="section-heading">
            <p className="eyebrow">무엇을 남길 수 있나요</p>
            <h2>거창하지 않은 것들을 위한 자리</h2>
          </div>
          <div className="record-grid">
            {[
              ["작은 기쁨", "최근 당신을 웃게 한 사소한 일"],
              ["나의 가치관", "오래 지키고 싶은 생각과 선택"],
              ["평범한 하루", "사진처럼 남기고 싶은 오늘의 장면"],
              ["고마운 마음", "내 삶을 지탱해 준 사람과 일"],
              ["변화의 순간", "생각과 방향을 바꾼 경험"],
              ["미래에게", "가족과 다음 세대에 남길 이야기"],
            ].map(([title, copy], index) => (
              <article className="record-card" key={title}>
                <span className={`record-dot record-dot-${(index % 3) + 1}`} />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell meeting-grid">
          <div className="meeting-visual" aria-hidden="true">
            <span className="meeting-shape meeting-shape-a" />
            <span className="meeting-line" />
            <span className="meeting-shape meeting-shape-b" />
          </div>
          <div>
            <p className="eyebrow">한 번에 한 사람</p>
            <h2>넘겨보지 않고, 천천히 만납니다</h2>
            <p className="prose-large">
              인기, 조회 수, 반응 수로 사람을 고르지 않습니다. 공개와 발견에
              동의한 사람 모두에게 같은 기회를 주며, 한 사람의 페이지를
              충분히 읽을 수 있는 여백을 둡니다.
            </p>
            <Link className="text-link" href="/meet-someone">
              한 사람을 만나보세요 <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section principles-strip">
        <div className="shell">
          <p className="eyebrow">우리의 약속</p>
          <div className="promise-grid">
            <article>
              <span aria-hidden="true">01</span>
              <h3>기록의 통제권</h3>
              <p>기록마다 공개 범위를 고르고 언제든 수정·삭제·내보낼 수 있습니다.</p>
            </article>
            <article>
              <span aria-hidden="true">02</span>
              <h3>인기 경쟁 없음</h3>
              <p>공개 좋아요, 조회 수, 팔로워, 순위와 무한 스크롤을 만들지 않습니다.</p>
            </article>
            <article>
              <span aria-hidden="true">03</span>
              <h3>광고와 판매 없음</h3>
              <p>기록을 광고, 데이터 판매, 사용자 프로파일링, AI 학습에 쓰지 않습니다.</p>
            </article>
          </div>
          <Link className="text-link" href="/principles">
            운영 원칙 전문 읽기 <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="section final-cta">
        <div className="shell cta-panel">
          <div>
            <p className="eyebrow">오늘의 첫 기록</p>
            <h2>작은 장면 하나면 충분합니다.</h2>
            <p>{ko.reassurance}</p>
          </div>
          <Link className="button button-primary" href="/onboarding">
            내 이야기 시작하기
          </Link>
        </div>
      </section>
    </>
  );
}
