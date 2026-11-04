-- DEV-10: notifications table
-- Run AFTER the users table exists (DEV-02). concerns table comes from DEV-06,
-- so the concern_id foreign key is added separately at the bottom.

CREATE TABLE IF NOT EXISTS notifications (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concern_id  INTEGER,                       -- lets the UI link to the concern detail page
  message     TEXT         NOT NULL,
  type        VARCHAR(30)  NOT NULL DEFAULT 'system'
              CHECK (type IN ('status_update', 'admin_response', 'system')),
  is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Fast inbox queries: "my notifications, newest first" and "my unread"
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications (user_id) WHERE is_read = FALSE;

-- Run this once the concerns table (DEV-06) exists:
-- ALTER TABLE notifications
--   ADD CONSTRAINT fk_notifications_concern
--   FOREIGN KEY (concern_id) REFERENCES concerns(id) ON DELETE CASCADE;
