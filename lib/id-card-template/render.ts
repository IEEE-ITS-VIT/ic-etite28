import "server-only";
import { PDFDocument, PDFPage, StandardFonts, rgb } from "pdf-lib";
import { drawBarcodePdf } from "@/lib/barcode";
import { toWinAnsi } from "@/lib/certificates/render";
import {
  DEFAULT_ID_CARD_LAYOUT,
  type DelegateBadgeData,
  type IdCardFieldFont,
  type IdCardLayout,
  type IdCardTemplateRow,
} from "./types";

const FONT_MAP: Record<IdCardFieldFont, StandardFonts> = {
  Helvetica: StandardFonts.Helvetica,
  "Helvetica-Bold": StandardFonts.HelveticaBold,
  "Times-Roman": StandardFonts.TimesRoman,
  "Times-Bold": StandardFonts.TimesRomanBold,
  Courier: StandardFonts.Courier,
};

function hexToRgb(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export async function renderIdCardPdf(
  badge: DelegateBadgeData,
  tplRow: IdCardTemplateRow | null,
  _options: { preview?: boolean } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`ID Badge - ${toWinAnsi(badge.name || "Delegate")}`);
  doc.setCreator("ic-ETITE'28 Conference Badging System");

  let page: PDFPage | null = null;
  let pageWidth = 288; // 4 inches (72 dpi)
  let pageHeight = 432; // 6 inches (72 dpi)

  // 1. Template Background Layer
  if (tplRow?.file_b64) {
    try {
      const cleanB64 = tplRow.file_b64.replace(/^data:[^;]+;base64,/, "").trim();
      const rawBytes = Buffer.from(cleanB64, "base64");
      if (tplRow.mime === "application/pdf") {
        const baseDoc = await PDFDocument.load(rawBytes);
        const [copiedPage] = await doc.copyPages(baseDoc, [0]);
        page = doc.addPage(copiedPage);
        const size = page.getSize();
        pageWidth = size.width;
        pageHeight = size.height;
      } else {
        page = doc.addPage([tplRow.width || pageWidth, tplRow.height || pageHeight]);
        pageWidth = page.getWidth();
        pageHeight = page.getHeight();
        const isPng = tplRow.mime === "image/png" || cleanB64.startsWith("iVBORw");
        const img = isPng ? await doc.embedPng(rawBytes) : await doc.embedJpg(rawBytes);
        page.drawImage(img, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
        });
      }
    } catch (err) {
      console.error("Failed to embed custom ID card template background, using default:", err);
      page = null;
    }
  }

  if (!page) {
    // Default Institutional Badge Background
    page = doc.addPage([pageWidth, pageHeight]);
    // White background
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
      color: rgb(0.98, 0.98, 1),
    });
    // Top navy header banner
    page.drawRectangle({
      x: 0,
      y: pageHeight - 56,
      width: pageWidth,
      height: 56,
      color: rgb(0, 33 / 255, 71 / 255),
    });
    // Gold stripe
    page.drawRectangle({
      x: 0,
      y: pageHeight - 60,
      width: pageWidth,
      height: 4,
      color: rgb(1, 184 / 255, 28 / 255),
    });
    // Bottom border band
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: 18,
      color: rgb(0, 33 / 255, 71 / 255),
    });
  }

  // 2. Parse Layout Fields
  let layout: IdCardLayout = DEFAULT_ID_CARD_LAYOUT;
  if (tplRow?.layout) {
    try {
      const parsed = JSON.parse(tplRow.layout);
      if (Array.isArray(parsed.fields) && parsed.fields.length > 0) {
        layout = parsed;
      }
    } catch {}
  }

  // 3. Render Each Drag-and-Drop Field
  for (const field of layout.fields) {
    const px = field.x * pageWidth;
    const py = (1 - field.y) * pageHeight;
    const font = await doc.embedFont(FONT_MAP[field.font] || StandardFonts.Helvetica);
    const color = hexToRgb(field.color || "#000000");

    switch (field.key) {
      case "photo": {
        const boxW = (field.width ?? 0.38) * pageWidth;
        const boxH = (field.height ?? 0.28) * pageHeight;
        const photoX = px - boxW / 2;
        const photoY = py - boxH / 2;

        let embedded = false;
        const photoSource = badge.photoB64 || (badge.photoUrl?.startsWith("data:") ? badge.photoUrl : null);
        if (photoSource) {
          try {
            const cleanB64 = photoSource.replace(/^data:[^;]+;base64,/, "").trim();
            const photoBytes = Buffer.from(cleanB64, "base64");
            const isPng = photoSource.includes("image/png") || cleanB64.startsWith("iVBORw");
            const photoImg = isPng ? await doc.embedPng(photoBytes) : await doc.embedJpg(photoBytes);

            page.drawImage(photoImg, {
              x: photoX,
              y: photoY,
              width: boxW,
              height: boxH,
            });
            embedded = true;
          } catch (err) {
            console.error("Failed to embed attendee photo in ID badge:", err);
          }
        }

        // Photo frame background and border
        if (!embedded) {
          page.drawRectangle({
            x: photoX,
            y: photoY,
            width: boxW,
            height: boxH,
            color: rgb(0.92, 0.94, 0.97),
          });
          const placeholder = "PORTRAIT PHOTO";
          const tw = font.widthOfTextAtSize(placeholder, 8);
          page.drawText(placeholder, {
            x: photoX + (boxW - tw) / 2,
            y: photoY + boxH / 2 - 4,
            size: 8,
            font,
            color: rgb(0.5, 0.55, 0.65),
          });
        }

        page.drawRectangle({
          x: photoX,
          y: photoY,
          width: boxW,
          height: boxH,
          borderWidth: 1.5,
          borderColor: rgb(0, 33 / 255, 71 / 255),
        });
        break;
      }

      case "name": {
        const text = toWinAnsi(badge.name || "DELEGATE NAME");
        const fontSize = field.fontSize || 16;
        const tw = font.widthOfTextAtSize(text, fontSize);
        const tx =
          field.align === "center"
            ? px - tw / 2
            : field.align === "right"
            ? px - tw
            : px;
        page.drawText(text, {
          x: Math.max(8, tx),
          y: py,
          size: fontSize,
          font,
          color,
        });
        break;
      }

      case "category": {
        const text = toWinAnsi(badge.category || "Delegate").toUpperCase();
        const fontSize = field.fontSize || 11;
        const tw = font.widthOfTextAtSize(text, fontSize);
        const tx =
          field.align === "center"
            ? px - tw / 2
            : field.align === "right"
            ? px - tw
            : px;
        page.drawText(text, {
          x: Math.max(8, tx),
          y: py,
          size: fontSize,
          font,
          color,
        });
        break;
      }

      case "affiliation": {
        const text = toWinAnsi(badge.affiliation || "Vellore Institute of Technology");
        const fontSize = field.fontSize || 10;
        const tw = font.widthOfTextAtSize(text, fontSize);
        const tx =
          field.align === "center"
            ? px - tw / 2
            : field.align === "right"
            ? px - tw
            : px;
        page.drawText(text, {
          x: Math.max(8, tx),
          y: py,
          size: fontSize,
          font,
          color,
        });
        break;
      }

      case "department": {
        if (!badge.department) break;
        const text = toWinAnsi(badge.department);
        const fontSize = field.fontSize || 9;
        const tw = font.widthOfTextAtSize(text, fontSize);
        const tx =
          field.align === "center"
            ? px - tw / 2
            : field.align === "right"
            ? px - tw
            : px;
        page.drawText(text, {
          x: Math.max(8, tx),
          y: py,
          size: fontSize,
          font,
          color,
        });
        break;
      }

      case "events": {
        const events = badge.registeredEvents || [];
        const eventLabels = events.map((e) => e.name);
        const fontSize = Math.min(field.fontSize || 9, 10);
        const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

        if (eventLabels.length > 0) {
          const pillPaddingX = 6;
          const pillHeight = 16;
          const spacing = 4;

          const pillWidths = eventLabels.map(
            (label) => boldFont.widthOfTextAtSize(toWinAnsi(label), fontSize) + pillPaddingX * 2
          );
          const totalW = pillWidths.reduce((a, b) => a + b, 0) + (eventLabels.length - 1) * spacing;

          let startPillX =
            field.align === "center"
              ? px - totalW / 2
              : field.align === "right"
              ? px - totalW
              : px;

          startPillX = Math.max(8, Math.min(startPillX, pageWidth - totalW - 8));

          eventLabels.forEach((label, idx) => {
            const w = pillWidths[idx];
            page.drawRectangle({
              x: startPillX,
              y: py - pillHeight / 2,
              width: w,
              height: pillHeight,
              color: rgb(0.93, 0.96, 1),
              borderColor: rgb(0.1, 0.45, 0.8),
              borderWidth: 0.8,
            });

            const textStr = toWinAnsi(label);
            page.drawText(textStr, {
              x: startPillX + pillPaddingX,
              y: py - fontSize / 2 + 1,
              size: fontSize,
              font: boldFont,
              color: rgb(0.04, 0.28, 0.58),
            });

            startPillX += w + spacing;
          });
        }
        break;
      }

      case "badge_number": {
        const text = toWinAnsi(badge.badgeNumber || "ICE28-00000");
        const fontSize = field.fontSize || 10;
        const tw = font.widthOfTextAtSize(text, fontSize);
        const tx =
          field.align === "center"
            ? px - tw / 2
            : field.align === "right"
            ? px - tw
            : px;
        page.drawText(text, {
          x: Math.max(8, tx),
          y: py,
          size: fontSize,
          font,
          color,
        });
        break;
      }

      case "barcode": {
        const boxW = (field.width ?? 0.78) * pageWidth;
        const boxH = (field.height ?? 0.12) * pageHeight;
        const barcodeX = px - boxW / 2;
        const barcodeY = py - boxH / 2;
        const barcodeVal = badge.badgeNumber || "ICE28-00000";

        try {
          drawBarcodePdf(page, barcodeVal, {
            x: Math.max(10, barcodeX),
            y: barcodeY,
            width: boxW,
            height: boxH,
            showText: true,
            font,
            color,
          });
        } catch (err) {
          console.error("Failed to draw barcode in badge PDF:", err);
        }
        break;
      }

      case "custom": {
        const text = toWinAnsi(field.customText || "ic-ETITE'28");
        const fontSize = field.fontSize || 11;
        const tw = font.widthOfTextAtSize(text, fontSize);
        const tx =
          field.align === "center"
            ? px - tw / 2
            : field.align === "right"
            ? px - tw
            : px;
        page.drawText(text, {
          x: Math.max(8, tx),
          y: py,
          size: fontSize,
          font,
          color,
        });
        break;
      }
    }
  }

  return doc.save();
}

/**
 * Renders multiple delegate badges into a single consolidated multi-page PDF document
 * suitable for continuous printing on PVC card / badge sheet printers.
 */
export async function renderBatchIdCardsPdf(
  badges: DelegateBadgeData[],
  tplRow: IdCardTemplateRow | null
): Promise<Uint8Array> {
  const masterDoc = await PDFDocument.create();
  masterDoc.setTitle("ic-ETITE'28 - Batch Delegate Badges");
  masterDoc.setCreator("ic-ETITE'28 Conference Badging System");

  for (const badge of badges) {
    try {
      const singlePdfBytes = await renderIdCardPdf(badge, tplRow);
      const singleDoc = await PDFDocument.load(singlePdfBytes);
      const [copiedPage] = await masterDoc.copyPages(singleDoc, [0]);
      masterDoc.addPage(copiedPage);
    } catch (err) {
      console.error(`Failed to render badge for ${badge.badgeNumber}:`, err);
    }
  }

  return await masterDoc.save();
}
