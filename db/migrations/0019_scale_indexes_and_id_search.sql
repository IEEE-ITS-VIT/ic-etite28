-- Migration 0019: Scale, Concurrency and High-Frequency ID Search Indexes
-- Accelerates barcode scanning, attendee ID lookups (badge, Aadhaar/Passport, Roll/Emp ID),
-- multi-event status aggregation, and concurrent write safety.

-- 1. Conference Registrations identity search indexes
CREATE INDEX IF NOT EXISTS idx_conf_badge ON conference_registrations(badge_number);
CREATE INDEX IF NOT EXISTS idx_conf_id_proof ON conference_registrations(identity_proof_number);
CREATE INDEX IF NOT EXISTS idx_conf_inst_id ON conference_registrations(institution_id_number);
CREATE INDEX IF NOT EXISTS idx_conf_dept ON conference_registrations(department);

-- 2. Committee member badge, email, and user indexes
ALTER TABLE committee_members ADD COLUMN badge_number TEXT;
CREATE INDEX IF NOT EXISTS idx_committee_badge ON committee_members(badge_number);

-- 3. Users fast multi-event & barcode search indexes
CREATE INDEX IF NOT EXISTS idx_users_badge ON users(badge_number);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_name ON users(name);

-- 4. Multi-Event Cross Lookups (optimizes getUserRegisteredEvents across all portals)
CREATE INDEX IF NOT EXISTS idx_technext_user ON technext_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON registrations(user_id);
