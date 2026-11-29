-- 0018_committee_members.sql
-- Conference committee directory with position held, institutional affiliation, photo, and user linkage.

CREATE TABLE IF NOT EXISTS committee_members (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL,
  committee_name TEXT NOT NULL,
  position_held  TEXT NOT NULL,
  affiliation    TEXT,
  department     TEXT,
  photo_b64      TEXT,
  photo_url      TEXT,
  display_order  INTEGER DEFAULT 0,
  user_id        TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_committee_email ON committee_members(email);
CREATE INDEX IF NOT EXISTS idx_committee_user_id ON committee_members(user_id);
CREATE INDEX IF NOT EXISTS idx_committee_name ON committee_members(committee_name);
