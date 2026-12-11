-- Add 'any' option to preferDegree enum
ALTER TABLE `user_profiles` MODIFY COLUMN `preferDegree` enum('graduate','undergraduate','any') DEFAULT NULL;
