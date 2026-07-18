import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <strong>사람의 기억</strong>
          <p>모든 삶을 같은 무게로 대하는 비영리 기록 공간</p>
        </div>
        <nav aria-label="하단 메뉴">
          <Link href="/principles">운영 원칙</Link>
          <Link href="/privacy">개인정보 원칙</Link>
          <Link href="/report">신고하기</Link>
        </nav>
        <p className="footer-promise">
          광고 없음 · 데이터 판매 없음 · AI 학습 사용 없음
        </p>
      </div>
    </footer>
  );
}
