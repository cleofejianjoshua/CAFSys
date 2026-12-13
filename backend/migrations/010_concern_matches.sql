CREATE TABLE IF NOT EXISTS concern_matches (
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  matched_concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (concern_id, matched_concern_id),
  CHECK (concern_id <> matched_concern_id)
);

CREATE INDEX IF NOT EXISTS concern_matches_matched_idx ON concern_matches (matched_concern_id);
