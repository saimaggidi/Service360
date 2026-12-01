import type { PosReceiptWidth } from "./invoice-template.types.ts";
import { sanitizeRenderUrl } from "./invoice-tax.utils.ts";

export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function collectDocumentStylesHtml(): string {
  if (typeof document === "undefined") return "";
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules || [])
        .map((r) => r.cssText)
        .filter(Boolean)
        .join("\n");
      if (rules) {
        if (!seen.has(rules)) {
          seen.add(rules);
          parts.push(`<style>${rules}</style>`);
        }
        continue;
      }
    } catch {
      // Cross-origin stylesheet fallback to <link>
    }
    const safeHref = sanitizeRenderUrl(sheet.href);
    if (safeHref && !seen.has(safeHref)) {
      seen.add(safeHref);
      parts.push(`<link rel="stylesheet" href="${escapeHtml(safeHref)}" />`);
    }
  }
  return parts.join("\n");
}

export function buildStandaloneA4Html(
  printAreaHtml: string,
  title: string,
  isPosReceipt = false,
  posWidth: PosReceiptWidth = "80mm",
): string {
  const safeTitle = escapeHtml(title || "Document");
  const rawOrigin = typeof window !== "undefined" ? window.location.origin : "";
  const safeOrigin = sanitizeRenderUrl(rawOrigin);
  const styles = collectDocumentStylesHtml();
  const receiptMm = posWidth === "58mm" ? "58mm" : "80mm";
  const pageRule = isPosReceipt
    ? `@page { size: ${receiptMm} auto; margin: 2mm; }`
    : `@page { size: A4 portrait; margin: 6mm; }`;
  const printAreaRule = isPosReceipt
    ? `html, body { width: ${receiptMm} !important; margin: 0 auto !important; }
    .print-area { width: 100% !important; max-width: ${receiptMm} !important; display: flex !important; justify-content: center !important; margin: 0 auto !important; padding: 0 !important; }`
    : `.print-area { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important; }
    .print-area > div { max-width: 100% !important; box-shadow: none !important; }
    .print-area .a4-sheet { min-height: 280mm !important; }`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
  ${safeOrigin ? `<base href="${escapeHtml(`${safeOrigin}/`)}" />` : ""}
  ${styles}
  <style>
    ${pageRule}
    html, body { color-scheme: light; background: #ffffff !important; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    ${printAreaRule}
    .print-area .overflow-x-auto { overflow: visible !important; }
    .print-area table { width: 100%; border-collapse: collapse; }
    thead { display: table-header-group; }
    tfoot { display: table-footer-group; }
    tr, .pdf-avoid-break { break-inside: avoid; page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="print-area">${printAreaHtml}</div>
</body>
</html>`;
}

export function detectPosReceiptFromDom(printEl?: Element | null): {
  isPos: boolean;
  posWidth: PosReceiptWidth;
} {
  if (!printEl) return { isPos: false, posWidth: "80mm" };
  const posNode = printEl.querySelector("[data-pos-receipt='true']");
  if (!posNode) return { isPos: false, posWidth: "80mm" };
  const rawWidth = posNode.getAttribute("data-pos-width");
  return {
    isPos: true,
    posWidth: rawWidth === "58mm" ? "58mm" : "80mm",
  };
}
