import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMediaForEntry,
  getProfileBySlug,
  getPublicEntries,
} from "@/lib/database";
import { PublicProfileView } from "../../_components/PublicProfileView";

type Context = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getProfileBySlug(slug);
  if (!profile) return { title: "페이지를 찾을 수 없습니다" };
  return {
    title: `${profile.displayName}의 기록`,
    description: profile.shortIntroduction,
    robots: profile.searchIndexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default async function PersonPage({ params }: Context) {
  const { slug } = await params;
  const profile = await getProfileBySlug(slug);
  if (!profile) notFound();
  const publicEntries = await getPublicEntries(profile.id);
  const entries = await Promise.all(
    publicEntries.map(async (entry) => ({
      entry,
      media: await getMediaForEntry(entry.id),
    })),
  );
  return <PublicProfileView entries={entries} profile={profile} />;
}
