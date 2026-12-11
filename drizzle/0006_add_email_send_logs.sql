-- Add email_send_logs table to track email sends and prevent duplicate emails
CREATE TABLE IF NOT EXISTS `email_send_logs` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `senderUserId` int NOT NULL,
  `targetUserId` int,
  `targetIdentifier` varchar(320),
  `type` enum('shoot_your_shot','play_cupid_a','play_cupid_b') NOT NULL,
  `cycleId` int NOT NULL,
  `createdAt` timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
  INDEX `email_send_logs_sender_cycle_idx` (`senderUserId`, `cycleId`),
  INDEX `email_send_logs_target_idx` (`targetUserId`, `targetIdentifier`)
);
