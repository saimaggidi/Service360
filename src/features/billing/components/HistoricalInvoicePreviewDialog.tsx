import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { History, Printer } from "lucide-react";
import { useCompanyBranding } from "@/features/settings";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
  resolveTemplateForKind,
} from "@/features/invoice-templates";
import type { InvoiceTemplateData } from "@/features/invoice-templates/invoice-template.types";
import { formatDisplayDate } from "@/lib/date-utils";

export interface HistoricalInvoiceRecord {
  invoiceId: string;
  invoiceNumber: string;
  externalRef?: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  customerGstin?: string | null;
  invoiceDate?: number | null;
  subtotal: number;
  discountAmount?: number;
  taxAmount: number;
  grandTotal: number;
  amountPaid?: number;
  balanceDue?: number;
  notes?: string | null;
  historicalLineItems?: Array<{
    name: string;
    hsn?: string;
    quantity: number;
    unitPrice: number;
    discountAmount?: number;
    taxableAmount: number;
    gstRate: number;
    taxAmount: number;
    lineTotal: number;
  }> | null;
}

export function extractOriginalInvoiceNumber(inv: HistoricalInvoiceRecord): string {
  // externalRef format: "INV:<OriginalInvoiceNo>:<YYYY-MM-DD>"
  if (inv.externalRef && inv.externalRef.startsWith("INV:")) {
    const rest = inv.externalRef.slice(4);
    const lastColon = rest.lastIndexOf(":");
    if (lastColon > 0) return rest.slice(0, lastColon);
    return rest;
  }
  return inv.invoiceNumber;
}

function buildHistoricalTemplateData(inv: HistoricalInvoiceRecord): InvoiceTemplateData {
  const subtotal = Number(inv.subtotal || 0);
  const discountTotal = Number(inv.discountAmount || 0);
  const taxTotal = Number(inv.taxAmount || 0);
  const grandTotal = Number(inv.grandTotal || 0);
  const halfTax = Math.round((taxTotal / 2) * 100) / 100;

  const items =
    Array.isArray(inv.historicalLineItems) && inv.historicalLineItems.length > 0
      ? inv.historicalLineItems.map((it, idx) => ({
          id: `hist-${inv.invoiceId}-${idx}`,
          name: it.name || "Historical Item",
          hsn: it.hsn || "",
          itemType: "product",
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice || 0),
          discountAmount: Number(it.discountAmount || 0),
          gstRate: Number(it.gstRate || 0),
          taxableAmount: Number(it.taxableAmount || 0),
          taxAmount: Number(it.taxAmount || 0),
          lineTotal: Number(it.lineTotal || 0),
        }))
      : [
          {
            id: `hist-${inv.invoiceId}-summary`,
            name: inv.notes || "Historical Invoice Summary",
            hsn: "",
            itemType: "product",
            quantity: 1,
            unitPrice: subtotal,
            discountAmount: discountTotal,
            gstRate: subtotal > 0 && taxTotal > 0 ? Math.round((taxTotal / subtotal) * 100) : 0,
            taxableAmount: subtotal,
            taxAmount: taxTotal,
            lineTotal: grandTotal,
          },
        ];

  return {
    kind: "sales",
    documentTitle: taxTotal > 0 ? "TAX INVOICE" : "INVOICE",
    documentNumber: extractOriginalInvoiceNumber(inv),
    issueDate: inv.invoiceDate ? formatDisplayDate(inv.invoiceDate * 1000) : "—",
    status: "Historical",
    partyLabel: "Bill To",
    party: {
      name: inv.customerName || "Legacy Customer",
      phone: inv.customerPhone || undefined,
      email: inv.customerEmail || undefined,
      address: inv.customerAddress || undefined,
      gstin: inv.customerGstin || undefined,
    },
    items,
    subtotal,
    discountTotal,
    taxableAmount: Math.max(0, subtotal - discountTotal),
    cgstAmount: halfTax,
    sgstAmount: Math.round((taxTotal - halfTax) * 100) / 100,
    igstAmount: 0,
    taxTotal,
    grandTotal,
    paidAmount: grandTotal,
    balanceDue: 0,
    notes: inv.notes || undefined,
  };
}

interface HistoricalInvoicePreviewDialogProps {
  invoice: HistoricalInvoiceRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HistoricalInvoicePreviewDialog({
  invoice,
  open,
  onOpenChange,
}: HistoricalInvoicePreviewDialogProps) {
  const { branding } = useCompanyBranding();

  if (!invoice) return null;

  const templateName = resolveTemplateForKind(branding, "sales");
  const isPosReceipt = templateName === "pos-thermal-receipt";
  const data = buildHistoricalTemplateData(invoice);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-5xl max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-5 py-3.5 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <History className="h-4 w-4 text-primary shrink-0" />
            <div className="min-w-0">
              <DialogTitle className="text-sm font-semibold truncate">
                Invoice {data.documentNumber}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Rendered using default template ({templateName})
              </DialogDescription>
            </div>
            <Badge variant="secondary" className="text-[10px] shrink-0">
              Read-Only Archive
            </Badge>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.print()}
            className="cursor-pointer shrink-0 mr-6"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            Print
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto bg-muted/40 p-4 sm:p-6 print-area">
          <ScaledA4Preview isPosReceipt={isPosReceipt}>
            <InvoiceTemplateRenderer
              templateName={templateName}
              data={data}
              branding={branding}
              posWidth={branding.posPaperWidth || "80mm"}
            />
          </ScaledA4Preview>
        </div>
      </DialogContent>
    </Dialog>
  );
}
