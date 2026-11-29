"use server";

import { requireAdmin, requireUser } from "@/lib/auth/session";
import { first, now, run } from "@/lib/db";
import { guarded, isEmail, num, str } from "@/lib/portal/actions";
import { PortalError } from "@/lib/portal/events";
import { newId } from "@/lib/portal/ids";
import { ensureCommitteeColumns } from "@/lib/committee/server";
import type { CommitteeImportRow } from "@/lib/committee/types";
import { revalidatePath } from "next/cache";

/**
 * Admin action to bulk import committee members parsed from Excel (.xlsx) or CSV
 */
export async function importCommitteeMembersAction(fd: FormData) {
  const back = "/admin/committees";
  await requireAdmin(back);

  return guarded(back, async () => {
    await ensureCommitteeColumns();
    const rowsJson = str(fd, "rows_json", 2_000_000);
    if (!rowsJson) throw new PortalError("No spreadsheet data provided.");

    let rows: CommitteeImportRow[];
    try {
      rows = JSON.parse(rowsJson);
    } catch {
      throw new PortalError("Invalid spreadsheet data structure.");
    }

    if (!Array.isArray(rows) || rows.length === 0) {
      throw new PortalError("Spreadsheet does not contain any valid rows.");
    }

    let count = 0;
    const ts = now();

    for (const r of rows) {
      const name = (r.name || "").trim().slice(0, 150);
      const email = (r.email || "").trim().toLowerCase().slice(0, 150);
      const committeeName = (r.committee_name || "Organizing Committee").trim().slice(0, 150);
      const positionHeld = (r.position_held || "Committee Member").trim().slice(0, 150);
      const affiliation = (r.affiliation || "").trim().slice(0, 200) || "Vellore Institute of Technology";
      const department = (r.department || "").trim().slice(0, 150) || null;
      const photoB64 = (r.photo_b64 || "").trim().slice(0, 2_000_000) || null;

      if (!name || !email || !isEmail(email)) continue;

      // Check if user already has an account
      const user = await first<{ id: string; photo_b64?: string | null }>(
        "SELECT id, photo_b64 FROM users WHERE lower(email) = ?",
        [email]
      ).catch(() => null);

      // Check existing committee member entry
      const existing = await first<{ id: string }>(
        "SELECT id FROM committee_members WHERE lower(email) = ? AND committee_name = ?",
        [email, committeeName]
      ).catch(() => null);

      const effectivePhoto = photoB64 || (user?.photo_b64 ?? null);

      if (existing) {
        await run(
          `UPDATE committee_members
             SET name = ?, position_held = ?, affiliation = ?, department = ?,
                 photo_b64 = COALESCE(?, photo_b64), user_id = COALESCE(user_id, ?), updated_at = ?
           WHERE id = ?`,
          [name, positionHeld, affiliation, department, effectivePhoto, user?.id || null, ts, existing.id]
        );
      } else {
        await run(
          `INSERT INTO committee_members
             (id, name, email, committee_name, position_held, affiliation, department, photo_b64, user_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newId(),
            name,
            email,
            committeeName,
            positionHeld,
            affiliation,
            department,
            effectivePhoto,
            user?.id || null,
            ts,
            ts,
          ]
        );
      }
      count++;
    }

    revalidatePath("/admin/committees");
    revalidatePath("/dashboard");
    return `Imported and updated ${count} committee member records successfully.`;
  });
}

/**
 * Admin action to add or edit an individual committee member
 */
export async function adminSaveCommitteeMemberAction(fd: FormData) {
  const back = "/admin/committees";
  await requireAdmin(back);

  return guarded(back, async () => {
    await ensureCommitteeColumns();
    const id = str(fd, "id", 100);
    const name = str(fd, "name", 150);
    const email = str(fd, "email", 150).toLowerCase();
    const committeeName = str(fd, "committee_name", 150);
    const positionHeld = str(fd, "position_held", 150);
    const affiliation = str(fd, "affiliation", 200) || "Vellore Institute of Technology";
    const department = str(fd, "department", 150) || null;
    const photoB64 = str(fd, "photo_b64", 2_000_000).trim();
    const displayOrder = num(fd, "display_order", 0);

    if (!name) throw new PortalError("Member full name is required.");
    if (!email || !isEmail(email)) throw new PortalError("Valid email address is required.");
    if (!committeeName) throw new PortalError("Committee name is required.");
    if (!positionHeld) throw new PortalError("Position / role held is required.");

    const ts = now();
    const user = await first<{ id: string }>("SELECT id FROM users WHERE lower(email) = ?", [email]).catch(() => null);

    if (id) {
      await run(
        `UPDATE committee_members
           SET name = ?, email = ?, committee_name = ?, position_held = ?,
               affiliation = ?, department = ?, display_order = ?,
               photo_b64 = CASE WHEN ? != '' THEN ? ELSE photo_b64 END,
               user_id = COALESCE(user_id, ?), updated_at = ?
         WHERE id = ?`,
        [name, email, committeeName, positionHeld, affiliation, department, displayOrder, photoB64, photoB64, user?.id || null, ts, id]
      );
    } else {
      await run(
        `INSERT INTO committee_members
           (id, name, email, committee_name, position_held, affiliation, department, photo_b64, display_order, user_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId(), name, email, committeeName, positionHeld, affiliation, department, photoB64 || null, displayOrder, user?.id || null, ts, ts]
      );
    }

    // Mirror photo to users table if linked
    if (user && photoB64) {
      await run("UPDATE users SET photo_b64 = ? WHERE id = ?", [photoB64, user.id]).catch(() => {});
    }

    revalidatePath("/admin/committees");
    revalidatePath("/dashboard");
    return id ? "Committee member updated successfully." : "New committee member added successfully.";
  });
}

/**
 * Admin action to delete a committee member
 */
export async function adminDeleteCommitteeMemberAction(fd: FormData) {
  const back = "/admin/committees";
  await requireAdmin(back);

  return guarded(back, async () => {
    await ensureCommitteeColumns();
    const id = str(fd, "id", 100);
    if (!id) throw new PortalError("Member ID required.");

    await run("DELETE FROM committee_members WHERE id = ?", [id]);
    revalidatePath("/admin/committees");
    revalidatePath("/dashboard");
    return "Committee member removed.";
  });
}

/**
 * Member Self-Service Action:
 * When a committee member is logged in, they can upload or update their official photo.
 */
export async function memberUpdateCommitteePhotoAction(fd: FormData) {
  const back = "/dashboard";
  const user = await requireUser(back);

  return guarded(back, async () => {
    await ensureCommitteeColumns();
    const photoB64 = str(fd, "photo_b64", 2_000_000).trim();
    if (!photoB64) throw new PortalError("Please select a photo to upload.");

    const ts = now();
    const cleanEmail = user.email.trim().toLowerCase();

    // Update all committee roles held by this member's email
    await run(
      "UPDATE committee_members SET photo_b64 = ?, user_id = ?, updated_at = ? WHERE lower(email) = ?",
      [photoB64, user.id, ts, cleanEmail]
    );

    // Update user profile photo
    await run("UPDATE users SET photo_b64 = ? WHERE id = ?", [photoB64, user.id]);

    revalidatePath("/dashboard");
    revalidatePath("/admin/committees");
    return "Your official committee photo has been updated successfully.";
  });
}
