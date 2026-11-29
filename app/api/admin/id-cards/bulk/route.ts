import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { all, run } from "@/lib/db";
import {
  ensureIdCardColumns,
  getIdCardTemplateRow,
  getUserRegisteredEvents,
} from "@/lib/id-card-template/server";
import { ensureCommitteeColumns } from "@/lib/committee/server";
import { renderBatchIdCardsPdf } from "@/lib/id-card-template/render";
import { generateBadgeNumber } from "@/lib/barcode";
import type { DelegateBadgeData } from "@/lib/id-card-template/types";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureIdCardColumns();
  await ensureCommitteeColumns();

  const { searchParams } = new URL(req.url);
  const fromDate = searchParams.get("from")?.trim() || searchParams.get("from_date")?.trim();
  const toDate =
    searchParams.get("to")?.trim() ||
    searchParams.get("to_date")?.trim() ||
    searchParams.get("cutoff")?.trim();
  const status = searchParams.get("status")?.trim() || "all";
  const scope = searchParams.get("scope")?.trim() || "all"; // 'delegates' | 'committee' | 'all'
  const isCountOnly = searchParams.get("count_only") === "true";

  let delegateCount = 0;
  let committeeCount = 0;
  const badges: DelegateBadgeData[] = [];

  // 1. Process Delegates (conference_registrations)
  if (scope === "delegates" || scope === "all") {
    const whereClauses: string[] = ["c.status != 'cancelled'"];
    const params: unknown[] = [];

    if (fromDate) {
      try {
        const fromIso = new Date(fromDate).toISOString();
        whereClauses.push("c.created_at >= ?");
        params.push(fromIso);
      } catch {}
    }

    if (toDate) {
      try {
        const toIso = new Date(toDate).toISOString();
        whereClauses.push("c.created_at <= ?");
        params.push(toIso);
      } catch {}
    }

    if (status === "confirmed") {
      whereClauses.push("c.status = 'confirmed'");
    } else if (status === "paid") {
      whereClauses.push("c.payment_status IN ('paid', 'waived')");
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    if (isCountOnly) {
      const cnt = await all<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM conference_registrations c JOIN users u ON u.id = c.user_id ${whereSql}`,
        params
      );
      delegateCount = cnt[0]?.cnt || 0;
    } else {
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

      for (const r of rows) {
        let bNum = r.badge_number;
        if (!bNum) {
          bNum = generateBadgeNumber("ICE28");
          await run("UPDATE conference_registrations SET badge_number = ? WHERE id = ?", [
            bNum,
            r.id,
          ]).catch(() => {});
          await run("UPDATE users SET badge_number = ? WHERE id = ?", [
            bNum,
            r.user_id,
          ]).catch(() => {});
        }

        const events = await getUserRegisteredEvents(r.user_id);

        badges.push({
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
          badgeNumber: bNum,
          photoUrl: r.photo_media_id ? `/api/media/${r.photo_media_id}` : null,
          photoB64: r.photo_b64,
          registeredEvents: events,
        });
      }
    }
  }

  // 2. Process Organizing Committee (committee_members)
  if (scope === "committee" || scope === "all") {
    const comWhereClauses: string[] = ["1=1"];
    const comParams: unknown[] = [];

    if (fromDate) {
      try {
        const fromIso = new Date(fromDate).toISOString();
        comWhereClauses.push("created_at >= ?");
        comParams.push(fromIso);
      } catch {}
    }

    if (toDate) {
      try {
        const toIso = new Date(toDate).toISOString();
        comWhereClauses.push("created_at <= ?");
        comParams.push(toIso);
      } catch {}
    }

    const comWhereSql = `WHERE ${comWhereClauses.join(" AND ")}`;

    if (isCountOnly) {
      const cnt = await all<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM committee_members ${comWhereSql}`,
        comParams
      );
      committeeCount = cnt[0]?.cnt || 0;
    } else {
      const comRows = await all<{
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
        created_at: string;
      }>(
        `SELECT id, name, email, committee_name, position_held, affiliation, department,
                badge_number, photo_b64, photo_url, user_id, created_at
           FROM committee_members
          ${comWhereSql}
          ORDER BY display_order ASC, created_at ASC`,
        comParams
      );

      for (const m of comRows) {
        let bNum = m.badge_number;
        if (!bNum) {
          bNum = generateBadgeNumber("ICE28-OC");
          await run("UPDATE committee_members SET badge_number = ? WHERE id = ?", [bNum, m.id]).catch(() => {});
          if (m.user_id) {
            await run("UPDATE users SET badge_number = ? WHERE id = ?", [bNum, m.user_id]).catch(() => {});
          }
        }

        const events = m.user_id ? await getUserRegisteredEvents(m.user_id) : [];
        const formattedEvents = [
          { id: "icetite" as const, name: "ic-ETITE'28", tag: "Organizing Committee" },
          ...events.filter((e) => e.id !== "icetite"),
        ];

        badges.push({
          id: m.id,
          userId: m.user_id || m.id,
          name: m.name,
          email: m.email,
          phone: null,
          category: `${m.position_held} · ${m.committee_name}`,
          affiliation: m.affiliation || "Vellore Institute of Technology",
          department: m.department,
          designation: m.position_held,
          country: "India",
          badgeNumber: bNum,
          photoUrl: m.photo_url || null,
          photoB64: m.photo_b64 || null,
          registeredEvents: formattedEvents,
        });
      }
    }
  }

  if (isCountOnly) {
    return NextResponse.json({
      ok: true,
      count: delegateCount + committeeCount,
      delegateCount,
      committeeCount,
    });
  }

  if (badges.length === 0) {
    return NextResponse.json(
      { error: "No badges found matching the specified date/time range and filters." },
      { status: 404 }
    );
  }

  const tplRow = await getIdCardTemplateRow();
  const pdfBytes = await renderBatchIdCardsPdf(badges, tplRow);

  const cleanStamp = (strVal?: string) =>
    strVal ? strVal.replace(/[^0-9]/g, "-").slice(0, 16) : null;

  const fStamp = cleanStamp(fromDate) || "start";
  const tStamp = cleanStamp(toDate) || "present";
  const filename = `badges-batch-${scope}-${fStamp}-to-${tStamp}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
