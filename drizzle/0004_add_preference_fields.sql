-- Add missing preference fields to user_profiles
-- For MySQL 8.0+ - handles existing columns gracefully

-- 学校匹配偏好
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferSchool');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferSchool enum("same_school","other_school","any") DEFAULT "any"', 
  'SELECT "preferSchool already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

-- 身高匹配范围
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferHeightMin');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferHeightMin int DEFAULT 150', 
  'SELECT "preferHeightMin already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferHeightMax');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferHeightMax int DEFAULT 210', 
  'SELECT "preferHeightMax already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

-- 体重匹配范围
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferWeightMin');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferWeightMin int DEFAULT 0', 
  'SELECT "preferWeightMin already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferWeightMax');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferWeightMax int DEFAULT 200', 
  'SELECT "preferWeightMax already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

-- 年龄匹配范围
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferAgeMin');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferAgeMin int DEFAULT 18', 
  'SELECT "preferAgeMin already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferAgeMax');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferAgeMax int DEFAULT 99', 
  'SELECT "preferAgeMax already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

-- 家乡相关
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'hometown');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN hometown varchar(32) DEFAULT NULL', 
  'SELECT "hometown already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'preferHometown');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN preferHometown enum("yes","no_preference") DEFAULT NULL', 
  'SELECT "preferHometown already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

-- 个人基本信息
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'height');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN height int DEFAULT NULL', 
  'SELECT "height already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'weight');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN weight int DEFAULT NULL', 
  'SELECT "weight already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'age');
SET @sql := IF(@exist = 0, 
  'ALTER TABLE user_profiles ADD COLUMN age int DEFAULT NULL', 
  'SELECT "age already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;

-- 清理
DEALLOCATE PREPARE stmt;
