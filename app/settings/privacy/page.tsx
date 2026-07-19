import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/auth";
import { getProfileByUserId } from "@/lib/database";
import { ProfileForm } from "../../_components/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "공개와 개인정보 설정" };

export default async function PrivacySettingsPage() {
  const user = await requireAppUser("/settings/privacy");
  const profile = await getProfileByUserId(user.id);
  if (!profile) notFound();
  return (
    <div className="shell form-page">
      <div className="form-page-head">
        <p className="eyebrow">공개와 개인정보</p>
        <h1>보이는 범위는 내가 정합니다.</h1>
        <p>
          공개 페이지, 공정한 랜덤 발견, 검색엔진 노출은 서로 다른 선택입니다.
          색상뿐 아니라 문장으로 현재 상태를 확인할 수 있습니다.
        </p>
      </div>
      <ProfileForm profile={profile} />
    </div>
  );
}
