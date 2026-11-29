import "server-only";
import { first, run } from "@/lib/db";
import {
  type DelegateBadgeData,
  type IdCardTemplateRow,
} from "./types";
import { generateBadgeNumber } from "@/lib/barcode";

let idCardColumnsEnsured = false;

export async function ensureIdCardColumns() {
  if (idCardColumnsEnsured) return;
  try {
    await run(`CREATE TABLE IF NOT EXISTS id_card_templates (
      id           TEXT PRIMARY KEY,
      file_b64     TEXT,
      preview_b64  TEXT,
      mime         TEXT NOT NULL DEFAULT 'image/png',
      width        INTEGER NOT NULL DEFAULT 400,
      height       INTEGER NOT NULL DEFAULT 600,
      layout       TEXT NOT NULL,
      updated_at   TEXT NOT NULL
    )`).catch(() => {});

    await run("ALTER TABLE conference_registrations ADD COLUMN badge_number TEXT").catch(() => {});
    await run("ALTER TABLE conference_registrations ADD COLUMN photo_media_id TEXT").catch(() => {});
    await run("ALTER TABLE conference_registrations ADD COLUMN photo_b64 TEXT").catch(() => {});

    await run("ALTER TABLE users ADD COLUMN badge_number TEXT").catch(() => {});
    await run("ALTER TABLE users ADD COLUMN photo_media_id TEXT").catch(() => {});
    await run("ALTER TABLE users ADD COLUMN photo_b64 TEXT").catch(() => {});

    await run("CREATE INDEX IF NOT EXISTS idx_conf_badge ON conference_registrations(badge_number)").catch(() => {});
    await run("CREATE INDEX IF NOT EXISTS idx_users_badge ON users(badge_number)").catch(() => {});

    idCardColumnsEnsured = true;
  } catch {
    // Ignore if already existing
  }
}

/**
 * Retrieves the active ID Card Template layout & background
 */
export async function getIdCardTemplateRow(): Promise<IdCardTemplateRow | null> {
  await ensureIdCardColumns();
  const row = await first<IdCardTemplateRow>(
    "SELECT * FROM id_card_templates WHERE id = 'default'"
  );
  return row || null;
}

/**
 * Checks registrations across all 3 portals for a user:
 * 1. ic-ETITE'28 (conference_registrations)
 * 2. BOLT 3.0 (registrations / events)
 * 3. TechNext '28 (technext_bookings)
 */
export async function getUserRegisteredEvents(userId: string): Promise<
  { id: "icetite" | "bolt" | "technext"; name: string; tag: string }[]
> {
  const events: { id: "icetite" | "bolt" | "technext"; name: string; tag: string }[] = [];

  try {
    const [conf, bolt, tech] = await Promise.all([
      first<{ id: string; status: string }>(
        "SELECT id, status FROM conference_registrations WHERE user_id = ? AND status != 'cancelled'",
        [userId]
      ).catch(() => null),
      first<{ event_id: string }>(
        "SELECT event_id FROM registrations WHERE user_id = ?",
        [userId]
      ).catch(() => null),
      first<{ id: string; status: string }>(
        "SELECT id, status FROM technext_bookings WHERE user_id = ? AND status != 'cancelled'",
        [userId]
      ).catch(() => null),
    ]);

    if (conf) {
      events.push({ id: "icetite", name: "ic-ETITE'28", tag: "Conference" });
    }
    if (bolt) {
      events.push({ id: "bolt", name: "BOLT 3.0", tag: "Hackathon" });
    }
    if (tech) {
      events.push({ id: "technext", name: "TechNext '28", tag: "Expo" });
    }
  } catch (err) {
    console.error("Error checking registered events for user:", userId, err);
  }

  // Fallback: If nothing was found via event tables but they are in conference registrations
  if (events.length === 0) {
    events.push({ id: "icetite", name: "ic-ETITE'28", tag: "Conference" });
  }

  return events;
}

/**
 * Looks up delegate badge information by barcode, badge_number, registration ID, user ID, or email
 */
export async function getDelegateBadgeData(lookupQuery: string): Promise<DelegateBadgeData | null> {
  await ensureIdCardColumns();
  const q = lookupQuery.trim();
  if (!q) return null;

  // Try matching by barcode / badge_number first
  const reg = await first<{
    id: string;
    user_id: string;
    category_label: string;
    affiliation: string;
    department?: string | null;
    designation?: string | null;
    country: string;
    badge_number?: string | null;
    photo_media_id?: string | null;
    photo_b64?: string | null;
    name: string;
    email: string;
    phone?: string | null;
  }>(
    `SELECT c.id, c.user_id, c.category_label, c.affiliation, c.department, c.designation, c.country,
            c.badge_number, c.photo_media_id, c.photo_b64,
            u.name, u.email, u.phone
       FROM conference_registrations c
       JOIN users u ON u.id = c.user_id
      WHERE c.badge_number = ? OR c.id = ? OR c.user_id = ? OR u.email = ?
      LIMIT 1`,
    [q, q, q, q]
  );

  // If not found in conference_registrations, check committee_members
  if (!reg) {
    const com = await first<{
      id: string;
      name: string;
      email: string;
      committee_name: string;
      position_held: string;
      affiliation?: string | null;
      department?: string | null;
      badge_number?: string | null;
      photo_b64?: string | null;
      photo_url?: string | null;
      user_id?: string | null;
    }>(
      `SELECT id, name, email, committee_name, position_held, affiliation, department, badge_number, photo_b64, photo_url, user_id
         FROM committee_members
        WHERE badge_number = ? OR id = ? OR lower(email) = lower(?) OR user_id = ?
        LIMIT 1`,
      [q, q, q, q]
    ).catch(() => null);

    if (com) {
      let bNum = com.badge_number;
      if (!bNum) {
        bNum = generateBadgeNumber("ICE28-OC");
        await run("UPDATE committee_members SET badge_number = ? WHERE id = ?", [bNum, com.id]).catch(() => {});
        if (com.user_id) {
          await run("UPDATE users SET badge_number = ? WHERE id = ?", [bNum, com.user_id]).catch(() => {});
        }
      }

      const events = com.user_id ? await getUserRegisteredEvents(com.user_id) : [];
      const formattedEvents = [
        { id: "icetite" as const, name: "ic-ETITE'28", tag: "Organizing Committee" },
        ...events.filter((e) => e.id !== "icetite"),
      ];

      return {
        id: com.id,
        userId: com.user_id || com.id,
        name: com.name,
        email: com.email,
        phone: null,
        category: `${com.position_held} · ${com.committee_name}`,
        affiliation: com.affiliation || "Vellore Institute of Technology",
        department: com.department,
        designation: com.position_held,
        country: "India",
        badgeNumber: bNum,
        photoUrl: com.photo_url || null,
        photoB64: com.photo_b64 || null,
        registeredEvents: formattedEvents,
      };
    }

    // Otherwise check users directly
    const user = await first<{
      id: string;
      name: string;
      email: string;
      phone?: string | null;
      institution?: string | null;
      department?: string | null;
      city?: string | null;
      badge_number?: string | null;
      photo_media_id?: string | null;
      photo_b64?: string | null;
    }>(
      `SELECT id, name, email, phone, institution, department, city, badge_number, photo_media_id, photo_b64
         FROM users
        WHERE badge_number = ? OR id = ? OR email = ?
        LIMIT 1`,
      [q, q, q]
    );

    if (user) {
      const events = await getUserRegisteredEvents(user.id);
      const badgeNumber = user.badge_number || generateBadgeNumber("DEL28");
      if (!user.badge_number) {
        await run("UPDATE users SET badge_number = ? WHERE id = ?", [badgeNumber, user.id]).catch(() => {});
      }

      return {
        id: user.id,
        userId: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        category: "Event Delegate",
        affiliation: user.institution || "Vellore Institute of Technology",
        department: user.department,
        designation: null,
        country: "India",
        badgeNumber,
        photoUrl: user.photo_media_id ? `/api/media/${user.photo_media_id}` : null,
        photoB64: user.photo_b64,
        registeredEvents: events,
      };
    }
    return null;
  }

  // Ensure badge_number is populated
  let badgeNumber = reg.badge_number;
  if (!badgeNumber) {
    badgeNumber = generateBadgeNumber("ICE28");
    await run("UPDATE conference_registrations SET badge_number = ? WHERE id = ?", [badgeNumber, reg.id]).catch(() => {});
    await run("UPDATE users SET badge_number = ? WHERE id = ?", [badgeNumber, reg.user_id]).catch(() => {});
  }

  const registeredEvents = await getUserRegisteredEvents(reg.user_id);

  return {
    id: reg.id,
    userId: reg.user_id,
    name: reg.name,
    email: reg.email,
    phone: reg.phone,
    category: reg.category_label || "Conference Delegate",
    affiliation: reg.affiliation || "Vellore Institute of Technology",
    department: reg.department,
    designation: reg.designation,
    country: reg.country || "India",
    badgeNumber,
    photoUrl: reg.photo_media_id ? `/api/media/${reg.photo_media_id}` : null,
    photoB64: reg.photo_b64,
    registeredEvents,
  };
}
