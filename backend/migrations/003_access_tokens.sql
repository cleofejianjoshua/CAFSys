CREATE TABLE IF NOT EXISTS access_tokens (
  jti UUID PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS access_tokens_user_id_idx ON access_tokens(user_id);
