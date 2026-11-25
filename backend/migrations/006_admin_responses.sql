CREATE TABLE IF NOT EXISTS admin_responses (
  id BIGSERIAL PRIMARY KEY,
  concern_id BIGINT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  admin_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  response_text VARCHAR(5000) NOT NULL CHECK (char_length(btrim(response_text)) > 0),
  previous_status TEXT NOT NULL
    CHECK (previous_status IN ('Pending', 'Ongoing', 'Resolved', 'Overdue')),
  new_status TEXT NOT NULL
    CHECK (new_status IN ('Pending', 'Ongoing', 'Resolved', 'Overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_responses_concern_created_idx
  ON admin_responses (concern_id, created_at DESC, id DESC);
