CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concern_id BIGINT REFERENCES concerns(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system'
    CHECK (type IN ('status_update', 'admin_response', 'system')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'notifications'::regclass AND contype = 'f'
      AND confrelid = 'concerns'::regclass
  ) THEN
    DELETE FROM notifications n
    WHERE n.concern_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM concerns c WHERE c.id = n.concern_id);

    ALTER TABLE notifications
      ADD CONSTRAINT notifications_concern_id_fkey
      FOREIGN KEY (concern_id) REFERENCES concerns(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON notifications (user_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON notifications (user_id) WHERE is_read = FALSE;
