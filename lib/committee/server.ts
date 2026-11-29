import "server-only";
import { all, run } from "@/lib/db";
import { generateBadgeNumber } from "@/lib/barcode";
import type { CommitteeMemberRow } from "./types";

let committeeColumnsEnsured = false;

export async function ensureCommitteeColumns() {
  if (committeeColumnsEnsured) return;
  try {
    await run(`CREATE TABLE IF NOT EXISTS committee_members (
      id             TEXT PRIMARY KEY,
      name           TEXT NOT NULL,
      email          TEXT NOT NULL,
      committee_name TEXT NOT NULL,
      position_held  TEXT NOT NULL,
      affiliation    TEXT,
      department     TEXT,
      badge_number   TEXT,
      photo_b64      TEXT,
      photo_url      TEXT,
      display_order  INTEGER DEFAULT 0,
      user_id        TEXT,
      created_at     TEXT NOT NULL,
      updated_at     TEXT NOT NULL
    )`).catch(() => {});

    await run("ALTER TABLE committee_members ADD COLUMN badge_number TEXT").catch(() => {});
    await run("CREATE INDEX IF NOT EXISTS idx_committee_email ON committee_members(email)").catch(() => {});
    await run("CREATE INDEX IF NOT EXISTS idx_committee_user_id ON committee_members(user_id)").catch(() => {});
    await run("CREATE INDEX IF NOT EXISTS idx_committee_name ON committee_members(committee_name)").catch(() => {});
    await run("CREATE INDEX IF NOT EXISTS idx_committee_badge ON committee_members(badge_number)").catch(() => {});

    // Ensure any existing committee members without a badge number receive their unique ID
    const unbadged = await all<{ id: string }>(
      "SELECT id FROM committee_members WHERE badge_number IS NULL OR badge_number = ''"
    ).catch(() => []);

    for (const row of unbadged) {
      const bNum = generateBadgeNumber("ICE28-OC");
      await run("UPDATE committee_members SET badge_number = ? WHERE id = ?", [bNum, row.id]).catch(() => {});
    }

    committeeColumnsEnsured = true;
  } catch {
    // Columns or table already exist
  }
}

/**
 * Retrieves all committee roles held by an attendee based on their verified account email
 */
export async function getCommitteeMembersForUser(email: string): Promise<CommitteeMemberRow[]> {
  await ensureCommitteeColumns();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return [];

  const rows = await all<CommitteeMemberRow>(
    `SELECT * FROM committee_members
      WHERE lower(email) = ?
      ORDER BY display_order ASC, created_at ASC`,
    [cleanEmail]
  );
  return rows;
}

/**
 * Retrieves all committee members registered across the conference
 */
export async function getAllCommitteeMembers(): Promise<CommitteeMemberRow[]> {
  await ensureCommitteeColumns();
  const rows = await all<CommitteeMemberRow>(
    `SELECT * FROM committee_members
      ORDER BY committee_name ASC, display_order ASC, name ASC`
  );
  return rows;
}

/**
 * Links a registered user's ID to their committee roles
 */
export async function autoLinkCommitteeUser(userId: string, email: string): Promise<void> {
  await ensureCommitteeColumns();
  const cleanEmail = email.trim().toLowerCase();
  if (!userId || !cleanEmail) return;

  await run(
    "UPDATE committee_members SET user_id = ? WHERE lower(email) = ? AND (user_id IS NULL OR user_id = '')",
    [userId, cleanEmail]
  ).catch(() => {});
}
