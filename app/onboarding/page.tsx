import type { Metadata } from "next";
import { requireAppUser } from "@/lib/auth";
import { OnboardingFlow } from "../_components/OnboardingFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "첫 기록 시작하기" };

export default async function OnboardingPage() {
  const user = await requireAppUser("/onboarding");
  return <OnboardingFlow initialName={user.displayName} />;
}
