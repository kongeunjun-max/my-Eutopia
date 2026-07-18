import type {
  AppUser,
  ArchiveEntry,
  LifecycleStatus,
  PersonProfile,
  Visibility,
} from "./types";

export function canViewProfile(
  profile: Pick<PersonProfile, "userId" | "publicPageEnabled" | "lifecycleStatus">,
  viewer: Pick<AppUser, "id" | "role"> | null,
): boolean {
  if (viewer?.id === profile.userId || viewer?.role === "ADMIN") return true;
  return (
    Boolean(profile.publicPageEnabled) &&
    profile.lifecycleStatus !== "UNDER_REVIEW" &&
    profile.lifecycleStatus !== "ARCHIVED"
  );
}

export function canViewEntry(
  entry: Pick<
    ArchiveEntry,
    "authorUserId" | "visibility" | "status" | "deletedAt"
  >,
  viewer: Pick<AppUser, "id" | "role"> | null,
  hasValidShareToken = false,
): boolean {
  if (viewer?.id === entry.authorUserId || viewer?.role === "ADMIN") return true;
  if (entry.deletedAt || entry.status !== "PUBLISHED") return false;
  if (entry.visibility === "PUBLIC" || entry.visibility === "PUBLIC_DISCOVERABLE") {
    return true;
  }
  return entry.visibility === "LINK" && hasValidShareToken;
}

export function canEditEntry(
  entry: Pick<ArchiveEntry, "authorUserId" | "status" | "contentOrigin">,
  viewer: Pick<AppUser, "id" | "role">,
  lifecycleStatus: LifecycleStatus,
): boolean {
  if (viewer.role === "ADMIN") return false;
  return (
    viewer.id === entry.authorUserId &&
    lifecycleStatus !== "MEMORIAL" &&
    lifecycleStatus !== "ARCHIVED" &&
    entry.contentOrigin === "SELF_AUTHORED"
  );
}

export function canManageLegacySettings(
  profile: Pick<PersonProfile, "userId">,
  viewer: Pick<AppUser, "id">,
): boolean {
  return profile.userId === viewer.id;
}

export function canModerateContent(viewer: Pick<AppUser, "role">): boolean {
  return viewer.role === "ADMIN";
}

export function canAppearInDiscovery(
  profile: Pick<
    PersonProfile,
    "publicPageEnabled" | "discoverable" | "lifecycleStatus"
  >,
  entries: Array<
    Pick<ArchiveEntry, "visibility" | "discoverable" | "status" | "deletedAt">
  >,
): boolean {
  if (
    !profile.publicPageEnabled ||
    !profile.discoverable ||
    profile.lifecycleStatus === "UNDER_REVIEW" ||
    profile.lifecycleStatus === "ARCHIVED"
  ) {
    return false;
  }
  return entries.some(
    (entry) =>
      !entry.deletedAt &&
      entry.status === "PUBLISHED" &&
      entry.visibility === "PUBLIC_DISCOVERABLE" &&
      Boolean(entry.discoverable),
  );
}

export function normalizeVisibility(
  visibility: Visibility,
  discoverable: boolean,
): { visibility: Visibility; discoverable: boolean } {
  if (visibility === "PUBLIC_DISCOVERABLE" || discoverable) {
    return { visibility: "PUBLIC_DISCOVERABLE", discoverable: true };
  }
  return { visibility, discoverable: false };
}

export function canTransitionLifecycle(
  current: LifecycleStatus,
  next: LifecycleStatus,
  actorRole: AppUser["role"],
): boolean {
  if (current === next) return true;
  if (next === "MEMORIAL" || current === "MEMORIAL") {
    return actorRole === "ADMIN";
  }
  if (next === "UNDER_REVIEW" || next === "ARCHIVED") {
    return actorRole === "ADMIN";
  }
  return current === "LIVING" && next === "LEGACY_READY";
}
