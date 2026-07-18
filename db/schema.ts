import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
};

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    role: text("role").notNull().default("USER"),
    status: text("status").notNull().default("ACTIVE"),
    locale: text("locale").notNull().default("ko"),
    emailVerifiedAt: text("email_verified_at"),
    deletedAt: text("deleted_at"),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
);

export const personProfiles = sqliteTable(
  "person_profiles",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    slug: text("slug").notNull(),
    displayName: text("display_name").notNull(),
    shortIntroduction: text("short_introduction").notNull().default(""),
    biography: text("biography").notNull().default(""),
    representativeImageId: text("representative_image_id"),
    lifecycleStatus: text("lifecycle_status").notNull().default("LIVING"),
    discoverable: integer("discoverable", { mode: "boolean" })
      .notNull()
      .default(false),
    publicPageEnabled: integer("public_page_enabled", { mode: "boolean" })
      .notNull()
      .default(false),
    searchIndexable: integer("search_indexable", { mode: "boolean" })
      .notNull()
      .default(false),
    themePreference: text("theme_preference").notNull().default("clay"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("profiles_user_idx").on(table.userId),
    uniqueIndex("profiles_slug_idx").on(table.slug),
    index("profiles_discovery_idx").on(
      table.discoverable,
      table.publicPageEnabled,
      table.lifecycleStatus,
    ),
  ],
);

export const archiveSections = sqliteTable(
  "archive_sections",
  {
    id: text("id").primaryKey(),
    profileId: text("profile_id").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    visibility: text("visibility").notNull().default("PRIVATE"),
    ...timestamps,
  },
  (table) => [index("sections_profile_idx").on(table.profileId, table.sortOrder)],
);

export const promptQuestions = sqliteTable(
  "prompt_questions",
  {
    id: text("id").primaryKey(),
    category: text("category").notNull(),
    question: text("question").notNull(),
    description: text("description").notNull().default(""),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (table) => [index("prompts_active_idx").on(table.active, table.sortOrder)],
);

export const archiveEntries = sqliteTable(
  "archive_entries",
  {
    id: text("id").primaryKey(),
    profileId: text("profile_id").notNull(),
    sectionId: text("section_id"),
    authorUserId: text("author_user_id").notNull(),
    promptQuestionId: text("prompt_question_id"),
    type: text("type").notNull().default("STORY"),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    eventDate: text("event_date"),
    eventDatePrecision: text("event_date_precision").default("DAY"),
    locationText: text("location_text"),
    tags: text("tags").notNull().default("[]"),
    originalLanguage: text("original_language").notNull().default("ko"),
    visibility: text("visibility").notNull().default("PRIVATE"),
    discoverable: integer("discoverable", { mode: "boolean" })
      .notNull()
      .default(false),
    sensitiveContent: integer("sensitive_content", { mode: "boolean" })
      .notNull()
      .default(false),
    contentOrigin: text("content_origin").notNull().default("SELF_AUTHORED"),
    status: text("status").notNull().default("DRAFT"),
    publishedAt: text("published_at"),
    deletedAt: text("deleted_at"),
    ...timestamps,
  },
  (table) => [
    index("entries_profile_idx").on(
      table.profileId,
      table.status,
      table.createdAt,
    ),
    index("entries_discovery_idx").on(
      table.visibility,
      table.discoverable,
      table.status,
    ),
  ],
);

export const mediaAssets = sqliteTable(
  "media_assets",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id").notNull(),
    archiveEntryId: text("archive_entry_id").notNull(),
    storageKey: text("storage_key").notNull(),
    originalFilename: text("original_filename").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    width: integer("width"),
    height: integer("height"),
    altText: text("alt_text").notNull(),
    checksum: text("checksum").notNull(),
    uploadStatus: text("upload_status").notNull().default("READY"),
    deletedAt: text("deleted_at"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("media_storage_key_idx").on(table.storageKey),
    index("media_entry_idx").on(table.archiveEntryId),
  ],
);

export const shareTokens = sqliteTable(
  "share_tokens",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id").notNull(),
    ownerUserId: text("owner_user_id").notNull(),
    tokenHash: text("token_hash").notNull(),
    revokedAt: text("revoked_at"),
    expiresAt: text("expires_at"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("share_token_hash_idx").on(table.tokenHash),
    index("share_entry_idx").on(table.entryId),
  ],
);

export const legacySettings = sqliteTable("legacy_settings", {
  id: text("id").primaryKey(),
  profileId: text("profile_id").notNull().unique(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
  inactivityContactEnabled: integer("inactivity_contact_enabled", {
    mode: "boolean",
  })
    .notNull()
    .default(false),
  posthumousDefaultVisibility: text("posthumous_default_visibility")
    .notNull()
    .default("PRIVATE"),
  allowFamilyContributions: integer("allow_family_contributions", {
    mode: "boolean",
  })
    .notNull()
    .default(false),
  allowGuardianExport: integer("allow_guardian_export", { mode: "boolean" })
    .notNull()
    .default(false),
  allowGuardianEdits: integer("allow_guardian_edits", { mode: "boolean" })
    .notNull()
    .default(false),
  userInstructions: text("user_instructions").notNull().default(""),
  ...timestamps,
});

export const legacyGuardians = sqliteTable(
  "legacy_guardians",
  {
    id: text("id").primaryKey(),
    profileId: text("profile_id").notNull(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("PENDING"),
    invitedAt: text("invited_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    acceptedAt: text("accepted_at"),
    relationshipDescription: text("relationship_description")
      .notNull()
      .default(""),
    ...timestamps,
  },
  (table) => [index("guardians_profile_idx").on(table.profileId)],
);

export const quietReactions = sqliteTable(
  "quiet_reactions",
  {
    id: text("id").primaryKey(),
    senderUserId: text("sender_user_id"),
    profileId: text("profile_id").notNull(),
    archiveEntryId: text("archive_entry_id"),
    reactionType: text("reaction_type").notNull(),
    privateMessage: text("private_message"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("reactions_profile_idx").on(table.profileId, table.createdAt),
  ],
);

export const reports = sqliteTable(
  "reports",
  {
    id: text("id").primaryKey(),
    reporterUserId: text("reporter_user_id"),
    profileId: text("profile_id"),
    archiveEntryId: text("archive_entry_id"),
    category: text("category").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("OPEN"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: text("reviewed_at"),
    resolution: text("resolution"),
    ...timestamps,
  },
  (table) => [index("reports_status_idx").on(table.status, table.createdAt)],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorUserId: text("actor_user_id"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    metadata: text("metadata").notNull().default("{}"),
    ipHash: text("ip_hash"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("audit_created_idx").on(table.createdAt)],
);

export const exportRequests = sqliteTable(
  "export_requests",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    status: text("status").notNull().default("PENDING"),
    formatVersion: text("format_version").notNull().default("1.0"),
    fileKey: text("file_key"),
    requestedAt: text("requested_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    completedAt: text("completed_at"),
    expiresAt: text("expires_at"),
    errorMessage: text("error_message"),
  },
  (table) => [index("exports_user_idx").on(table.userId, table.requestedAt)],
);

export const discoveryHistory = sqliteTable(
  "discovery_history",
  {
    id: text("id").primaryKey(),
    viewerUserId: text("viewer_user_id"),
    anonymousSessionHash: text("anonymous_session_hash"),
    profileId: text("profile_id").notNull(),
    viewedAt: text("viewed_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("discovery_viewer_idx").on(table.viewerUserId, table.viewedAt),
  ],
);

export const rateLimits = sqliteTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(0),
    windowStartedAt: integer("window_started_at").notNull(),
  },
);

export const deletionRequests = sqliteTable("deletion_requests", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  status: text("status").notNull().default("PENDING"),
  executeAfter: text("execute_after").notNull(),
  requestedAt: text("requested_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  completedAt: text("completed_at"),
});
