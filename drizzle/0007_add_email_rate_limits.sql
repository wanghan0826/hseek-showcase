-- Add email_rate_limits table for rate limiting email sends
CREATE TABLE IF NOT EXISTS `email_rate_limits` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `userId` int,
  `ipAddress` varchar(45),
  `emailType` varchar(50) NOT NULL,
  `count` int DEFAULT 0,
  `windowStart` timestamp NOT NULL,
  `createdAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_type_time` (`userId`, `emailType`, `windowStart`),
  INDEX `idx_ip_type_time` (`ipAddress`, `emailType`, `windowStart`)
);
