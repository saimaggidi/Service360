import { apiClient } from "@/services/api/api-client";
import type { CompanyBranding } from "@/types/branding.types";
import {
  buildStandaloneA4Html,
  detectPosReceiptFromDom,
  type PdfDocumentType,
} from "./invoice-pdf.utils";
import {
  DEFAULT_INVOICE_TEMPLATE_VERSION,
  resolveInvoiceTemplateName,
  resolveTemplateForKind,
} from "./invoice-template.registry";
import type { InvoiceTemplateData, InvoiceTemplateDocumentKind } from "./invoice-template.types";

export interface ShareTokenItem {
  tokenId: string;
  documentType: PdfDocumentType;
  documentId: string;
  snapshotId: string;
  expiresAt: number;
  revokedAt: number | null;
  createdDate: number;
  isActive: boolean;
}

export interface CreateShareLinkResult {
  tokenId: string;
  token: string;
  publicUrl: string;
  snapshotId: string;
  snapshotVersion: number;
  expiresAt: number;
}

export const invoiceShareService = {
  async createShareLink(params: {
    documentType: PdfDocumentType;
    documentId: string;
    documentNumber: string;
    branding: CompanyBranding;
    documentData: InvoiceTemplateData;
    templateName?: string;
    expiresInDays?: number;
  }): Promise<CreateShareLinkResult> {
    const printEl = typeof document !== "undefined" ? document.querySelector(".print-area") : null;
    if (!printEl) {
      throw new Error("Printable document view is not ready yet.");
    }
    const safeTitle = (params.documentNumber || params.documentId).replace(/[^a-zA-Z0-9._-]/g, "_");
    const kind: InvoiceTemplateDocumentKind =
      params.documentData.kind ||
      (params.documentType === "purchase_invoice"
        ? "purchase"
        : params.documentType === "quotation"
          ? "quotation"
          : "sales");
    const templateName = params.templateName
      ? resolveInvoiceTemplateName(params.templateName)
      : resolveTemplateForKind(params.branding, kind);
    const domPos = detectPosReceiptFromDom(printEl);
    const isPos = templateName === "pos-thermal-receipt" || domPos.isPos;
    const html = buildStandaloneA4Html(
      printEl.innerHTML,
      safeTitle,
      isPos,
      params.branding.posPaperWidth || domPos.posWidth
    );
    const templateVersion = params.branding.selectedTemplateVersion || DEFAULT_INVOICE_TEMPLATE_VERSION;

    const res = await apiClient.post<{ success: boolean; data: CreateShareLinkResult }>(
      "/api/documents/share",
      {
        documentType: params.documentType,
        documentId: params.documentId,
        documentNumber: params.documentNumber,
        templateName,
        templateVersion,
        brandingSnapshot: params.branding,
        documentData: params.documentData,
        html,
        expiresInDays: params.expiresInDays ?? 7,
      }
    );
    return res.data;
  },

  async listShareLinks(
    documentType: PdfDocumentType,
    documentId: string
  ): Promise<ShareTokenItem[]> {
    const res = await apiClient.get<{ success: boolean; data: ShareTokenItem[] }>(
      `/api/documents/share/${documentType}/${encodeURIComponent(documentId)}`
    );
    return Array.isArray(res?.data) ? res.data : [];
  },

  async revokeShareLink(tokenId: string): Promise<void> {
    await apiClient.delete(`/api/documents/share/${encodeURIComponent(tokenId)}`);
  },
};
