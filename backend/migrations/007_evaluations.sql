CREATE TABLE IF NOT EXISTS teachers (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT teachers_name_department_unique UNIQUE (name, department)
);
CREATE INDEX IF NOT EXISTS teachers_department_idx ON teachers (department);

CREATE TABLE IF NOT EXISTS evaluation_criteria (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO evaluation_criteria (code, label, sort_order) VALUES
  ('subject_mastery', 'Mastery of the subject matter', 1),
  ('clarity', 'Clarity of instruction', 2),
  ('punctuality', 'Punctuality and class management', 3),
  ('fairness', 'Fairness in grading', 4),
  ('approachability', 'Approachability and support', 5)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS evaluations (
  id BIGSERIAL PRIMARY KEY,
  teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  cycle TEXT NOT NULL,
  comment VARCHAR(1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS evaluations_teacher_cycle_idx ON evaluations (teacher_id, cycle);

CREATE TABLE IF NOT EXISTS evaluation_ratings (
  evaluation_id BIGINT NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
  criterion_id BIGINT NOT NULL REFERENCES evaluation_criteria(id) ON DELETE RESTRICT,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  PRIMARY KEY (evaluation_id, criterion_id)
);

CREATE TABLE IF NOT EXISTS evaluation_submissions (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  cycle TEXT NOT NULL,
  PRIMARY KEY (user_id, teacher_id, cycle)
);
CREATE INDEX IF NOT EXISTS evaluation_submissions_teacher_idx ON evaluation_submissions (teacher_id);
