CREATE TABLE IF NOT EXISTS admin_response_attachments (
  id BIGSERIAL PRIMARY KEY,
  response_id BIGINT NOT NULL REFERENCES admin_responses(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_response_attachments_response_id_idx
  ON admin_response_attachments (response_id, id);
