-- Add 'ready' status to match_cycles enum
ALTER TABLE match_cycles MODIFY COLUMN status ENUM('open', 'processing', 'ready', 'completed') NOT NULL DEFAULT 'open';
