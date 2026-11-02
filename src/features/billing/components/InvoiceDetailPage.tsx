import { Link, useLoaderData, useParams } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { ArrowLeft, Printer, Loader2, Share2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useCompanyBranding } from "@/features/settings";
import { salesService } from "@/features/sales/services/sales.service";
import type { SalesOrderDetailDto } from "@/types/sales.types";
import { SalesInvoiceDocumentCard } from "./SalesInvoiceDocumentCard";

const toneMap: Record<string, StatusTone> = {
  Completed: "success",
  Draft: "info",
  Paid: "success",
  Partial: "warning",
  Overdue: "destructive",
  Cancelled: "destructive",
};

export function InvoiceDetailPage() {
  const loaderData = useLoaderData({ strict: false }) as { invoiceId?: string } | undefined;
  const params = useParams({ strict: false }) as { id?: string } | undefined;
  const invoiceId = loaderData?.invoiceId || params?.id || "";
  const { branding } = useCompanyBranding();

  const [order, setOrder] = useState<SalesOrderDetailDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadInvoice() {
      setLoading(true);
      try {
        const found = await salesService.getOrderById(invoiceId);
        if (isMounted) {
          setOrder(found);
        }
      } catch (err) {
        console.warn("Failed to load invoice:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (invoiceId) {
      loadInvoice();
    } else {
      setLoading(false);
    }
    return () => {
      isMounted = false;
    };
  }, [invoiceId]);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (typeof window !== "undefined") {
      try {
        if (navigator.share) {
          await navigator.share({
            title: `Tax Invoice ${order?.code || order?.id}`,
            url: window.location.href,
          });
          return;
        }
      } catch {
        // Fall back to clipboard
      }
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Invoice link copied to clipboard!");
      } catch {
        toast.info(`Invoice: ${order?.code || order?.id}`);
      }
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-xs font-medium">Fetching sales order & invoice statement...</span>
        </div>
      </AppShell>
    );
  }

  if (!order) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto py-16 text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            No sales invoice record found for ID / reference <strong>"{invoiceId}"</strong>.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/billing">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Return to Invoices List
            </Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {/* Optimized Print Stylesheet formatted for single-page A4 standard printing */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 6mm;
          }
          header,
          nav,
          footer,
          aside,
          .no-print,
          [data-sidebar],
          [data-slot="sidebar"],
          [data-sidebar-inset] > header,
          [role="region"][aria-label*="Notifications"],
          .sonner-toaster {
            display: none !important;
          }
          [data-sidebar-provider],
          [data-sidebar-inset],
          #root,
          main,
          .invoice-page-container {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          .print-area {
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 278mm !important;
            height: 278mm !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #0f172a !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
            box-sizing: border-box !important;
          }
        }
      `}</style>

      <div className="flex flex-col gap-6 max-w-4xl mx-auto px-2 sm:px-4 py-3 invoice-page-container">
        {/* Top Navigation & Action Bar matching View Quotation header */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/20 backdrop-blur-sm p-4 rounded-2xl border shadow-sm no-print">
          <div className="flex items-center gap-3">
            <Link
              to="/billing"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
              title="Back to Invoices"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-foreground">View Sales Invoice</h1>
                <StatusBadge tone={toneMap[order.status] ?? "muted"}>
                  {order.status || "Completed"}
                </StatusBadge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage GST tax invoice details, line items and billing terms.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              onClick={handlePrint}
              className="gap-1.5 cursor-pointer text-xs font-semibold"
              title="Print or Save as PDF"
            >
              <Printer className="h-4 w-4" />
              Print / PDF
            </Button>

            <Button
              variant="default"
              size="sm"
              asChild
              className="gap-1.5 cursor-pointer text-xs font-semibold"
            >
              <Link
                to="/billing/new"
                search={{
                  id: order.id,
                  editId: order.id,
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit Invoice
              </Link>
            </Button>
          </div>
        </div>

        {/* Invoice Printable Document Card */}
        <SalesInvoiceDocumentCard order={order} branding={branding} />
      </div>
    </AppShell>
  );
}
