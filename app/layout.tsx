import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "사람의 기억 — 비영리 인간 기억 아카이브",
    template: "%s | 사람의 기억",
  },
  description:
    "사람들이 자신의 삶을 자신의 언어로 남기고, 한 번에 한 사람의 삶을 존중하며 만나는 비영리 인간 기억 아카이브입니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    title: "사람의 기억",
    description: "모든 삶은 기록할 가치가 있습니다.",
  },
  twitter: {
    card: "summary_large_image",
    title: "사람의 기억",
    description: "모든 삶은 기록할 가치가 있습니다.",
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <a className="skip-link" href="#main-content">
          본문으로 건너뛰기
        </a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
