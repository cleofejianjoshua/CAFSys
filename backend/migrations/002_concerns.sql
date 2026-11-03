CREATE TABLE IF NOT EXISTS concerns (
  id BIGSERIAL PRIMARY KEY,
  category VARCHAR(50) NOT NULL,
  title VARCHAR(150) NOT NULL,
  description VARCHAR(5000) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Ongoing', 'Resolved', 'Overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Submitter identity is held separately from the concern's public content.
-- This table must never be joined into public concern queries or responses.
CREATE TABLE IF NOT EXISTS concern_submissions (
  concern_id BIGINT PRIMARY KEY REFERENCES concerns(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS concern_attachments (
  id BIGSERIAL PRIMARY KEY,
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS concerns_created_at_idx ON concerns (created_at DESC);
CREATE INDEX IF NOT EXISTS concerns_status_idx ON concerns (status);
CREATE INDEX IF NOT EXISTS concerns_category_idx ON concerns (category);
CREATE INDEX IF NOT EXISTS concern_attachments_concern_id_idx ON concern_attachments (concern_id);
