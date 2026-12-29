import { Link, useLoaderData, useParams } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { EntityAuditButton } from "@/features/audit/components/EntityAuditDialog";
import { BackButton } from "@/components/shared";
import {
  ArrowLeft,
  Printer,
  Download,
  Loader2,
  Share2,
  Pencil,
  RotateCcw,
  Receipt,
  PackageX,
  IndianRupee,
  RefreshCw,
  Wrench,
  Coins,
  CheckCircle2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCompanyBranding } from "@/features/settings";
import { salesService } from "@/features/sales/services/sales.service";
import { unifiedInvoiceService } from "../services/unified-invoice.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { customerSparePartService } from "@/features/customers/services/customer-spare-part.service";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { UnifiedInvoice } from "@/types/invoice.types";
import type { SalesOrderDetailDto, SalesReturnDto, SalesOrderStatus } from "@/types/sales.types";
import { SalesInvoiceDocumentCard } from "./SalesInvoiceDocumentCard";
import { DispatchAttachmentViewer } from "@/features/media/components/DispatchAttachmentCard";
import { InvoicePaymentHistoryDrawer } from "@/features/finance/components/InvoicePaymentHistoryDrawer";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
  ShareDocumentDialog,
  downloadDocumentPdf,
  mapSalesOrderToTemplateData,
  mapServiceRequestToTemplateData,
  parseGstRate,
  printDocumentA4,
  resolveTemplateForKind,
  type ServiceReplacedSpare,
} from "@/features/invoice-templates";

const toneMap: Record<string, StatusTone> = {
  Completed: "success",
  Draft: "info",
  Paid: "success",
  Partial: "warning",
  Overdue: "destructive",
  Cancelled: "destructive",
};

const resolutionStyleMap: Record<
  string,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Refund: {
    label: "Refund",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
    icon: IndianRupee,
  },
  Replacement: {
    label: "Replacement",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
    icon: RefreshCw,
  },
  Repair: {
    label: "Repair",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
    icon: Wrench,
  },
  "Store Credit": {
    label: "Store Credit",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800",
    icon: Coins,
  },
};

function getConditionBadge(cond: string) {
  switch (cond?.toLowerCase()) {
    case "brand new":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
          Brand New
        </span>
      );
    case "good condition":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300">
          Good Condition
        </span>
      );
    case "defective":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300">
          Defective
        </span>
      );
    case "damaged":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300">
          Damaged
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-muted border">
          {cond || "Standard"}
        </span>
      );
  }
}

export function InvoiceDetailPage() {
  const loaderData = useLoaderData({ strict: false }) as { invoiceId?: string } | undefined;
  const params = useParams({ strict: false }) as { id?: string } | undefined;
  const invoiceId = loaderData?.invoiceId || params?.id || "";
  const { branding } = useCompanyBranding();

  const [order, setOrder] = useState<SalesOrderDetailDto | null>(null);
  const [serviceInvoiceCtx, setServiceInvoiceCtx] = useState<{
    serviceRequest: CustomerServiceRequest;
    linkedInvoice: UnifiedInvoice;
    spareParts: ServiceReplacedSpare[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("invoice");
  const [receiptsOpen, setReceiptsOpen] = useState(false);
  const [linkedInvoiceId, setLinkedInvoiceId] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("tab") === "returns") {
        setActiveTab("returns");
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadInvoice() {
      setLoading(true);
      try {
        let found = await salesService.getOrderById(invoiceId);

        if (found) {
          try {
            const linkedInvoices = await unifiedInvoiceService.getInvoices({
              search: found.code || invoiceId,
            });
            const matchedLinked = linkedInvoices.find(
              (i) =>
                i.sourceId === found?.id ||
                i.invoiceNumber === found?.code ||
                i.invoiceNumber === invoiceId
            );
            if (matchedLinked) {
              if (matchedLinked.id && isMounted) {
                setLinkedInvoiceId(matchedLinked.id);
              }
              const livePaid = Math.max(0, Number(matchedLinked.amountPaid ?? found.amountPaid ?? 0));
              const originalTotal = Number(found.grandTotal || matchedLinked.grandTotal || 0);
              const liveBalance = Math.max(
                0,
                Number(
                  matchedLinked.balanceDue !== undefined && matchedLinked.balanceDue !== null
                    ? matchedLinked.balanceDue
                    : originalTotal - livePaid
                )
              );
              found = {
                ...found,
                amountPaid: livePaid,
                balanceDue: liveBalance,
                ...(matchedLinked.dueDate
                  ? { dueDate: matchedLinked.dueDate }
                  : {}),
              } as SalesOrderDetailDto;
            }
          } catch {
            // Non-blocking enrichment for live payment summary and dueDate
          }
        }

        // Fallback 1: Resolve unified invoice if not in sales_orders
        if (!found) {
          try {
            const invoices = await unifiedInvoiceService.getInvoices({ search: invoiceId });
            const matchedInv = invoices.find(
              (i) => i.invoiceNumber === invoiceId || i.id === invoiceId || (i as { invoiceId?: string }).invoiceId === invoiceId
            );
            if (matchedInv) {
              if (matchedInv.id && isMounted) {
                setLinkedInvoiceId(matchedInv.id);
              }
              if (
                matchedInv.sourceType === "service_booking" &&
                matchedInv.sourceId
              ) {
                try {
                  const sr = await customerServiceRequestService.getById(matchedInv.sourceId);
                  if (sr && isMounted) {
                    const defaultGst = parseGstRate(branding.defaultGstRate, 18);
                    const spareList = sr.customerId
                      ? await customerSparePartService.listByCustomer(sr.customerId).catch(() => [])
                      : [];
                    const mappedSpares: ServiceReplacedSpare[] = spareList
                      .filter((sp) => sp.serviceRequestId === sr.serviceRequestId)
                      .map((sp, idx) => {
                        const qty = Math.max(1, Number(sp.quantity || 1));
                        const price = Number(sp.unitPrice ?? sp.salePrice ?? 0);
                        return {
                          id: String(sp.customerSparePartId || sp.id || `sp-${idx}`),
                          name: String(sp.partName || "Spare Part"),
                          quantity: qty,
                          unitPrice: price,
                          gstRate: defaultGst,
                          lineTotal:
                            sp.totalPrice !== undefined && sp.totalPrice !== null
                              ? Number(sp.totalPrice)
                              : price * qty,
                        };
                      });
                    setServiceInvoiceCtx({
                      serviceRequest: sr,
                      linkedInvoice: matchedInv,
                      spareParts: mappedSpares,
                    });
                  }
                } catch {
                  // Non-blocking fallback to SalesInvoiceDocumentCard
                }
              }

              const effTotal = Number(matchedInv.grandTotal || 0);
              const effPaid = Number(matchedInv.amountPaid || 0);
              const balanceDue = Number(matchedInv.balanceDue ?? Math.max(0, effTotal - effPaid));
              const subtotal = Number(matchedInv.subtotal || (effTotal > 0 ? Math.round(effTotal / 1.18) : 0));
              const taxAmount = Number(matchedInv.taxAmount || (effTotal - subtotal));
              const discountAmount = Number(matchedInv.discountAmount || 0);
              const orderDateSec = typeof matchedInv.invoiceDate === "number"
                ? matchedInv.invoiceDate
                : Math.floor(new Date(matchedInv.invoiceDate).getTime() / 1000);

              found = {
                id: matchedInv.id || invoiceId,
                code: matchedInv.invoiceNumber || invoiceId,
                customerId: matchedInv.customerId || null,
                customerName: matchedInv.customerName || "Customer",
                customerPhone: matchedInv.customerPhone || null,
                customerEmail: matchedInv.customerEmail || null,
                customerAddress: matchedInv.customerAddress || null,
                customerGstin: null,
                orderDate: isNaN(orderDateSec) ? Math.floor(Date.now() / 1000) : orderDateSec,
                taxableAmount: subtotal,
                taxAmount,
                otherCharges: 0,
                grandTotal: effTotal,
                amountPaid: effPaid,
                balanceDue,
                grossAmount: subtotal + discountAmount,
                discountAmount,
                cgstAmount: Math.round(taxAmount / 2),
                sgstAmount: Math.round(taxAmount / 2),
                status: "Completed" as SalesOrderStatus,
                completedAt: balanceDue <= 0 ? orderDateSec : null,
                itemsCount: 1,
                createdAt: orderDateSec,
                items: (() => {
                  let cleanNote: string | null = matchedInv.notes || null;
                  let rawItemText = matchedInv.notes || "";
                  if (rawItemText && (rawItemText.trim().startsWith("{") || rawItemText.trim().startsWith("["))) {
                    try {
                      const parsed = JSON.parse(rawItemText) as { items?: string; remark?: string };
                      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                        rawItemText = parsed.items || parsed.remark || "";
                        cleanNote = parsed.remark || null;
                      }
                    } catch {
                      // keep raw text
                    }
                  }
                  const cleanItemName =
                    rawItemText
                      .split(/\s*,\s*(?=[A-Za-z])/)
                      .map((part) =>
                        part
                          .replace(/\s*\(x\d+\)\s*(?:@\s*₹?[\d,]+(?:\.\d+)?)?\s*$/i, "")
                          .replace(/\s*@\s*₹?[\d,]+(?:\.\d+)?\s*$/i, "")
                          .trim()
                      )
                      .filter(Boolean)
                      .join(", ") || "Product & Service Charges";
                  void cleanNote;
                  return [
                    {
                      itemType: "product",
                      itemName: cleanItemName,
                      sku: matchedInv.invoiceNumber || invoiceId,
                      hsn: "8421",
                      quantity: 1,
                      unitPrice: subtotal,
                      unitMrp: subtotal + discountAmount,
                      discountAmount,
                      gstRate: subtotal > 0 && taxAmount > 0 ? Math.round((taxAmount / subtotal) * 100) : 18,
                      taxableAmount: subtotal,
                      taxAmount,
                      lineTotal: effTotal,
                    },
                  ];
                })(),
                notes: (() => {
                  const raw = matchedInv.notes || "";
                  if (raw.trim().startsWith("{")) {
                    try {
                      const parsed = JSON.parse(raw) as { remark?: string };
                      return parsed?.remark || null;
                    } catch {
                      return raw;
                    }
                  }
                  return matchedInv.notes || null;
                })(),
              };
            }
          } catch (fallbackErr: unknown) {
            console.warn(
              "[InvoiceDetailPage] Unified invoice fallback lookup failed:",
              fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr)
            );
          }
        }

        // Fallback 2: Resolve AMC contract if not in sales_orders
        if (!found) {
          try {
            const amcRes = await amcContractService.listContracts({ search: invoiceId });
            const matchedAmc = (amcRes.items || []).find(
              (c: CustomerAmcContractItem) =>
                c.contractNumber === invoiceId ||
                c.invoiceNumber === invoiceId ||
                c.amcContractId === invoiceId ||
                `INV-${c.contractNumber}` === invoiceId
            );
            if (matchedAmc) {
              const effTotal = Number(matchedAmc.grandTotal || 0);
              const effPaid = Number(matchedAmc.amountPaid || 0);
              const balanceDue = Number(matchedAmc.balanceDue ?? Math.max(0, effTotal - effPaid));
              const basePrice = Number(matchedAmc.basePrice || (effTotal > 0 ? Math.round(effTotal / 1.18) : 0));
              const taxAmount = Number(matchedAmc.taxAmount || (effTotal - basePrice));
              const discountAmount = Number(matchedAmc.discountAmount || 0);
              const orderDateSec = matchedAmc.startDate
                ? Math.floor(new Date(matchedAmc.startDate).getTime() / 1000)
                : Math.floor(Date.now() / 1000);

              found = {
                id: matchedAmc.invoiceNumber || matchedAmc.contractNumber,
                code: matchedAmc.invoiceNumber || matchedAmc.contractNumber,
                customerId: matchedAmc.customerId,
                customerName: matchedAmc.customerName || "Customer",
                customerPhone: matchedAmc.customerPhone || null,
                customerEmail: null,
                customerAddress: matchedAmc.customerAddress || null,
                customerGstin: null,
                orderDate: isNaN(orderDateSec) ? Math.floor(Date.now() / 1000) : orderDateSec,
                taxableAmount: basePrice,
                taxAmount,
                otherCharges: 0,
                grandTotal: effTotal,
                amountPaid: effPaid,
                balanceDue,
                grossAmount: basePrice + discountAmount,
                discountAmount,
                cgstAmount: Math.round(taxAmount / 2),
                sgstAmount: Math.round(taxAmount / 2),
                status: "Completed" as SalesOrderStatus,
                completedAt: balanceDue <= 0 ? orderDateSec : null,
                itemsCount: 1,
                createdAt: matchedAmc.createdDate ? Math.floor(matchedAmc.createdDate / 1000) : orderDateSec,
                items: [
                  {
                    itemType: "service",
                    itemName: `${matchedAmc.planName || "Annual Maintenance Contract"} — ${matchedAmc.productName || "Equipment Coverage"} (${matchedAmc.contractNumber})`,
                    sku: matchedAmc.contractNumber,
                    hsn: "9987",
                    quantity: 1,
                    unitPrice: basePrice,
                    unitMrp: basePrice + discountAmount,
                    discountAmount,
                    gstRate: basePrice > 0 && taxAmount > 0 ? Math.round((taxAmount / basePrice) * 100) : 18,
                    taxableAmount: basePrice,
                    taxAmount,
                    lineTotal: effTotal,
                  },
                ],
                notes: matchedAmc.notes || `Annual Maintenance Contract: ${matchedAmc.contractNumber} (${matchedAmc.totalVisits || 4} Visits Entitlement)`,
              };
            }
          } catch (amcErr: unknown) {
            console.warn(
              "[InvoiceDetailPage] AMC fallback lookup failed:",
              amcErr instanceof Error ? amcErr.message : String(amcErr)
            );
          }
        }

        if (isMounted) {
          setOrder(found);
        }
      } catch (err: unknown) {
        console.warn("Failed to load invoice:", err instanceof Error ? err.message : String(err));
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

  const returns: SalesReturnDto[] = useMemo(() => order?.returns ?? [], [order?.returns]);
  const hasReturns = returns.length > 0;

  const totalReturnedItems = useMemo(() => {
    return returns.reduce((acc: number, ret: SalesReturnDto) => {
      const batchQty = ret.items?.reduce((iAcc: number, item) => iAcc + Number(item.quantity || 0), 0) ?? 0;
      return acc + batchQty;
    }, 0);
  }, [returns]);

  const totalReturnedAmount = useMemo(() => {
    return returns.reduce((acc: number, ret: SalesReturnDto) => acc + Number(ret.totalReturnAmount || 0), 0);
  }, [returns]);

  const restockedCount = useMemo(() => {
    return returns.reduce((acc: number, ret: SalesReturnDto) => {
      const restocked = ret.items?.filter((it) => it.inventoryRestocked)?.length ?? 0;
      return acc + restocked;
    }, 0);
  }, [returns]);

  const hasRemainingReturnable = useMemo(() => {
    if (!order?.items) return false;
    return order.items.some((it) => {
      const returned = it.returnedQuantity ?? 0;
      return it.quantity > returned;
    });
  }, [order?.items]);

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const handlePrint = () => {
    const title = order?.code || "Tax-Invoice";
    if (activeTab !== "invoice") {
      setActiveTab("invoice");
      setTimeout(() => {
        printDocumentA4(title);
      }, 150);
    } else {
      printDocumentA4(title);
    }
  };

  const handleDownloadPdf = async () => {
    if (!order || isDownloadingPdf) return;
    if (activeTab !== "invoice") {
      setActiveTab("invoice");
      await new Promise((r) => setTimeout(r, 150));
    }
    setIsDownloadingPdf(true);
    try {
      const isSvcInv = Boolean(serviceInvoiceCtx);
      await downloadDocumentPdf({
        documentType: "sales_invoice",
        documentId: order.id,
        documentNumber: order.code || order.id,
        templateName: isSvcInv
          ? resolveTemplateForKind(branding, "service_maintenance")
          : branding.salesTemplateName || branding.selectedTemplateName,
        templateVersion: branding.selectedTemplateVersion,
        posWidth: branding.posPaperWidth || "80mm",
      });
      toast.success("Invoice PDF downloaded.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "PDF generation failed";
      toast.error(`${msg}. Opening browser print dialog instead.`);
      printDocumentA4(order.code || "Tax-Invoice");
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
          <BackButton fallbackTo="/billing" variant="outline" label="Return to Invoices List" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto px-2 sm:px-4 py-3 invoice-page-container">
        {/* Top Navigation & Action Bar matching View Quotation header */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/20 backdrop-blur-sm p-4 rounded-2xl border shadow-sm no-print">
          <div className="flex items-center gap-3">
            <BackButton fallbackTo="/billing" title="Back to previous page" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-foreground">View Sales Invoice</h1>
                <StatusBadge tone={toneMap[order.status] ?? "muted"}>
                  {order.status || "Completed"}
                </StatusBadge>
                {((order as SalesOrderDetailDto & { customerSegment?: string | null }).customerSegment === "B2B" ||
                  Boolean(order.customerGstin?.trim())) && (
                  <span className="inline-flex items-center rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                    B2B
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage GST tax invoice details, line items and billing terms.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DispatchAttachmentViewer
              variant="compact"
              entityType="sales_invoice_attachment"
              entityId={order.id}
              fallbackEntityType="customer_product_attachment"
              fallbackEntityId={order.id}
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

            <EntityAuditButton
              entityType="invoice"
              entityId={order.code || order.id}
              entityLabel={order.code || order.id}
            />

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

            <Button
              variant="outline"
              size="sm"
              onClick={() => setReceiptsOpen(true)}
              className="gap-1.5 cursor-pointer text-xs font-semibold"
              title="View Payment Receipts"
            >
              <Receipt className="h-4 w-4 text-primary" />
              Receipts
            </Button>

            {(hasPermission("billing:edit") || hasPermission("sales:edit")) && (
              <Button
                variant={order.status === "Completed" ? "outline" : "default"}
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
            )}

            {order.status === "Completed" && (hasPermission("billing:edit") || hasPermission("sales:edit")) && (
              <Button
                variant="default"
                size="sm"
                asChild
                className="gap-1.5 cursor-pointer text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              >
                <Link
                  to="/billing/$id/return"
                  params={{ id: order.code || order.id }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Return Products
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Tabbed Layout when Product Return History exists */}
        {hasReturns ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 no-print">
              <TabsList className="grid grid-cols-2 w-full sm:w-auto sm:min-w-[360px]">
                <TabsTrigger
                  value="invoice"
                  className="gap-2 text-xs font-bold rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all"
                >
                  <Receipt className="h-3.5 w-3.5 text-primary" />
                  Tax Invoice
                </TabsTrigger>
                <TabsTrigger
                  value="returns"
                  className="gap-2 text-xs font-bold rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
                  Product Return History
                  <Badge
                    variant="secondary"
                    className="ml-1 px-1.5 py-0 text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  >
                    {returns.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {totalReturnedItems} {totalReturnedItems === 1 ? "Item" : "Items"} Returned
                </span>
                <span className="text-muted-foreground/40">•</span>
                <span className="font-mono font-bold text-foreground">
                  Total Reversal: ₹{totalReturnedAmount.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* TAB 1: Tax Invoice Document */}
            <TabsContent value="invoice" className="mt-0 focus-visible:outline-none">
              {serviceInvoiceCtx ? (
                <div className="bg-background rounded-xl border p-2 sm:p-4 shadow-xs">
                  <ScaledA4Preview>
                    <InvoiceTemplateRenderer
                      templateName={resolveTemplateForKind(branding, "service_maintenance")}
                      branding={branding}
                      data={mapServiceRequestToTemplateData(
                        serviceInvoiceCtx.serviceRequest,
                        branding,
                        serviceInvoiceCtx.linkedInvoice,
                        serviceInvoiceCtx.spareParts
                      )}
                    />
                  </ScaledA4Preview>
                </div>
              ) : (
                <SalesInvoiceDocumentCard order={order} branding={branding} />
              )}
            </TabsContent>

            {/* TAB 2: Product Return History */}
            <TabsContent value="returns" className="mt-0 space-y-5 no-print focus-visible:outline-none">
              {/* Summary KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card className="border shadow-2xs">
                  <CardContent className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-semibold uppercase tracking-wider">Return Batches</span>
                      <RotateCcw className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="text-xl font-black font-mono text-foreground">
                      {returns.length}
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">
                      Processed vouchers
                    </p>
                  </CardContent>
                </Card>

                <Card className="border shadow-2xs">
                  <CardContent className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-semibold uppercase tracking-wider">Units Returned</span>
                      <PackageX className="h-4 w-4 text-primary" />
                    </div>
                    <div className="text-xl font-black font-mono text-foreground">
                      {totalReturnedItems}
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">
                      Total items received
                    </p>
                  </CardContent>
                </Card>

                <Card className="border shadow-2xs">
                  <CardContent className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-semibold uppercase tracking-wider">Refund / Credit</span>
                      <IndianRupee className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                      ₹{totalReturnedAmount.toLocaleString("en-IN")}
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">
                      Inclusive of GST
                    </p>
                  </CardContent>
                </Card>

                <Card className="border shadow-2xs">
                  <CardContent className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-semibold uppercase tracking-wider">Restocked Units</span>
                      <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="text-xl font-black font-mono text-foreground">
                      {restockedCount}
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">
                      Restored to warehouse
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Itemized Return Batches */}
              <div className="space-y-4">
                {returns.map((ret) => {
                  const resConfig = resolutionStyleMap[ret.resolution] || {
                    label: ret.resolution,
                    badgeClass: "bg-muted text-foreground border-border",
                    icon: RotateCcw,
                  };
                  const ResIcon = resConfig.icon;

                  return (
                    <Card key={ret.id} className="border shadow-sm overflow-hidden">
                      <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono font-bold text-sm text-foreground">
                              {ret.code}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                                resConfig.badgeClass
                              )}
                            >
                              <ResIcon className="h-3 w-3" />
                              {resConfig.label}
                            </span>
                            <Badge variant="outline" className="text-[11px] font-mono gap-1">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              {formatDisplayDate(ret.returnDate)}
                            </Badge>
                            {ret.refundReference && (
                              <Badge variant="secondary" className="text-[10.5px] font-mono">
                                Ref: {ret.refundReference}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Return Total:</span>
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-base">
                              ₹{Number(ret.totalReturnAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-muted/40 text-[10.5px] uppercase font-bold text-muted-foreground border-b">
                              <tr>
                                <th className="py-2.5 px-3 w-10 text-center">#</th>
                                <th className="py-2.5 px-3">Returned Product / Item</th>
                                <th className="py-2.5 px-2 text-center w-20">Return Qty</th>
                                <th className="py-2.5 px-2 text-center w-32">Condition</th>
                                <th className="py-2.5 px-3 min-w-[140px]">Reason</th>
                                <th className="py-2.5 px-2 text-center w-32">Inventory Action</th>
                                <th className="py-2.5 px-3 text-right w-28">Unit Price</th>
                                <th className="py-2.5 px-3 text-right w-28">Total Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {ret.items.map((it, idx) => (
                                <tr key={it.id} className="hover:bg-muted/20">
                                  <td className="py-2.5 px-3 text-center text-muted-foreground font-mono text-[11px]">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <span className="font-semibold text-foreground block">{it.itemName}</span>
                                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                      {it.sku && (
                                        <span className="text-[10px] font-mono text-muted-foreground">
                                          SKU: {it.sku}
                                        </span>
                                      )}
                                      {it.hsn && (
                                        <span className="text-[10px] font-mono text-muted-foreground">
                                          HSN: {it.hsn}
                                        </span>
                                      )}
                                      {it.serialNumber && (
                                        <span className="text-[10px] font-mono bg-muted px-1.5 py-0.2 rounded text-foreground border">
                                          SN: {it.serialNumber}
                                        </span>
                                      )}
                                    </div>
                                    {it.inspectionRemarks && (
                                      <p className="text-[11px] text-muted-foreground italic mt-1 bg-muted/30 px-2 py-0.5 rounded border-l-2 border-primary/40">
                                        &ldquo;{it.inspectionRemarks}&rdquo;
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-2 text-center font-bold font-mono text-sm">
                                    {it.quantity}
                                  </td>
                                  <td className="py-2.5 px-2 text-center">
                                    {getConditionBadge(it.productCondition)}
                                  </td>
                                  <td className="py-2.5 px-3 text-muted-foreground text-xs">
                                    {it.returnReason}
                                  </td>
                                  <td className="py-2.5 px-2 text-center">
                                    {it.inventoryRestocked ? (
                                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Restocked in Stock
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
                                        <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                                        Quarantine / Scrap
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                                    <div>₹{Number(it.unitPrice || 0).toLocaleString("en-IN")}</div>
                                    {Number(it.gstRate || 0) > 0 && (
                                      <span className="text-[10px] text-muted-foreground/70">
                                        +{it.gstRate}% GST
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">
                                    ₹{Number(it.returnTotal || 0).toLocaleString("en-IN")}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {ret.notes && (
                          <div className="bg-muted/15 p-3 border-t text-xs text-muted-foreground flex items-start gap-2">
                            <span className="font-semibold text-foreground shrink-0">Voucher Notes:</span>
                            <span>{ret.notes}</span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Bottom Action when items still remain returnable */}
              {hasRemainingReturnable && order.status === "Completed" && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-xs">
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold text-foreground block">
                        Remaining items eligible for return
                      </span>
                      <span className="text-muted-foreground">
                        Some products from this invoice have unreturned quantities that can still be processed.
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="default"
                    size="sm"
                    asChild
                    className="gap-1.5 cursor-pointer text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                  >
                    <Link to="/billing/$id/return" params={{ id: order.code || order.id }}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Process Another Return
                    </Link>
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          /* Normal Single Document View when no returns exist yet */
          <>
            {serviceInvoiceCtx ? (
              <div className="bg-background rounded-xl border p-4 shadow-xs">
                <InvoiceTemplateRenderer
                  templateName={resolveTemplateForKind(branding, "service_maintenance")}
                  branding={branding}
                  data={mapServiceRequestToTemplateData(
                    serviceInvoiceCtx.serviceRequest,
                    branding,
                    serviceInvoiceCtx.linkedInvoice,
                    serviceInvoiceCtx.spareParts
                  )}
                />
              </div>
            ) : (
              <SalesInvoiceDocumentCard order={order} branding={branding} />
            )}

            {order.status === "Completed" && (hasPermission("billing:edit") || hasPermission("sales:edit")) && (
              <div className="border border-dashed rounded-xl p-4 text-center space-y-1 text-muted-foreground no-print bg-muted/10">
                <p className="text-xs font-medium">No product returns processed for this sales invoice.</p>
                <p className="text-[11px] text-muted-foreground/80">
                  Need to return purchased items? Click the &ldquo;Return Products&rdquo; button in the header above.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <ShareDocumentDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        documentType="sales_invoice"
        documentId={order.id}
        documentNumber={order.code || order.id}
        recipientName={order.customerName}
        recipientPhone={order.customerPhone || undefined}
        branding={branding}
        documentData={
          serviceInvoiceCtx
            ? mapServiceRequestToTemplateData(
                serviceInvoiceCtx.serviceRequest,
                branding,
                serviceInvoiceCtx.linkedInvoice,
                serviceInvoiceCtx.spareParts
              )
            : mapSalesOrderToTemplateData(order, branding)
        }
      />

      <InvoicePaymentHistoryDrawer
        open={receiptsOpen}
        onOpenChange={setReceiptsOpen}
        invoiceId={linkedInvoiceId || order.id}
        invoiceNumber={order.code || order.id}
      />
    </AppShell>
  );
}
