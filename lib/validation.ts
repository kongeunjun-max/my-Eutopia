import { z } from "zod";
import { VISIBILITIES } from "./types";

const safeText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value.replace(/\u0000/g, ""));

export const slugSchema = z
  .string()
  .trim()
  .min(3, "주소는 3자 이상이어야 합니다.")
  .max(48)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.",
  );

export const profileInputSchema = z.object({
  displayName: safeText(60).pipe(z.string().min(1, "표시 이름을 입력해주세요.")),
  slug: slugSchema,
  shortIntroduction: safeText(160),
  biography: safeText(3000),
  publicPageEnabled: z.boolean().default(false),
  discoverable: z.boolean().default(false),
  searchIndexable: z.boolean().default(false),
  themePreference: z.enum(["clay", "moss", "sunrise"]).default("clay"),
});

export const entryInputSchema = z.object({
  title: safeText(120).pipe(z.string().min(1, "제목을 입력해주세요.")),
  body: safeText(20000).pipe(z.string().min(1, "기억을 한 문장 이상 남겨주세요.")),
  type: z.enum(["SHORT", "STORY", "PROMPT", "PHOTO"]).default("STORY"),
  promptQuestionId: z.string().max(80).nullable().optional(),
  eventDate: z.string().max(32).nullable().optional(),
  eventDatePrecision: z.enum(["DAY", "MONTH", "YEAR", "APPROXIMATE"]).default("DAY"),
  locationText: safeText(120).nullable().optional(),
  tags: z.array(safeText(30)).max(10).default([]),
  visibility: z.enum(VISIBILITIES).default("PRIVATE"),
  discoverable: z.boolean().default(false),
  sensitiveContent: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
});

export const reportInputSchema = z.object({
  profileId: z.string().max(80).nullable().optional(),
  archiveEntryId: z.string().max(80).nullable().optional(),
  category: z.enum([
    "PRIVACY",
    "IMPERSONATION",
    "FALSE_INFORMATION",
    "DEFAMATION",
    "HARASSMENT",
    "VIOLENCE",
    "MINOR_SAFETY",
    "COPYRIGHT",
    "AGAINST_WISHES",
    "OTHER",
  ]),
  description: safeText(2000),
});

export const reactionInputSchema = z.object({
  profileId: z.string().min(1).max(80),
  archiveEntryId: z.string().max(80).nullable().optional(),
  reactionType: z.enum([
    "READ_WITH_GRATITUDE",
    "WILL_REMEMBER",
    "REFLECTED_ON_MY_LIFE",
    "STAYED_WITH_ME",
  ]),
});

export const legacyInputSchema = z.object({
  enabled: z.boolean(),
  inactivityContactEnabled: z.boolean(),
  posthumousDefaultVisibility: z.enum(["PRIVATE", "REVIEW_REQUIRED"]),
  allowFamilyContributions: z.boolean(),
  allowGuardianExport: z.boolean(),
  userInstructions: safeText(3000),
  guardian: z
    .object({
      email: z.string().trim().email().max(254),
      name: safeText(80),
      relationshipDescription: safeText(160),
    })
    .nullable()
    .optional(),
});

export const mediaInputSchema = z.object({
  entryId: z.string().min(1).max(80),
  altText: safeText(300).pipe(
    z.string().min(1, "사진을 이해할 수 있는 대체 텍스트를 입력해주세요."),
  ),
});

export const adminReportActionSchema = z.object({
  action: z.enum(["DISMISS", "REVIEW", "HIDE"]),
  resolution: safeText(1000),
});

export function createSlug(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  if (/^[a-z0-9]/.test(normalized)) return normalized || "my-story";
  const suffix = Array.from(value)
    .slice(0, 4)
    .map((char) => char.codePointAt(0)?.toString(36) ?? "")
    .join("");
  return `story-${suffix || "memory"}`;
}
