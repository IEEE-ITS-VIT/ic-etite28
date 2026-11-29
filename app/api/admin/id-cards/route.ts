import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDelegateBadgeData, getIdCardTemplateRow } from "@/lib/id-card-template/server";
import { renderIdCardPdf } from "@/lib/id-card-template/render";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("query") || searchParams.get("id");
  const isDownload = searchParams.get("download") === "pdf";

  if (!query) {
    return NextResponse.json({ error: "Query parameter required" }, { status: 400 });
  }

  const delegate = await getDelegateBadgeData(query);
  if (!delegate) {
    return NextResponse.json({ error: "Delegate / Committee member not found" }, { status: 404 });
  }

  // Only admins or the delegate / committee member themselves can access their badge
  const isOwner =
    delegate.userId === user.id ||
    (delegate.email && delegate.email.toLowerCase() === user.email.toLowerCase()) ||
    query === user.id ||
    query === user.email;

  if (user.role !== "admin" && !isOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isDownload) {
    try {
      const tplRow = await getIdCardTemplateRow();
      const pdfBytes = await renderIdCardPdf(delegate, tplRow);

      return new NextResponse(Buffer.from(pdfBytes), {
        headers: {
          "content-type": "application/pdf",
          "content-disposition": `inline; filename="badge-${delegate.badgeNumber || "delegate"}.pdf"`,
          "cache-control": "no-store",
        },
      });
    } catch (err) {
      console.error("Error generating ID Card PDF:", err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to generate ID card PDF." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, delegate });
}
