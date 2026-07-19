import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/auth";
import {
  getMediaForEntry,
  getProfileByUserId,
  getPublicEntries,
} from "@/lib/database";
import { PublicProfileView } from "../../_components/PublicProfileView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "공개 페이지 미리 보기",
  robots: { index: false, follow: false },
};

export default async function ProfilePreviewPage() {
  const user = await requireAppUser("/profile/preview");
  const profile = await getProfileByUserId(user.id);
  if (!profile) notFound();
  const publicEntries = await getPublicEntries(profile.id);
  const entries = await Promise.all(
    publicEntries.map(async (entry) => ({
      entry,
      media: await getMediaForEntry(entry.id),
    })),
  );
  return (
    <PublicProfileView
      entries={entries}
      ownerPreview
      profile={profile}
    />
  );
}
