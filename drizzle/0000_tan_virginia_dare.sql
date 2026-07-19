CREATE TABLE `archive_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`section_id` text,
	`author_user_id` text NOT NULL,
	`prompt_question_id` text,
	`type` text DEFAULT 'STORY' NOT NULL,
	`title` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`event_date` text,
	`event_date_precision` text DEFAULT 'DAY',
	`location_text` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`original_language` text DEFAULT 'ko' NOT NULL,
	`visibility` text DEFAULT 'PRIVATE' NOT NULL,
	`discoverable` integer DEFAULT false NOT NULL,
	`sensitive_content` integer DEFAULT false NOT NULL,
	`content_origin` text DEFAULT 'SELF_AUTHORED' NOT NULL,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`published_at` text,
	`deleted_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `entries_profile_idx` ON `archive_entries` (`profile_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `entries_discovery_idx` ON `archive_entries` (`visibility`,`discoverable`,`status`);--> statement-breakpoint
CREATE TABLE `archive_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`visibility` text DEFAULT 'PRIVATE' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sections_profile_idx` ON `archive_sections` (`profile_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_user_id` text,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`metadata` text DEFAULT '{}' NOT NULL,
	`ip_hash` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_created_idx` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `deletion_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`execute_after` text NOT NULL,
	`requested_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`completed_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `deletion_requests_user_id_unique` ON `deletion_requests` (`user_id`);--> statement-breakpoint
CREATE TABLE `discovery_history` (
	`id` text PRIMARY KEY NOT NULL,
	`viewer_user_id` text,
	`anonymous_session_hash` text,
	`profile_id` text NOT NULL,
	`viewed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `discovery_viewer_idx` ON `discovery_history` (`viewer_user_id`,`viewed_at`);--> statement-breakpoint
CREATE TABLE `export_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`format_version` text DEFAULT '1.0' NOT NULL,
	`file_key` text,
	`requested_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`completed_at` text,
	`expires_at` text,
	`error_message` text
);
--> statement-breakpoint
CREATE INDEX `exports_user_idx` ON `export_requests` (`user_id`,`requested_at`);--> statement-breakpoint
CREATE TABLE `legacy_guardians` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`invited_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`accepted_at` text,
	`relationship_description` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `guardians_profile_idx` ON `legacy_guardians` (`profile_id`);--> statement-breakpoint
CREATE TABLE `legacy_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`enabled` integer DEFAULT false NOT NULL,
	`inactivity_contact_enabled` integer DEFAULT false NOT NULL,
	`posthumous_default_visibility` text DEFAULT 'PRIVATE' NOT NULL,
	`allow_family_contributions` integer DEFAULT false NOT NULL,
	`allow_guardian_export` integer DEFAULT false NOT NULL,
	`allow_guardian_edits` integer DEFAULT false NOT NULL,
	`user_instructions` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `legacy_settings_profile_id_unique` ON `legacy_settings` (`profile_id`);--> statement-breakpoint
CREATE TABLE `media_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_user_id` text NOT NULL,
	`archive_entry_id` text NOT NULL,
	`storage_key` text NOT NULL,
	`original_filename` text NOT NULL,
	`mime_type` text NOT NULL,
	`byte_size` integer NOT NULL,
	`width` integer,
	`height` integer,
	`alt_text` text NOT NULL,
	`checksum` text NOT NULL,
	`upload_status` text DEFAULT 'READY' NOT NULL,
	`deleted_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_storage_key_idx` ON `media_assets` (`storage_key`);--> statement-breakpoint
CREATE INDEX `media_entry_idx` ON `media_assets` (`archive_entry_id`);--> statement-breakpoint
CREATE TABLE `person_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`slug` text NOT NULL,
	`display_name` text NOT NULL,
	`short_introduction` text DEFAULT '' NOT NULL,
	`biography` text DEFAULT '' NOT NULL,
	`representative_image_id` text,
	`lifecycle_status` text DEFAULT 'LIVING' NOT NULL,
	`discoverable` integer DEFAULT false NOT NULL,
	`public_page_enabled` integer DEFAULT false NOT NULL,
	`search_indexable` integer DEFAULT false NOT NULL,
	`theme_preference` text DEFAULT 'clay' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_user_idx` ON `person_profiles` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_slug_idx` ON `person_profiles` (`slug`);--> statement-breakpoint
CREATE INDEX `profiles_discovery_idx` ON `person_profiles` (`discoverable`,`public_page_enabled`,`lifecycle_status`);--> statement-breakpoint
CREATE TABLE `prompt_questions` (
	`id` text PRIMARY KEY NOT NULL,
	`category` text NOT NULL,
	`question` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `prompts_active_idx` ON `prompt_questions` (`active`,`sort_order`);--> statement-breakpoint
CREATE TABLE `quiet_reactions` (
	`id` text PRIMARY KEY NOT NULL,
	`sender_user_id` text,
	`profile_id` text NOT NULL,
	`archive_entry_id` text,
	`reaction_type` text NOT NULL,
	`private_message` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reactions_profile_idx` ON `quiet_reactions` (`profile_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`window_started_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`reporter_user_id` text,
	`profile_id` text,
	`archive_entry_id` text,
	`category` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`reviewed_by` text,
	`reviewed_at` text,
	`resolution` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reports_status_idx` ON `reports` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `share_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_id` text NOT NULL,
	`owner_user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`revoked_at` text,
	`expires_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `share_token_hash_idx` ON `share_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `share_entry_idx` ON `share_tokens` (`entry_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`role` text DEFAULT 'USER' NOT NULL,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`locale` text DEFAULT 'ko' NOT NULL,
	`email_verified_at` text,
	`deleted_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_idx` ON `users` (`email`);