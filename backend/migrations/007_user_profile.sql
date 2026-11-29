ALTER TABLE users ADD COLUMN IF NOT EXISTS student_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS program TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS year_level INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS users_student_id_unique ON users (student_id) WHERE student_id IS NOT NULL;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_year_level_check;
ALTER TABLE users ADD CONSTRAINT users_year_level_check CHECK (year_level IS NULL OR year_level BETWEEN 1 AND 8);
