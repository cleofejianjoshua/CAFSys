CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS teachers (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS teachers_department_idx ON teachers (department);
CREATE INDEX IF NOT EXISTS teachers_name_idx ON teachers (name);

CREATE TABLE IF NOT EXISTS evaluations (
  id BIGSERIAL PRIMARY KEY,
  teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ratings JSONB NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT evaluations_ratings_object CHECK (jsonb_typeof(ratings) = 'object'),
  CONSTRAINT evaluations_teacher_user_unique UNIQUE (teacher_id, user_id)
);

CREATE INDEX IF NOT EXISTS evaluations_teacher_idx ON evaluations (teacher_id);

CREATE TABLE IF NOT EXISTS admin_responses (
  id BIGSERIAL PRIMARY KEY,
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  admin_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  response_text TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Ongoing', 'Resolved', 'Overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_responses_concern_created_idx
  ON admin_responses (concern_id, created_at DESC);

-- These tables are also created by the concern/voting work when present.
-- Keeping them here makes the admin aggregates usable on a fresh migration.
CREATE TABLE IF NOT EXISTS concern_votes (
  id BIGSERIAL PRIMARY KEY,
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote SMALLINT NOT NULL CHECK (vote IN (-1, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT concern_votes_user_unique UNIQUE (concern_id, user_id)
);

CREATE TABLE IF NOT EXISTS concern_reports (
  id BIGSERIAL PRIMARY KEY,
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION notify_concern_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO notifications (user_id, message, type)
    SELECT user_id,
           'Your concern "' || NEW.title || '" is now ' || NEW.status || '.',
           'status_update'
    FROM concern_submissions
    WHERE concern_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS concerns_status_notification_trigger ON concerns;
CREATE TRIGGER concerns_status_notification_trigger
AFTER UPDATE OF status ON concerns
FOR EACH ROW
EXECUTE FUNCTION notify_concern_status_change();
