CREATE TABLE IF NOT EXISTS report_keyword_matches (
  report_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  matched_record_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  similarity_percent SMALLINT NOT NULL CHECK (similarity_percent BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (report_id, matched_record_id),
  CHECK (report_id <> matched_record_id)
);

CREATE INDEX IF NOT EXISTS report_keyword_matches_target_idx
  ON report_keyword_matches (matched_record_id, similarity_percent DESC);
