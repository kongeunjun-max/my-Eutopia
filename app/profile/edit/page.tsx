import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/auth";
import { getProfileByUserId } from "@/lib/database";
import { ProfileForm } from "../../_components/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "나의 페이지 수정" };

export default async function ProfileEditPage() {
  const user = await requireAppUser("/profile/edit");
  const profile = await getProfileByUserId(user.id);
  if (!profile) notFound();
  return (
    <div className="shell form-page">
      <div className="form-page-head">
        <p className="eyebrow">나의 페이지</p>
        <h1>지금의 나를 소개하는 방식</h1>
        <p>실명이나 직업을 공개할 필요는 없습니다. 편안한 만큼만 적어주세요.</p>
      </div>
      <ProfileForm profile={profile} />
    </div>
  );
}
