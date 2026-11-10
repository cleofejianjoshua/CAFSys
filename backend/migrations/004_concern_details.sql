CREATE TABLE IF NOT EXISTS concern_updates (
  id BIGSERIAL PRIMARY KEY,
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  admin_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status TEXT CHECK (status IS NULL OR status IN ('Pending', 'Ongoing', 'Resolved', 'Overdue')),
  response_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT concern_updates_has_content CHECK (status IS NOT NULL OR response_text IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS concern_updates_concern_id_idx
  ON concern_updates (concern_id, created_at, id);

CREATE TABLE IF NOT EXISTS matched_concerns (
  id BIGSERIAL PRIMARY KEY,
  primary_concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  matched_concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  similarity_score NUMERIC(5, 4) NOT NULL CHECK (similarity_score >= 0 AND similarity_score <= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT matched_concerns_not_self CHECK (primary_concern_id <> matched_concern_id),
  CONSTRAINT matched_concerns_pair_unique UNIQUE (primary_concern_id, matched_concern_id)
);

CREATE INDEX IF NOT EXISTS matched_concerns_matched_id_idx
  ON matched_concerns (matched_concern_id);
