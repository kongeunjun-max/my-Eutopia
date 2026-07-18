import type { Metadata } from "next";
import Link from "next/link";
import { chatGPTSignInPath } from "../chatgpt-auth";

export const metadata: Metadata = { title: "로그인" };

export default function SignInPage() {
  return (
    <div className="shell auth-page">
      <section className="auth-card">
        <p className="eyebrow">안전한 로그인</p>
        <h1>당신의 기록으로 돌아오세요.</h1>
        <p>
          계정 비밀번호를 이 서비스가 직접 보관하지 않도록 ChatGPT의 안전한
          로그인 흐름을 사용합니다.
        </p>
        <Link
          className="button button-primary button-wide"
          href={chatGPTSignInPath("/home")}
        >
          ChatGPT로 안전하게 로그인
        </Link>
        <p className="form-note">
          로그인하면 <Link href="/privacy">개인정보 처리 원칙</Link>과 운영
          원칙에 동의한 것으로 간주됩니다. 만 14세 미만은 보호자와 함께
          이용해주세요.
        </p>
      </section>
    </div>
  );
}
