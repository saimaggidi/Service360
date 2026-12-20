import React from "react";
import type { useCompanyBranding } from "@/features/settings";
import type { QuotationDetailData } from "./QuotationDetailPage";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
  mapQuotationToTemplateData,
  resolveTemplateForKind,
} from "@/features/invoice-templates";

export interface QuotationDocumentCardProps {
  quote: QuotationDetailData;
  branding: ReturnType<typeof useCompanyBranding>["branding"];
  subtotal: number;
  totalGst: number;
  isGstExcluded: boolean;
  isInterState: boolean;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
}

export function QuotationDocumentCard({
  quote,
  branding,
  subtotal,
  totalGst,
  isInterState,
  cgstAmount,
  sgstAmount,
  igstAmount,
  grandTotal,
}: QuotationDocumentCardProps) {
  const templateName = resolveTemplateForKind(branding, "quotation");
  const data = mapQuotationToTemplateData(
    {
      quote,
      subtotal,
      totalGst,
      isInterState,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal,
    },
    branding
  );

  return (
    <div className="print-area">
      <ScaledA4Preview>
        <InvoiceTemplateRenderer
          templateName={templateName}
          data={data}
          branding={branding}
        />
      </ScaledA4Preview>
    </div>
  );
}
