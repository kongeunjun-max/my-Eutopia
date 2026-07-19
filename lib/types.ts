export const VISIBILITIES = [
  "PRIVATE",
  "LINK",
  "PUBLIC",
  "PUBLIC_DISCOVERABLE",
] as const;

export type Visibility = (typeof VISIBILITIES)[number];
export type UserRole = "USER" | "ADMIN";
export type EntryStatus = "DRAFT" | "PUBLISHED" | "UNDER_REVIEW" | "ARCHIVED";
export type LifecycleStatus =
  | "LIVING"
  | "LEGACY_READY"
  | "MEMORIAL"
  | "UNDER_REVIEW"
  | "ARCHIVED";

export type AppUser = {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: string;
};

export type PersonProfile = {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  shortIntroduction: string;
  biography: string;
  lifecycleStatus: LifecycleStatus;
  discoverable: number | boolean;
  publicPageEnabled: number | boolean;
  searchIndexable: number | boolean;
  themePreference: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ArchiveEntry = {
  id: string;
  profileId: string;
  sectionId: string | null;
  authorUserId: string;
  promptQuestionId: string | null;
  type: string;
  title: string;
  body: string;
  eventDate: string | null;
  eventDatePrecision: string | null;
  locationText: string | null;
  tags: string;
  originalLanguage: string;
  visibility: Visibility;
  discoverable: number | boolean;
  sensitiveContent: number | boolean;
  contentOrigin: string;
  status: EntryStatus;
  publishedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MediaAsset = {
  id: string;
  archiveEntryId: string;
  originalFilename: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  storageKey?: string;
};

export type PublicProfile = Pick<
  PersonProfile,
  | "id"
  | "slug"
  | "displayName"
  | "shortIntroduction"
  | "biography"
  | "lifecycleStatus"
  | "themePreference"
  | "searchIndexable"
>;

export type PublicEntry = Pick<
  ArchiveEntry,
  | "id"
  | "profileId"
  | "type"
  | "title"
  | "body"
  | "eventDate"
  | "eventDatePrecision"
  | "locationText"
  | "tags"
  | "sensitiveContent"
  | "contentOrigin"
  | "publishedAt"
  | "createdAt"
>;
