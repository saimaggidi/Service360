import { apiClient } from "@/services/api/api-client";
import { DEFAULT_INVOICE_TEMPLATE_VERSION, resolveInvoiceTemplateName } from "./invoice-template.registry";

export type PdfDocumentType = "sales_invoice" | "purchase_invoice" | "quotation";

export interface DownloadDocumentPdfParams {
  documentType: PdfDocumentType;
  documentId: string;
  documentNumber: string;
  templateName?: string;
  templateVersion?: string;
}

function collectDocumentStylesHtml(): string {
  if (typeof document === "undefined") return "";
  const parts: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules || [])
        .map((r) => r.cssText)
        .join("\n");
      if (rules) {
        parts.push(`<style>${rules}</style>`);
        continue;
      }
    } catch {
      // Cross-origin stylesheet fallback to <link>
    }
    if (sheet.href) {
      parts.push(`<link rel="stylesheet" href="${sheet.href}" />`);
    }
  }
  return parts.join("\n");
}

export function buildStandaloneA4Html(printAreaHtml: string, title: string, isPosReceipt = false): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const styles = collectDocumentStylesHtml();
  const printAreaRule = isPosReceipt
    ? `.print-area { width: 100% !important; display: flex !important; justify-content: center !important; margin: 0 auto !important; padding: 0 !important; }`
    : `.print-area { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important; }`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  ${origin ? `<base href="${origin}/" />` : ""}
  ${styles}
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    html, body { background: #ffffff !important; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    ${printAreaRule}
    thead { display: table-header-group; }
    tr, .pdf-avoid-break { break-inside: avoid; page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="print-area">${printAreaHtml}</div>
</body>
</html>`;
}

export function printDocumentA4(title?: string): void {
  if (typeof window === "undefined") return;
  const previousTitle = document.title;
  if (title) document.title = title;
  try {
    window.print();
  } finally {
    if (title) {
      setTimeout(() => {
        document.title = previousTitle;
      }, 250);
    }
  }
}

export async function downloadDocumentPdf(params: DownloadDocumentPdfParams): Promise<boolean> {
  if (typeof document === "undefined") return false;
  const printEl = document.querySelector(".print-area");
  if (!printEl) {
    throw new Error("Printable document view is not mounted yet.");
  }

  const safeDocNumber = (params.documentNumber || params.documentId).replace(/[^a-zA-Z0-9._-]/g, "_");
  const filename = `${safeDocNumber}.pdf`;
  const resolvedTemplate = resolveInvoiceTemplateName(params.templateName);
  const resolvedVersion = params.templateVersion || DEFAULT_INVOICE_TEMPLATE_VERSION;
  const isPos = resolvedTemplate === "pos-thermal-receipt" || Boolean(printEl.querySelector("[data-pos-receipt='true']"));
  const html = buildStandaloneA4Html(printEl.innerHTML, safeDocNumber, isPos);

  const blob = await apiClient.postBlob("/api/documents/pdf", {
    documentType: params.documentType,
    documentId: params.documentId,
    documentVersion: 1,
    templateName: resolvedTemplate,
    templateVersion: resolvedVersion,
    filename,
    html,
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
