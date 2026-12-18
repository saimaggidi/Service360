import React from "react";
import type { useCompanyBranding } from "@/features/settings";
import type { SalesOrderDetailDto } from "@/types/sales.types";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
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
  const isPosReceipt = templateName === "pos-thermal-receipt";

  return (
    <div className="print-area">
      <ScaledA4Preview isPosReceipt={isPosReceipt}>
        <InvoiceTemplateRenderer
          templateName={templateName}
          data={data}
          branding={branding}
          posWidth={branding.posPaperWidth || "80mm"}
        />
      </ScaledA4Preview>
    </div>
  );
}
