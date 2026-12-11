CREATE TABLE `campus_cards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`imageUrl` text NOT NULL,
	`imageKey` text NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reviewNote` text,
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`submittedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `campus_cards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `magic_links` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`token` varchar(128) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`used` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `magic_links_id` PRIMARY KEY(`id`),
	CONSTRAINT `magic_links_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `match_cycles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`weekLabel` varchar(16) NOT NULL,
	`optInStartAt` timestamp NOT NULL,
	`optInEndAt` timestamp NOT NULL,
	`dropAt` timestamp NOT NULL,
	`status` enum('open','processing','completed') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `match_cycles_id` PRIMARY KEY(`id`),
	CONSTRAINT `match_cycles_weekLabel_unique` UNIQUE(`weekLabel`)
);
--> statement-breakpoint
CREATE TABLE `match_opt_ins` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cycleId` int NOT NULL,
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `match_opt_ins_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `match_results` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cycleId` int NOT NULL,
	`userAId` int NOT NULL,
	`userBId` int NOT NULL,
	`matchType` enum('algorithm','shoot_your_shot') NOT NULL DEFAULT 'algorithm',
	`matchReason` text,
	`sharedInterests` json DEFAULT ('[]'),
	`compatibilityScore` int,
	`userARevealed` boolean NOT NULL DEFAULT false,
	`userBRevealed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `match_results_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `play_cupids` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cupidUserId` int NOT NULL,
	`userAId` int NOT NULL,
	`userBId` int NOT NULL,
	`message` text,
	`status` enum('pending','accepted','declined') NOT NULL DEFAULT 'pending',
	`cycleId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `play_cupids_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `questionnaires` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`answers` json DEFAULT ('[]'),
	`personalitySummary` text,
	`personalityVector` json,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `questionnaires_id` PRIMARY KEY(`id`),
	CONSTRAINT `questionnaires_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reporterUserId` int NOT NULL,
	`reportedUserId` int NOT NULL,
	`reason` enum('harassment','fake_profile','inappropriate_content','spam','other') NOT NULL,
	`description` text,
	`status` enum('pending','reviewed','resolved') NOT NULL DEFAULT 'pending',
	`adminNote` text,
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shoot_your_shots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fromUserId` int NOT NULL,
	`toUserId` int NOT NULL,
	`status` enum('pending','matched','expired') NOT NULL DEFAULT 'pending',
	`cycleId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `shoot_your_shots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`displayName` varchar(64),
	`avatarUrl` text,
	`avatarKey` text,
	`gender` enum('male','female','non_binary','prefer_not_to_say'),
	`sexualOrientation` enum('straight','gay','lesbian','bisexual','pansexual','asexual','prefer_not_to_say'),
	`grade` enum('freshman','sophomore','junior','senior','graduate','phd'),
	`major` varchar(128),
	`mbti` enum('INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP'),
	`valueTags` json DEFAULT ('[]'),
	`interestTags` json DEFAULT ('[]'),
	`bio` text,
	`preferGender` enum('male','female','non_binary','any') DEFAULT 'any',
	`isProfileComplete` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_profiles_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `accountStatus` enum('pending_email','pending_card','pending_profile','active','banned') DEFAULT 'pending_email' NOT NULL;