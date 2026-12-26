import { Link, useLoaderData, useParams } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { BackButton } from "@/components/shared";
import { EntityAuditButton } from "@/features/audit/components/EntityAuditDialog";
import { ArrowLeft, Printer, Download, Loader2, Share2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useCompanyBranding } from "@/features/settings";
import { purchaseService } from "@/features/finance/services/purchase.service";
import type { PurchaseOrderDto } from "@/types/purchase.types";
import { PurchaseOrderDocumentCard } from "./PurchaseOrderDocumentCard";
import { DispatchAttachmentViewer } from "@/features/media/components/DispatchAttachmentCard";
import {
  ShareDocumentDialog,
  downloadDocumentPdf,
  mapPurchaseOrderToTemplateData,
  printDocumentA4,
} from "@/features/invoice-templates";

const deliveryToneMap: Record<string, StatusTone> = {
  Draft: "info",
  Placed: "warning",
  Pending: "warning",
  Completed: "success",
  Received: "success",
  Cancelled: "destructive",
};

export function PurchaseOrderDetailPage() {
  const loaderData = useLoaderData({ strict: false }) as { poId?: string } | undefined;
  const params = useParams({ strict: false }) as { id?: string } | undefined;
  const poId = loaderData?.poId || params?.id || "";
  const { branding } = useCompanyBranding();

  const [po, setPo] = useState<PurchaseOrderDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadPO() {
      setLoading(true);
      try {
        const found = await purchaseService.getById(poId);
        if (isMounted) {
          setPo(found || null);
        }
      } catch (err) {
        console.warn("Failed to load purchase order:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (poId) {
      loadPO();
    } else {
      setLoading(false);
    }
    return () => {
      isMounted = false;
    };
  }, [poId]);

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const handlePrint = () => {
    printDocumentA4(po?.orderNo || po?.code || "Purchase-Invoice");
  };

  const handleDownloadPdf = async () => {
    if (!po || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      await downloadDocumentPdf({
        documentType: "purchase_invoice",
        documentId: po.id,
        documentNumber: po.orderNo || po.code || po.id,
        templateName: branding.purchaseTemplateName || branding.selectedTemplateName,
        templateVersion: branding.selectedTemplateVersion,
      });
      toast.success("Purchase Invoice PDF downloaded.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "PDF generation failed";
      toast.error(`${msg}. Opening browser print dialog instead.`);
      printDocumentA4(po.orderNo || po.code || "Purchase-Invoice");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleShare = () => {
    setShareOpen(true);
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-xs font-medium">Fetching purchase order consignment details...</span>
        </div>
      </AppShell>
    );
  }

  if (!po) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto py-16 text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            No purchase order voucher found for reference <strong>"{poId}"</strong>.
          </p>
          <BackButton fallbackTo="/purchase" variant="outline" label="Return to Purchase & Procurement" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto px-2 sm:px-4 py-3 po-page-container">
        {/* Top Navigation & Action Bar matching View Quotation header */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/20 backdrop-blur-sm p-4 rounded-2xl border shadow-sm no-print">
          <div className="flex items-center gap-3">
            <BackButton fallbackTo="/purchase" title="Back to previous page" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-foreground">View Purchase Order</h1>
                <StatusBadge tone={deliveryToneMap[po.deliveryStatus] ?? "muted"}>
                  {po.deliveryStatus || "Placed"}
                </StatusBadge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage purchase order voucher, line items and consignment status.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DispatchAttachmentViewer
              variant="compact"
              entityType="purchase_invoice_attachment"
              entityId={po.id}
            />

            <EntityAuditButton
              entityType="purchase_order"
              entityId={po.code || po.id}
              entityLabel={po.code || po.id}
            />

            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="gap-1.5 cursor-pointer text-xs font-semibold"
            >
              <Share2 className="h-4 w-4 text-primary" />
              Share
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={isDownloadingPdf}
              onClick={() => void handleDownloadPdf()}
              className="gap-1.5 cursor-pointer text-xs font-semibold"
              title="Download A4 PDF"
            >
              {isDownloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {isDownloadingPdf ? "Generating..." : "Download PDF"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 cursor-pointer text-xs font-semibold"
              title="Print A4 Document"
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>

            {hasPermission("purchase:edit") && (
              <Button
                variant="default"
                size="sm"
                asChild
                className="gap-1.5 cursor-pointer text-xs font-semibold"
              >
                <Link
                  to="/purchase/new"
                  search={{
                    id: po.id,
                    editId: po.id,
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit Order
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Recorded Payments Summary (if any) */}
        {Array.isArray(po.payments) && po.payments.length > 0 && (
          <div className="rounded-xl border bg-card p-4 shadow-xs no-print">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Recorded Payments ({po.payments.length})
              </h2>
              <span className="text-xs font-mono font-semibold text-emerald-600">
                Total Paid: ₹{Number(po.totalPaid ?? po.amountPaid ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="divide-y divide-border/60 text-xs">
              {po.payments.map((pay, idx) => {
                const rawMode = (pay as { paymentMode?: string | { name?: string }; paymentModeName?: string }).paymentMode;
                const modeLabel =
                  (pay as { paymentModeName?: string }).paymentModeName ||
                  (typeof rawMode === "object" && rawMode !== null ? rawMode.name : rawMode) ||
                  "Payment";
                const rawDate = pay.paymentDate;
                const dateLabel =
                  typeof rawDate === "number"
                    ? new Date(rawDate * 1000).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                    : rawDate
                      ? new Date(rawDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                      : "—";
                return (
                  <div key={(pay as { id?: string }).id || idx} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{modeLabel}</span>
                      {pay.referenceNo && (
                        <span className="font-mono text-[11px] text-muted-foreground">Ref: {pay.referenceNo}</span>
                      )}
                      <span className="text-muted-foreground">· {dateLabel}</span>
                    </div>
                    <span className="font-mono font-bold text-foreground">
                      ₹{Number(pay.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PO Printable Document Card */}
        <PurchaseOrderDocumentCard po={po} branding={branding} />
      </div>

      <ShareDocumentDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        documentType="purchase_invoice"
        documentId={po.id}
        documentNumber={po.orderNo || po.code || po.id}
        recipientName={po.supplierName}
        recipientPhone={po.supplierPhone || undefined}
        branding={branding}
        documentData={mapPurchaseOrderToTemplateData(po, branding)}
      />
    </AppShell>
  );
}
