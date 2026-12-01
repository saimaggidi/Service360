import React from "react";
import type { useCompanyBranding } from "@/features/settings";
import type { SalesOrderDetailDto } from "@/types/sales.types";
import {
  InvoiceTemplateRenderer,
  mapSalesOrderToTemplateData,
  resolveTemplateForKind,
} from "@/features/invoice-templates";

export interface SalesInvoiceDocumentCardProps {
  order: SalesOrderDetailDto;
  branding: ReturnType<typeof useCompanyBranding>["branding"];
}

export function SalesInvoiceDocumentCard({ order, branding }: SalesInvoiceDocumentCardProps) {
  const templateName = resolveTemplateForKind(branding, "sales");
  const data = mapSalesOrderToTemplateData(order, branding);

  return (
    <div className="print-area">
      <InvoiceTemplateRenderer
        templateName={templateName}
        data={data}
        branding={branding}
        posWidth={branding.posPaperWidth || "80mm"}
      />
    </div>
  );
}
