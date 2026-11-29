-- Migration 0017: ID Card Template and Barcode Badge System
-- Supports custom ID card template backgrounds, drag-and-drop layouts,
-- attendee photo storage, and barcode badge scanning across all 3 events.

CREATE TABLE IF NOT EXISTS id_card_templates (
  id           TEXT PRIMARY KEY,
  file_b64     TEXT,
  preview_b64  TEXT,
  mime         TEXT NOT NULL DEFAULT 'image/png',
  width        INTEGER NOT NULL DEFAULT 400,
  height       INTEGER NOT NULL DEFAULT 600,
  layout       TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

-- Add badge_number and photo fields to conference_registrations
ALTER TABLE conference_registrations ADD COLUMN badge_number TEXT;
ALTER TABLE conference_registrations ADD COLUMN photo_media_id TEXT;
ALTER TABLE conference_registrations ADD COLUMN photo_b64 TEXT;

-- Add badge_number and photo fields to users for universal multi-event lookups
ALTER TABLE users ADD COLUMN badge_number TEXT;
ALTER TABLE users ADD COLUMN photo_media_id TEXT;
ALTER TABLE users ADD COLUMN photo_b64 TEXT;

-- Fast index lookups for barcode scanning
CREATE INDEX IF NOT EXISTS idx_conf_badge ON conference_registrations(badge_number);
CREATE INDEX IF NOT EXISTS idx_users_badge ON users(badge_number);
