import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/auth";
import {
  getEntryById,
  getMediaForEntry,
  getPromptQuestions,
} from "@/lib/database";
import { EntryForm } from "../../../_components/EntryForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "기록 수정" };

async function EditEntry({ id }: { id: string }) {
  const user = await requireAppUser(`/archive/${id}/edit`);
  const [entry, prompts, media] = await Promise.all([
    getEntryById(id),
    getPromptQuestions(),
    getMediaForEntry(id),
  ]);
  if (!entry || entry.authorUserId !== user.id || entry.deletedAt) notFound();
  return (
    <div className="shell form-page">
      <div className="form-page-head">
        <p className="eyebrow">기록 수정</p>
        <h1>{entry.title}</h1>
        <p>문장과 공개 여부는 언제든 다시 고를 수 있습니다.</p>
      </div>
      <EntryForm entry={entry} media={media} prompts={prompts} />
    </div>
  );
}

export default async function EditEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditEntry id={id} />;
}
