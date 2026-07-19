import type { Metadata } from "next";
import Link from "next/link";
import { requireAppUser } from "@/lib/auth";
import { DeleteAccountForm } from "../../_components/DeleteAccountForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "계정 설정" };

export default async function AccountSettingsPage() {
  const user = await requireAppUser("/settings/account");
  return (
    <div className="shell form-page narrow-form">
      <div className="form-page-head">
        <p className="eyebrow">계정과 개인정보</p>
        <h1>내 계정을 관리합니다.</h1>
        <p>로그인 이메일: {user.email}</p>
      </div>
      <section className="settings-card">
        <h2>삭제 전 내보내기</h2>
        <p>삭제 요청 전 JSON, HTML, Markdown 보관본을 내려받아주세요.</p>
        <Link className="button button-secondary" href="/settings/export">데이터 내보내기</Link>
      </section>
      <DeleteAccountForm />
    </div>
  );
}
