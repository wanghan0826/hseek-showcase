-- Migration: Add location support for Shenzhen and Harbin dual-city
-- Date: 2026-04-07

-- 1. 给 users 表添加 location 字段
ALTER TABLE users 
ADD COLUMN location ENUM('shenzhen', 'harbin') NOT NULL DEFAULT 'shenzhen';

-- 2. 给 match_cycles 表添加 location 字段
ALTER TABLE match_cycles 
ADD COLUMN location ENUM('shenzhen', 'harbin') NOT NULL DEFAULT 'shenzhen';

-- 3. 修改 users.openId 长度从 64 到 128（支持城市前缀）
ALTER TABLE users 
MODIFY openId VARCHAR(128) NOT NULL;

-- 4. 移除 match_cycles.weekLabel 的唯一约束（如果存在）
-- 注意：需要先检查约束是否存在，这里假设存在
ALTER TABLE match_cycles 
DROP INDEX weekLabel;

-- 5. 添加联合唯一约束：同一周同一城市只能有一个周期
ALTER TABLE match_cycles 
ADD CONSTRAINT week_location_unique UNIQUE (weekLabel, location);

-- 6. 更新现有数据（设置默认城市为深圳）
UPDATE users SET location = 'shenzhen' WHERE location IS NULL;
UPDATE match_cycles SET location = 'shenzhen' WHERE location IS NULL;
