/**
 * Pure TypeScript Code 128B barcode encoder & high-DPI label PNG/Print exporter.
 * Zero external dependencies.
 */

// Standard Code 128 bar/space width patterns (indices 0..106)
const CODE128_PATTERNS: readonly string[] = [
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
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

/**
 * Returns true if the value contains only printable ASCII characters supported by Code 128B.
 */
export function isCode128Encodable(value: string): boolean {
  const trimmed = (value || "").trim();
  if (!trimmed) return false;
  return /^[\x20-\x7E]+$/.test(trimmed);
}

/**
 * Encodes an ASCII string into a sequence of Code 128B module widths (bar, space, bar, ...).
 * Returns an array of { isBar: boolean; width: number } segments plus total module width.
 */
export function encodeCode128B(rawValue: string): {
  segments: Array<{ isBar: boolean; width: number }>;
  totalModules: number;
} {
  const clean = (rawValue || "000000").replace(/[^\x20-\x7E]/g, "") || "000000";
  const START_B = 104;
  const STOP = 106;

  const codes: number[] = [START_B];
  let checksum = START_B;

  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i) - 32;
    const val = code >= 0 && code <= 95 ? code : 0;
    codes.push(val);
    checksum += val * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(STOP);

  const segments: Array<{ isBar: boolean; width: number }> = [];
  let totalModules = 0;

  for (const c of codes) {
    const pattern = CODE128_PATTERNS[c] ?? CODE128_PATTERNS[0];
    for (let j = 0; j < pattern.length; j++) {
      const width = Number(pattern[j]);
      const isBar = j % 2 === 0;
      segments.push({ isBar, width });
      totalModules += width;
    }
  }

  return { segments, totalModules };
}

export interface BarcodeLabelConfig {
  companyName?: string;
  productName: string;
  sku: string;
  barcodeValue: string;
  mrp?: number | string;
  widthMm: number;
  heightMm: number;
  alignment: "left" | "center" | "right";
  fontSize: "sm" | "md" | "lg";
  barcodeType: "code128";
  showLogo: boolean;
  showName: boolean;
  showSku: boolean;
  showBarcode: boolean;
  showPrice: boolean;
  showBatch?: boolean;
  showSerial?: boolean;
  showDates?: boolean;
  showWarranty?: boolean;
  customText?: string;
}

export function clampLabelDimensions(
  widthMm: number,
  heightMm: number,
): { widthMm: number; heightMm: number } {
  const safeW = Number.isFinite(widthMm) && widthMm > 0 ? Math.min(150, Math.max(30, widthMm)) : 50;
  const safeH = Number.isFinite(heightMm) && heightMm > 0 ? Math.min(150, Math.max(15, heightMm)) : 30;
  return { widthMm: Math.round(safeW), heightMm: Math.round(safeH) };
}

function truncateCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (!text || ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(trimmed + ellipsis).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed + ellipsis;
}

function sanitizeFileName(name: string): string {
  return (name || "barcode-label")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function drawLabelOnContext(
  ctx: CanvasRenderingContext2D,
  cfg: BarcodeLabelConfig,
  originX: number,
  originY: number,
  pxWidth: number,
  pxHeight: number,
): void {
  const pad = Math.round(pxWidth * 0.06);
  const innerW = pxWidth - pad * 2;
  const scale = pxWidth / 360;

  // White label background & subtle border
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(originX, originY, pxWidth, pxHeight);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = Math.max(1, scale);
  ctx.strokeRect(originX + 0.5, originY + 0.5, pxWidth - 1, pxHeight - 1);

  const fontScale = cfg.fontSize === "lg" ? 1.15 : cfg.fontSize === "sm" ? 0.88 : 1;
  const alignX =
    cfg.alignment === "center"
      ? originX + pxWidth / 2
      : cfg.alignment === "right"
      ? originX + pxWidth - pad
      : originX + pad;

  ctx.textAlign = cfg.alignment;
  ctx.textBaseline = "top";

  let cursorY = originY + pad;

  if (cfg.showLogo) {
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 ${Math.round(12 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillText(truncateCanvasText(ctx, cfg.companyName || "SERVICE360", innerW), alignX, cursorY, innerW);
    cursorY += Math.round(16 * scale);
    ctx.strokeStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(originX + pad, cursorY);
    ctx.lineTo(originX + pxWidth - pad, cursorY);
    ctx.stroke();
    cursorY += Math.round(6 * scale);
  }

  if (cfg.showName) {
    ctx.fillStyle = "#0f172a";
    const nameFont = Math.round(15 * scale * fontScale);
    ctx.font = `800 ${nameFont}px Inter, system-ui, sans-serif`;
    ctx.fillText(truncateCanvasText(ctx, cfg.productName.toUpperCase(), innerW), alignX, cursorY, innerW);
    cursorY += Math.round(nameFont * 1.3);
  }

  if (cfg.showSku) {
    ctx.fillStyle = "#475569";
    const skuFont = Math.round(11 * scale * fontScale);
    ctx.font = `600 ${skuFont}px monospace`;
    ctx.fillText(truncateCanvasText(ctx, `SKU: ${cfg.sku || "—"}`, innerW), alignX, cursorY, innerW);
    cursorY += Math.round(skuFont * 1.4);
  }

  if (cfg.showPrice && cfg.mrp !== undefined && cfg.mrp !== "") {
    ctx.fillStyle = "#0f172a";
    const priceFont = Math.round(14 * scale * fontScale);
    ctx.font = `800 ${priceFont}px Inter, system-ui, sans-serif`;
    ctx.fillText(truncateCanvasText(ctx, `MRP: ₹${cfg.mrp} (Incl. of taxes)`, innerW), alignX, cursorY, innerW);
    cursorY += Math.round(priceFont * 1.45);
  }

  if (cfg.showBarcode) {
    const code = cfg.barcodeValue || cfg.sku || "000000";
    const { segments, totalModules } = encodeCode128B(code);
    const quietModules = 10;
    const fullModules = totalModules + quietModules * 2;
    const availableW = innerW;
    const moduleW = Math.max(1, availableW / fullModules);
    const barcodeW = totalModules * moduleW;

    const remainingH = originY + pxHeight - pad - cursorY - (cfg.customText ? Math.round(20 * scale) : 0);
    const barH = Math.max(Math.round(24 * scale), Math.min(Math.round(58 * scale), Math.max(0, remainingH - Math.round(18 * scale))));

    let barX =
      cfg.alignment === "center"
        ? originX + (pxWidth - barcodeW) / 2
        : cfg.alignment === "right"
        ? originX + pxWidth - pad - barcodeW
        : originX + pad;

    ctx.fillStyle = "#020617";
    for (const seg of segments) {
      const segW = seg.width * moduleW;
      if (seg.isBar) {
        ctx.fillRect(barX, cursorY, Math.max(1, segW), barH);
      }
      barX += segW;
    }

    cursorY += barH + Math.round(4 * scale);
    ctx.fillStyle = "#0f172a";
    ctx.font = `600 ${Math.round(11 * scale)}px monospace`;
    ctx.fillText(truncateCanvasText(ctx, code, innerW), alignX, cursorY, innerW);
    cursorY += Math.round(15 * scale);
  }

  if (cfg.customText) {
    ctx.fillStyle = "#64748b";
    ctx.font = `italic ${Math.round(10 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillText(
      truncateCanvasText(ctx, cfg.customText, innerW),
      alignX,
      Math.min(cursorY, originY + pxHeight - pad - Math.round(12 * scale)),
      innerW,
    );
  }
}

/**
 * Generates a high-resolution PNG of a single barcode label and triggers a browser download.
 */
export function downloadBarcodeLabelPng(cfg: BarcodeLabelConfig): void {
  const { widthMm, heightMm } = clampLabelDimensions(cfg.widthMm, cfg.heightMm);
  const pxPerMm = 10;
  const pxWidth = Math.max(240, Math.round(widthMm * pxPerMm));
  const pxHeight = Math.max(140, Math.round(heightMm * pxPerMm));

  const canvas = document.createElement("canvas");
  canvas.width = pxWidth;
  canvas.height = pxHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  drawLabelOnContext(ctx, cfg, 0, 0, pxWidth, pxHeight);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${sanitizeFileName(cfg.sku || cfg.barcodeValue || cfg.productName)}-label.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, "image/png");
}

/**
 * Generates a multi-label PNG sheet containing all selected barcode labels and triggers download.
 */
export function downloadBulkBarcodeSheetPng(configs: BarcodeLabelConfig[]): void {
  if (configs.length === 0) return;

  const pxPerMm = 8;
  const cols = Math.min(3, configs.length);
  const rows = Math.ceil(configs.length / cols);
  const gap = 24;
  const margin = 32;

  const maxDims = configs.reduce(
    (acc, c) => {
      const clamped = clampLabelDimensions(c.widthMm, c.heightMm);
      return {
        widthMm: Math.max(acc.widthMm, clamped.widthMm),
        heightMm: Math.max(acc.heightMm, clamped.heightMm),
      };
    },
    { widthMm: 30, heightMm: 15 },
  );
  const labelW = Math.max(220, Math.round(maxDims.widthMm * pxPerMm));
  const labelH = Math.max(130, Math.round(maxDims.heightMm * pxPerMm));

  const canvas = document.createElement("canvas");
  canvas.width = margin * 2 + cols * labelW + (cols - 1) * gap;
  canvas.height = margin * 2 + rows * labelH + (rows - 1) * gap;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  configs.forEach((cfg, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = margin + col * (labelW + gap);
    const y = margin + row * (labelH + gap);
    drawLabelOnContext(ctx, cfg, x, y, labelW, labelH);
  });

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `barcode-labels-sheet-${configs.length}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, "image/png");
}
