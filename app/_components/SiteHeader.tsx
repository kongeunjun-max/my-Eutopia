import Link from "next/link";
import { ko } from "@/lib/i18n/ko";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="사람의 기억 홈">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{ko.brand}</span>
        </Link>
        <nav className="main-nav" aria-label="주요 메뉴">
          <Link href="/about">{ko.nav.about}</Link>
          <Link href="/meet-someone">{ko.nav.meet}</Link>
          <Link href="/home">{ko.nav.archive}</Link>
        </nav>
      </div>
    </header>
  );
}
