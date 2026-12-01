import { apiClient } from "@/services/api/api-client";
import { DEFAULT_INVOICE_TEMPLATE_VERSION, resolveInvoiceTemplateName } from "./invoice-template.registry";
import type { PosReceiptWidth } from "./invoice-template.types";
import {
  buildStandaloneA4Html,
  detectPosReceiptFromDom,
  escapeHtml,
} from "./invoice-html.utils";

export { buildStandaloneA4Html, detectPosReceiptFromDom, escapeHtml };

export type PdfDocumentType = "sales_invoice" | "purchase_invoice" | "quotation";

export interface DownloadDocumentPdfParams {
  documentType: PdfDocumentType;
  documentId: string;
  documentNumber: string;
  templateName?: string;
  templateVersion?: string;
  posWidth?: PosReceiptWidth;
}

export function printDocumentA4(title?: string): void {
  if (typeof window === "undefined") return;
  const previousTitle = document.title;
  if (title) document.title = title;

  const printEl = document.querySelector(".print-area");
  const { isPos, posWidth } = detectPosReceiptFromDom(printEl);
  let tempStyleEl: HTMLStyleElement | null = null;
  if (isPos) {
    const receiptMm = posWidth === "58mm" ? "58mm" : "80mm";
    tempStyleEl = document.createElement("style");
    tempStyleEl.setAttribute("data-pos-print-override", "true");
    tempStyleEl.textContent = `@page { size: ${receiptMm} auto; margin: 2mm; } @media print { .print-area { max-width: ${receiptMm} !important; margin: 0 auto !important; } }`;
    document.head.appendChild(tempStyleEl);
  }

  const cleanup = () => {
    if (tempStyleEl && tempStyleEl.parentNode) {
      tempStyleEl.parentNode.removeChild(tempStyleEl);
      tempStyleEl = null;
    }
    if (title) {
      document.title = previousTitle;
    }
  };

  window.addEventListener("afterprint", cleanup, { once: true });
  try {
    window.print();
  } finally {
    setTimeout(cleanup, 1000);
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
  const domPos = detectPosReceiptFromDom(printEl);
  const isPos = resolvedTemplate === "pos-thermal-receipt" || domPos.isPos;
  const posWidth: PosReceiptWidth = params.posWidth || domPos.posWidth;
  const html = buildStandaloneA4Html(printEl.innerHTML, safeDocNumber, isPos, posWidth);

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
