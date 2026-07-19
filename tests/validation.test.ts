import assert from "node:assert/strict";
import test from "node:test";
import {
  createSlug,
  entryInputSchema,
  profileInputSchema,
  slugSchema,
} from "../lib/validation";
import { sanitizeDownloadName, sha256 } from "../lib/security";

test("slugs use a stable URL-safe format", () => {
  assert.equal(slugSchema.parse("my-life-story"), "my-life-story");
  assert.equal(slugSchema.safeParse("Not safe").success, false);
  assert.match(createSlug("은준의 기억"), /^story-[a-z0-9]+$/);
});

test("profile and entry validation strip null bytes and cap unsafe input", () => {
  const profile = profileInputSchema.parse({
    displayName: "은\u0000준",
    slug: "eun-jun",
    shortIntroduction: "",
    biography: "",
    publicPageEnabled: false,
    discoverable: true,
    searchIndexable: true,
    themePreference: "moss",
  });
  assert.equal(profile.displayName, "은준");

  const result = entryInputSchema.safeParse({
    title: "제목",
    body: "본문",
    type: "STORY",
    tags: Array.from({ length: 11 }, (_, index) => `태그-${index}`),
    visibility: "PRIVATE",
    status: "DRAFT",
  });
  assert.equal(result.success, false);
});

test("export helpers produce deterministic hashes and safe filenames", async () => {
  assert.equal(
    await sha256("memory"),
    "c064fbca9d9de8dd9bb0624984403b28d0da807a69365d4f7fb09123ecb0c405",
  );
  assert.equal(sanitizeDownloadName(" 나의 / 기억: 2026 "), "나의-기억-2026");
});
