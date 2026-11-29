import { requireAdmin } from "@/lib/auth/session";
import { all, run, first } from "@/lib/db";
import {
  ensureIdCardColumns,
  getIdCardTemplateRow,
  getUserRegisteredEvents,
} from "@/lib/id-card-template/server";
import { generateBadgeNumber } from "@/lib/barcode";
import { IdCardTemplateEditor } from "@/components/admin/IdCardTemplateEditor";

export const metadata = {
  title: "ID Cards & Barcode Scanner | ic-ETITE'28 Admin",
};

export default async function IdCardsAdminPage() {
  await requireAdmin("/admin/id-cards");
  await ensureIdCardColumns();

  const [tplRow, regRows] = await Promise.all([
    getIdCardTemplateRow(),
    all<{
      id: string;
      user_id: string;
      category_label: string;
      affiliation: string;
      department?: string | null;
      badge_number?: string | null;
      photo_b64?: string | null;
      photo_media_id?: string | null;
      identity_proof_number?: string | null;
      institution_id_number?: string | null;
      name: string;
      email: string;
    }>(
      `SELECT c.id, c.user_id, c.category_label, c.affiliation, c.department, c.badge_number, c.photo_b64, c.photo_media_id,
              c.identity_proof_number, c.institution_id_number,
              u.name, u.email
         FROM conference_registrations c
         JOIN users u ON u.id = c.user_id
        ORDER BY c.created_at DESC`
    ),
  ]);

  // Map delegates and ensure badge numbers are assigned with atomic CAS concurrency control
  const delegates = await Promise.all(
    regRows.map(async (r) => {
      let badgeNumber = r.badge_number;
      if (!badgeNumber) {
        badgeNumber = generateBadgeNumber("ICE28");
        const updateRes = await run(
          "UPDATE conference_registrations SET badge_number = ? WHERE id = ? AND (badge_number IS NULL OR badge_number = '')",
          [badgeNumber, r.id]
        ).catch(() => null);
        if (!updateRes || (updateRes as { changes?: number }).changes === 0) {
          const fresh = await first<{ badge_number: string }>(
            "SELECT badge_number FROM conference_registrations WHERE id = ?",
            [r.id]
          ).catch(() => null);
          if (fresh?.badge_number) badgeNumber = fresh.badge_number;
        }
        await run(
          "UPDATE users SET badge_number = ? WHERE id = ? AND (badge_number IS NULL OR badge_number = '')",
          [badgeNumber, r.user_id]
        ).catch(() => {});
      }

      const registeredEvents = await getUserRegisteredEvents(r.user_id);

      return {
        id: r.id,
        userId: r.user_id,
        name: r.name,
        email: r.email,
        category: r.category_label || "Conference Delegate",
        affiliation: r.affiliation || "Vellore Institute of Technology",
        department: r.department,
        badgeNumber,
        photoUrl: r.photo_media_id ? `/api/media/${r.photo_media_id}` : null,
        photoB64: r.photo_b64,
        identityProofNumber: r.identity_proof_number,
        institutionIdNumber: r.institution_id_number,
        registeredEvents,
      };
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#002147]">
            ID Card Generation &amp; Barcode Scanner Station
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Scan attendee barcodes, verify multi-event registration participation (ic-ETITE &apos;28, BOLT 3.0, TechNext &apos;28), print identity badges, and customize layout templates.
          </p>
        </div>
      </div>

      <IdCardTemplateEditor initialTemplate={tplRow} initialDelegates={delegates} />
    </div>
  );
}
