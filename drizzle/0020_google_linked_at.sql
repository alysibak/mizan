ALTER TABLE `users` ADD `google_linked_at` text;--> statement-breakpoint
-- An account with no password has no way in but Google, so its link is dated
-- here. One with a password stays undated, and its next Google sign-in claims
-- it (linkedAccountStep in src/lib/google.ts).
UPDATE `users` SET `google_linked_at` = coalesce(`email_verified_at`, `created_at`) WHERE `google_sub` IS NOT NULL AND `password_hash` = '';
