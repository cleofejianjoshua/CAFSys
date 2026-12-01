-- Public identifiers are intentionally separate from internal numeric keys so
-- existing foreign keys, access tokens, and ordering remain backward-compatible.
ALTER TABLE users ADD COLUMN IF NOT EXISTS public_id TEXT;
ALTER TABLE concerns ADD COLUMN IF NOT EXISTS public_id TEXT;
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS public_id TEXT;
ALTER TABLE evaluations ADD COLUMN IF NOT EXISTS public_id TEXT;

CREATE SEQUENCE IF NOT EXISTS user_public_id_seq;
CREATE SEQUENCE IF NOT EXISTS report_public_id_seq;
CREATE SEQUENCE IF NOT EXISTS concern_public_id_seq;
CREATE SEQUENCE IF NOT EXISTS teacher_public_id_seq;
CREATE SEQUENCE IF NOT EXISTS evaluation_public_id_seq;

WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS number
  FROM users
)
UPDATE users u
  SET public_id = 'U-' || LPAD(numbered.number::text, 5, '0')
FROM numbered
WHERE u.id = numbered.id;

WITH numbered AS (
  SELECT id, record_type,
         ROW_NUMBER() OVER (PARTITION BY record_type ORDER BY id) AS number
  FROM concerns
)
UPDATE concerns c
SET public_id = CASE numbered.record_type
  WHEN 'report' THEN 'R-' || LPAD(numbered.number::text, 5, '0')
  WHEN 'concern' THEN 'C-' || LPAD(numbered.number::text, 5, '0')
END
FROM numbered
WHERE c.id = numbered.id;

WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS number
  FROM teachers
)
UPDATE teachers t
SET public_id = 'T-' || LPAD(numbered.number::text, 5, '0')
FROM numbered
WHERE t.id = numbered.id;

WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS number
  FROM evaluations
)
UPDATE evaluations e
SET public_id = 'E-' || LPAD(numbered.number::text, 5, '0')
FROM numbered
WHERE e.id = numbered.id;

SELECT setval('user_public_id_seq', COALESCE((SELECT MAX(NULLIF(SUBSTRING(public_id FROM 3), '')::bigint) FROM users), 1), EXISTS (SELECT 1 FROM users));
SELECT setval('report_public_id_seq', COALESCE((SELECT MAX(NULLIF(SUBSTRING(public_id FROM 3), '')::bigint) FROM concerns WHERE record_type = 'report'), 1), EXISTS (SELECT 1 FROM concerns WHERE record_type = 'report'));
SELECT setval('concern_public_id_seq', COALESCE((SELECT MAX(NULLIF(SUBSTRING(public_id FROM 3), '')::bigint) FROM concerns WHERE record_type = 'concern'), 1), EXISTS (SELECT 1 FROM concerns WHERE record_type = 'concern'));
SELECT setval('teacher_public_id_seq', COALESCE((SELECT MAX(NULLIF(SUBSTRING(public_id FROM 3), '')::bigint) FROM teachers), 1), EXISTS (SELECT 1 FROM teachers));
SELECT setval('evaluation_public_id_seq', COALESCE((SELECT MAX(NULLIF(SUBSTRING(public_id FROM 3), '')::bigint) FROM evaluations), 1), EXISTS (SELECT 1 FROM evaluations));

CREATE OR REPLACE FUNCTION assign_public_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.public_id IS NULL THEN
    IF TG_TABLE_NAME = 'users' THEN
      NEW.public_id := 'U-' || LPAD(nextval('user_public_id_seq')::text, 5, '0');
    ELSIF TG_TABLE_NAME = 'teachers' THEN
      NEW.public_id := 'T-' || LPAD(nextval('teacher_public_id_seq')::text, 5, '0');
    ELSIF TG_TABLE_NAME = 'evaluations' THEN
      NEW.public_id := 'E-' || LPAD(nextval('evaluation_public_id_seq')::text, 5, '0');
    ELSIF NEW.record_type = 'report' THEN
      NEW.public_id := 'R-' || LPAD(nextval('report_public_id_seq')::text, 5, '0');
    ELSE
      NEW.public_id := 'C-' || LPAD(nextval('concern_public_id_seq')::text, 5, '0');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_assign_public_id ON users;
CREATE TRIGGER users_assign_public_id
BEFORE INSERT ON users
FOR EACH ROW EXECUTE FUNCTION assign_public_id();

DROP TRIGGER IF EXISTS concerns_assign_public_id ON concerns;
CREATE TRIGGER concerns_assign_public_id
BEFORE INSERT ON concerns
FOR EACH ROW EXECUTE FUNCTION assign_public_id();

DROP TRIGGER IF EXISTS teachers_assign_public_id ON teachers;
CREATE TRIGGER teachers_assign_public_id
BEFORE INSERT ON teachers
FOR EACH ROW EXECUTE FUNCTION assign_public_id();

DROP TRIGGER IF EXISTS evaluations_assign_public_id ON evaluations;
CREATE TRIGGER evaluations_assign_public_id
BEFORE INSERT ON evaluations
FOR EACH ROW EXECUTE FUNCTION assign_public_id();

CREATE UNIQUE INDEX IF NOT EXISTS users_public_id_unique ON users (public_id);
CREATE UNIQUE INDEX IF NOT EXISTS concerns_public_id_unique ON concerns (public_id);
CREATE UNIQUE INDEX IF NOT EXISTS teachers_public_id_unique ON teachers (public_id);
CREATE UNIQUE INDEX IF NOT EXISTS evaluations_public_id_unique ON evaluations (public_id);

ALTER TABLE users ALTER COLUMN public_id SET NOT NULL;
ALTER TABLE concerns ALTER COLUMN public_id SET NOT NULL;
ALTER TABLE teachers ALTER COLUMN public_id SET NOT NULL;
ALTER TABLE evaluations ALTER COLUMN public_id SET NOT NULL;
