import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/auth";
import { getDatabase, getProfileByUserId } from "@/lib/database";
import { LegacyForm } from "../../_components/LegacyForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "내 기록의 미래" };

export default async function LegacySettingsPage() {
  const user = await requireAppUser("/settings/legacy");
  const profile = await getProfileByUserId(user.id);
  if (!profile) notFound();
  const db = await getDatabase();
  const settings = await db
    .prepare(
      `SELECT enabled, inactivity_contact_enabled AS inactivityContactEnabled,
       posthumous_default_visibility AS posthumousDefaultVisibility,
       allow_family_contributions AS allowFamilyContributions,
       allow_guardian_export AS allowGuardianExport,
       user_instructions AS userInstructions
       FROM legacy_settings WHERE profile_id = ?`,
    )
    .bind(profile.id)
    .first();
  return (
    <div className="shell form-page">
      <div className="form-page-head">
        <p className="eyebrow">내 기록의 미래</p>
        <h1>오래 남을 기록에 내 뜻을 적어둡니다.</h1>
        <p>
          두려움을 준비하는 설정이 아닙니다. 내가 오랫동안 접속하지 못하는
          경우에도 기록이 내 의사와 다르게 바뀌지 않도록 하는 보호 장치입니다.
        </p>
      </div>
      <LegacyForm settings={settings} />
    </div>
  );
}
