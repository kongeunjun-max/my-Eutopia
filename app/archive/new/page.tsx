import type { Metadata } from "next";
import { requireAppUser } from "@/lib/auth";
import { getPromptQuestions } from "@/lib/database";
import { EntryForm } from "../../_components/EntryForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "새 기록" };

export default async function NewEntryPage() {
  await requireAppUser("/archive/new");
  const prompts = await getPromptQuestions();
  return (
    <div className="shell form-page">
      <div className="form-page-head">
        <p className="eyebrow">새 기록</p>
        <h1>오늘의 작은 장면을 남겨보세요.</h1>
        <p>당신이 편안한 만큼만 기록하세요. 임시 저장으로 남겨도 괜찮습니다.</p>
      </div>
      <EntryForm prompts={prompts} />
    </div>
  );
}
