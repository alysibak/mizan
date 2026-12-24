CREATE TABLE `figure_days` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`day` text NOT NULL,
	`currency` text NOT NULL,
	`own` real NOT NULL,
	`counted` real NOT NULL,
	`nisab` real NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `figure_days_user_day_idx` ON `figure_days` (`user_id`,`day`);