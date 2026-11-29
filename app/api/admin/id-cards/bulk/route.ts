import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { all, run } from "@/lib/db";
import {
  ensureIdCardColumns,
  getIdCardTemplateRow,
  getUserRegisteredEvents,
} from "@/lib/id-card-template/server";
import { renderBatchIdCardsPdf } from "@/lib/id-card-template/render";
import { generateBadgeNumber } from "@/lib/barcode";
import type { DelegateBadgeData } from "@/lib/id-card-template/types";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureIdCardColumns();

  const { searchParams } = new URL(req.url);
  const cutoff = searchParams.get("cutoff")?.trim(); // ISO date string or 'YYYY-MM-DDTHH:mm'
  const status = searchParams.get("status")?.trim() || "all";
  const isCountOnly = searchParams.get("count_only") === "true";

  // Build query
  const whereClauses: string[] = ["c.status != 'cancelled'"];
  const params: unknown[] = [];

  if (cutoff) {
    // Normalise cutoff format to ISO comparison
    const cutoffIso = new Date(cutoff).toISOString();
    whereClauses.push("c.created_at <= ?");
    params.push(cutoffIso);
  }

  if (status === "confirmed") {
    whereClauses.push("c.status = 'confirmed'");
  } else if (status === "paid") {
    whereClauses.push("c.payment_status IN ('paid', 'waived')");
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  if (isCountOnly) {
    const countRow = await all<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM conference_registrations c JOIN users u ON u.id = c.user_id ${whereSql}`,
      params
    );
    return NextResponse.json({ ok: true, count: countRow[0]?.cnt || 0 });
  }

  const rows = await all<{
    id: string;
    user_id: string;
    category_label: string;
    affiliation: string;
    department?: string | null;
    designation?: string | null;
    country: string;
    badge_number?: string | null;
    photo_b64?: string | null;
    photo_media_id?: string | null;
    name: string;
    email: string;
    phone?: string | null;
    created_at: string;
  }>(
    `SELECT c.id, c.user_id, c.category_label, c.affiliation, c.department, c.designation, c.country,
            c.badge_number, c.photo_b64, c.photo_media_id, c.created_at,
            u.name, u.email, u.phone
       FROM conference_registrations c
       JOIN users u ON u.id = c.user_id
      ${whereSql}
      ORDER BY c.created_at ASC`,
    params
  );

  if (rows.length === 0) {
    return NextResponse.json(
      { error: "No delegates match the specified cutoff time and filters." },
      { status: 404 }
    );
  }

  // Map into DelegateBadgeData
  const badges: DelegateBadgeData[] = await Promise.all(
    rows.map(async (r) => {
      let badgeNumber = r.badge_number;
      if (!badgeNumber) {
        badgeNumber = generateBadgeNumber("ICE28");
        await run("UPDATE conference_registrations SET badge_number = ? WHERE id = ?", [
          badgeNumber,
          r.id,
        ]).catch(() => {});
        await run("UPDATE users SET badge_number = ? WHERE id = ?", [
          badgeNumber,
          r.user_id,
        ]).catch(() => {});
      }

      const registeredEvents = await getUserRegisteredEvents(r.user_id);

      return {
        id: r.id,
        userId: r.user_id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        category: r.category_label || "Conference Delegate",
        affiliation: r.affiliation || "Vellore Institute of Technology",
        department: r.department,
        designation: r.designation,
        country: r.country || "India",
        badgeNumber,
        photoUrl: r.photo_media_id ? `/api/media/${r.photo_media_id}` : null,
        photoB64: r.photo_b64,
        registeredEvents,
      };
    })
  );

  const tplRow = await getIdCardTemplateRow();
  const pdfBytes = await renderBatchIdCardsPdf(badges, tplRow);

  const stamp = cutoff
    ? cutoff.replace(/[^0-9]/g, "-").slice(0, 16)
    : new Date().toISOString().replace(/[^0-9]/g, "-").slice(0, 16);

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="badges-batch-before-${stamp}.pdf"`,
      "cache-control": "no-store",
    },
  });
}
