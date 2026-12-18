import React from "react";
import type { useCompanyBranding } from "@/features/settings";
import type { PurchaseOrderDto } from "@/types/purchase.types";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
  mapPurchaseOrderToTemplateData,
  resolveTemplateForKind,
} from "@/features/invoice-templates";

export interface PurchaseOrderDocumentCardProps {
  po: PurchaseOrderDto;
  branding: ReturnType<typeof useCompanyBranding>["branding"];
}

export function PurchaseOrderDocumentCard({ po, branding }: PurchaseOrderDocumentCardProps) {
  const templateName = resolveTemplateForKind(branding, "purchase");
  const data = mapPurchaseOrderToTemplateData(po, branding);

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
