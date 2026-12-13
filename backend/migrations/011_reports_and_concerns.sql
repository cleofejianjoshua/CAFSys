-- Student submissions are reports. Only records explicitly created by an
-- administrator are public concerns.
ALTER TABLE concerns
  ADD COLUMN IF NOT EXISTS record_type TEXT NOT NULL DEFAULT 'report'
    CHECK (record_type IN ('report', 'concern'));

CREATE INDEX IF NOT EXISTS concerns_record_type_idx ON concerns (record_type);

