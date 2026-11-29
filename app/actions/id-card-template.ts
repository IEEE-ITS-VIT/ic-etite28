"use server";

import { requireAdmin } from "@/lib/auth/session";
import { run, now } from "@/lib/db";
import { guarded, str, num } from "@/lib/portal/actions";
import { PortalError } from "@/lib/portal/events";
import { ensureIdCardColumns } from "@/lib/id-card-template/server";
import { DEFAULT_ID_CARD_LAYOUT } from "@/lib/id-card-template/types";
import { revalidatePath } from "next/cache";

export async function saveIdCardCanvasTemplateAction(fd: FormData) {
  const back = "/admin/id-cards";
  await requireAdmin(back);

  return guarded(back, async () => {
    await ensureIdCardColumns();

    const fileB64 = str(fd, "file_b64", 10_000_000).trim();
    const mime = str(fd, "mime", 50).trim() || "image/png";
    const width = num(fd, "width", 400);
    const height = num(fd, "height", 600);
    const layoutRaw = str(fd, "layout", 50_000).trim();

    if (!layoutRaw) {
      throw new PortalError("Template field layout data is required.");
    }

    // Validate layout JSON
    try {
      JSON.parse(layoutRaw);
    } catch {
      throw new PortalError("Invalid layout configuration JSON.");
    }

    await run(
      `INSERT INTO id_card_templates (id, file_b64, mime, width, height, layout, updated_at)
       VALUES ('default', ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         file_b64 = CASE WHEN ? != '' THEN ? ELSE file_b64 END,
         mime = CASE WHEN ? != '' THEN ? ELSE mime END,
         width = excluded.width,
         height = excluded.height,
         layout = excluded.layout,
         updated_at = excluded.updated_at`,
      [
        fileB64 || null,
        mime,
        width,
        height,
        layoutRaw,
        now(),
        fileB64,
        fileB64 || null,
        fileB64,
        mime,
      ]
    );

    revalidatePath("/admin/id-cards");
    return "ID Card template layout and background updated successfully.";
  });
}

export async function deleteIdCardCanvasTemplateAction() {
  const back = "/admin/id-cards";
  await requireAdmin(back);

  return guarded(back, async () => {
    await ensureIdCardColumns();
    const defaultLayoutJson = JSON.stringify(DEFAULT_ID_CARD_LAYOUT);

    await run(
      `INSERT INTO id_card_templates (id, file_b64, mime, width, height, layout, updated_at)
       VALUES ('default', NULL, 'image/png', 400, 600, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         file_b64 = NULL,
         mime = 'image/png',
         width = 400,
         height = 600,
         layout = ?,
         updated_at = ?`,
      [defaultLayoutJson, now(), defaultLayoutJson, now()]
    );

    revalidatePath("/admin/id-cards");
    return "Custom ID Card template cleared. Default conference badge layout restored.";
  });
}
