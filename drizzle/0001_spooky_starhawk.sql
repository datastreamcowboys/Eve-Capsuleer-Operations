CREATE TABLE `inventories` (
	`owner` text NOT NULL,
	`pilot` integer NOT NULL,
	`data` text NOT NULL,
	`updated` integer NOT NULL,
	`error` text,
	PRIMARY KEY(`owner`, `pilot`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`data` text NOT NULL,
	`updated` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
