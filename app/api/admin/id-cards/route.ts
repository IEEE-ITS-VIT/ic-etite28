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

  // Only admins or the delegate themselves can access their badge
  if (user.role !== "admin" && query !== user.id && query !== user.email) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!query) {
    return NextResponse.json({ error: "Query parameter required" }, { status: 400 });
  }

  const delegate = await getDelegateBadgeData(query);
  if (!delegate) {
    return NextResponse.json({ error: "Delegate not found" }, { status: 404 });
  }

  if (isDownload) {
    const tplRow = await getIdCardTemplateRow();
    const pdfBytes = await renderIdCardPdf(delegate, tplRow);

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `inline; filename="badge-${delegate.badgeNumber}.pdf"`,
        "cache-control": "no-store",
      },
    });
  }

  return NextResponse.json({ ok: true, delegate });
}
