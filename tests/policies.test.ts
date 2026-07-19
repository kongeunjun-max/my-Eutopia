import assert from "node:assert/strict";
import test from "node:test";
import {
  canAppearInDiscovery,
  canTransitionLifecycle,
  canViewEntry,
  canViewProfile,
  normalizeVisibility,
} from "../lib/policies";
import type { AppUser, ArchiveEntry, PersonProfile } from "../lib/types";

const owner: AppUser = {
  id: "owner",
  email: "owner@example.test",
  displayName: "기록자",
  role: "USER",
  status: "ACTIVE",
};

const profile: PersonProfile = {
  id: "profile",
  userId: owner.id,
  slug: "memory-owner",
  displayName: "기록자",
  shortIntroduction: "",
  biography: "",
  lifecycleStatus: "LIVING",
  discoverable: true,
  publicPageEnabled: true,
  searchIndexable: false,
  themePreference: "clay",
};

const entry: ArchiveEntry = {
  id: "entry",
  profileId: profile.id,
  sectionId: null,
  authorUserId: owner.id,
  promptQuestionId: null,
  type: "STORY",
  title: "기억",
  body: "본문",
  eventDate: null,
  eventDatePrecision: null,
  locationText: null,
  tags: "[]",
  originalLanguage: "ko",
  visibility: "PUBLIC_DISCOVERABLE",
  discoverable: true,
  sensitiveContent: false,
  contentOrigin: "SELF_AUTHORED",
  status: "PUBLISHED",
  publishedAt: "2026-07-19T00:00:00.000Z",
  deletedAt: null,
  createdAt: "2026-07-19T00:00:00.000Z",
  updatedAt: "2026-07-19T00:00:00.000Z",
};

test("public visibility never overrides review or deletion states", () => {
  assert.equal(canViewEntry(entry, null), true);
  assert.equal(canViewEntry({ ...entry, status: "UNDER_REVIEW" }, null), false);
  assert.equal(canViewEntry({ ...entry, deletedAt: "now" }, null), false);
  assert.equal(
    canViewEntry({ ...entry, visibility: "LINK" }, null, true),
    true,
  );
  assert.equal(
    canViewEntry({ ...entry, visibility: "LINK" }, null, false),
    false,
  );
});

test("owners retain access while public profile review states stay closed", () => {
  assert.equal(canViewProfile(profile, owner), true);
  assert.equal(canViewProfile(profile, null), true);
  assert.equal(
    canViewProfile({ ...profile, lifecycleStatus: "UNDER_REVIEW" }, null),
    false,
  );
});

test("discovery requires explicit profile and entry consent", () => {
  assert.equal(canAppearInDiscovery(profile, [entry]), true);
  assert.equal(
    canAppearInDiscovery({ ...profile, discoverable: false }, [entry]),
    false,
  );
  assert.equal(
    canAppearInDiscovery(profile, [{ ...entry, visibility: "PUBLIC" }]),
    false,
  );
});

test("visibility normalization and lifecycle transitions are conservative", () => {
  assert.deepEqual(normalizeVisibility("PRIVATE", true), {
    visibility: "PUBLIC_DISCOVERABLE",
    discoverable: true,
  });
  assert.deepEqual(normalizeVisibility("PUBLIC", false), {
    visibility: "PUBLIC",
    discoverable: false,
  });
  assert.equal(canTransitionLifecycle("LIVING", "LEGACY_READY", "USER"), true);
  assert.equal(canTransitionLifecycle("LIVING", "MEMORIAL", "USER"), false);
  assert.equal(canTransitionLifecycle("LIVING", "MEMORIAL", "ADMIN"), true);
});
