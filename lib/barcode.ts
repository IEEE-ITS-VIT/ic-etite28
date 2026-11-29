import { PDFPage, rgb, type PDFFont, type RGB } from "pdf-lib";

// Standard ISO/IEC 15417 Code 128 (Subset B) Patterns
const CODE128_PATTERNS: string[] = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112"
];

const START_B = 104;
const STOP = 106;

export interface EncodedBarcode {
  codes: number[];
  pattern: string;
  totalModules: number;
}

/**
 * Encodes ASCII text into Code 128B pattern string
 */
export function encodeCode128B(text: string): EncodedBarcode {
  // Sanitize text to standard printable ASCII (32..126)
  const clean = text.replace(/[^\x20-\x7E]/g, "-") || "UNKNOWN";
  const codes: number[] = [START_B];
  let checksum = START_B;

  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i) - 32;
    codes.push(code);
    checksum += code * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(STOP);

  let pattern = "";
  for (const c of codes) {
    pattern += CODE128_PATTERNS[c] || "";
  }

  // Calculate total modules: each digit in pattern is module width
  let totalModules = 0;
  for (let i = 0; i < pattern.length; i++) {
    totalModules += parseInt(pattern[i], 10);
  }

  return { codes, pattern, totalModules };
}

/**
 * Generates an SVG string of the barcode for embedding in HTML or receipts
 */
export function renderBarcodeSvg(
  value: string,
  options: {
    width?: number;
    height?: number;
    showText?: boolean;
    barColor?: string;
    bgColor?: string;
    fontSize?: number;
  } = {}
): string {
  const {
    width = 240,
    height = 54,
    showText = true,
    barColor = "#000000",
    bgColor = "transparent",
    fontSize = 10,
  } = options;

  const { pattern, totalModules } = encodeCode128B(value);
  const textSpace = showText ? fontSize + 4 : 0;
  const barHeight = Math.max(16, height - textSpace);
  const scale = width / totalModules;

  let x = 0;
  let isBar = true;
  let rects = "";

  for (let i = 0; i < pattern.length; i++) {
    const modCount = parseInt(pattern[i], 10);
    const modW = modCount * scale;
    if (isBar) {
      rects += `<rect x="${x.toFixed(2)}" y="0" width="${modW.toFixed(2)}" height="${barHeight}" fill="${barColor}" />`;
    }
    x += modW;
    isBar = !isBar;
  }

  const textElement = showText
    ? `<text x="${(width / 2).toFixed(2)}" y="${(height - 2).toFixed(
        2
      )}" font-family="Courier, monospace, monospace" font-size="${fontSize}" font-weight="bold" fill="${barColor}" text-anchor="middle" letter-spacing="1.5">${value}</text>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background-color:${bgColor};display:block;">${rects}${textElement}</svg>`;
}

/**
 * Returns a Data URL for an SVG barcode
 */
export function renderBarcodeDataUrl(value: string, options = {}): string {
  const svg = renderBarcodeSvg(value, options);
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Draws crisp vector barcode bars directly on a pdf-lib PDFPage
 */
export function drawBarcodePdf(
  page: PDFPage,
  value: string,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    showText?: boolean;
    font?: PDFFont;
    color?: RGB;
  }
) {
  const {
    x: startX,
    y: startY,
    width,
    height,
    showText = true,
    font,
    color = rgb(0, 0, 0),
  } = options;

  const { pattern, totalModules } = encodeCode128B(value);
  const fontSize = 8;
  const textSpace = showText && font ? fontSize + 3 : 0;
  const barHeight = Math.max(12, height - textSpace);
  const scale = width / totalModules;

  let currentX = startX;
  let isBar = true;

  for (let i = 0; i < pattern.length; i++) {
    const modCount = parseInt(pattern[i], 10);
    const modW = modCount * scale;
    if (isBar) {
      page.drawRectangle({
        x: currentX,
        y: startY + textSpace,
        width: modW,
        height: barHeight,
        color,
      });
    }
    currentX += modW;
    isBar = !isBar;
  }

  if (showText && font) {
    const textStr = value.toUpperCase();
    const textW = font.widthOfTextAtSize(textStr, fontSize);
    const textX = startX + (width - textW) / 2;
    page.drawText(textStr, {
      x: Math.max(startX, textX),
      y: startY,
      size: fontSize,
      font,
      color,
    });
  }
}

/**
 * Generates an alphanumeric unique badge scanning ID for a delegate
 */
export function generateBadgeNumber(prefix = "ICE28"): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // exclude 0, 1, I, O to avoid manual reading confusion
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${code}`;
}
