import { useEffect, useMemo, useState } from "react";
import { EntityAuditButton } from "@/features/audit/components/EntityAuditDialog";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  Loader2,
  MapPin,
  Package,
  Phone,
  Printer,
  Receipt,
  Share2,
  ShieldCheck,
  User,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/data-primitives";
import { cn } from "@/lib/utils";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-utils";
import { useCompanyBranding } from "@/features/settings";
import { ServiceVerificationBadges } from "./ServiceVerificationBadges";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { DispatchAttachmentViewer } from "@/features/media/components/DispatchAttachmentCard";
import { apiClient } from "@/services/api/api-client";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
  ShareDocumentDialog,
  downloadDocumentPdf,
  extractServiceBillingBreakdown,
  getTemplatesForKind,
  mapServiceRequestToTemplateData,
  parseGstRate,
  printDocumentA4,
  resolveTemplateForKind,
  type InvoiceTemplateName,
  type ServiceReplacedSpare,
} from "@/features/invoice-templates";
import { parseHistoricalSparesFromNotes } from "../utils/historical-spares";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { UnifiedInvoice } from "@/types/invoice.types";

export interface CompletedServiceDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceRequest: CustomerServiceRequest | null;
  complaintReference?: string | null;
  productCategoryName?: string | null;
  initialMode?: "details" | "invoice";
  onViewCustomerProfile?: (customerId: string) => void;
  onInvoiceGenerated?: (invoice: UnifiedInvoice) => void;
}

function parseCompletionDetailRows(notes: string): Array<{ label: string; value: string }> {
  const segments = notes
    .split(/\.\s+|\.$/g)
    .map((s) => s.trim())
    .filter(Boolean);

  return segments.map((seg, idx) => {
    const billMatch = seg.match(/^(Bill\s+#[^,]+),\s*(Total:\s*.+)$/i);
    if (billMatch) {
      return { label: "Bill & Total", value: `${billMatch[1]} · ${billMatch[2]}` };
    }
    const colonIdx = seg.indexOf(":");
    if (colonIdx > 0 && colonIdx < 28) {
      return {
        label: seg.slice(0, colonIdx).trim(),
        value: seg.slice(colonIdx + 1).trim(),
      };
    }
    return {
      label: idx === 0 ? "Verification Status" : "Work Performed",
      value: seg,
    };
  });
}

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function paymentStatusTone(status: string): "success" | "warning" | "destructive" | "info" {
  switch (status) {
    case "Paid":
      return "success";
    case "Partially Paid":
      return "warning";
    case "Pending":
    case "Overdue":
      return "destructive";
    default:
      return "info";
  }
}

interface RawCustomerSpareRecord {
  customerSpareId?: string;
  id?: string;
  partName?: string;
  sparePartName?: string;
  name?: string;
  quantity?: number;
  unitPrice?: number;
  sellingPrice?: number;
  price?: number;
  gstRate?: number;
  hsn?: string;
  hsnCode?: string;
  totalPrice?: number;
  totalAmount?: number;
  serviceRequestId?: string | null;
}

export function CompletedServiceDetailsModal({
  open,
  onOpenChange,
  serviceRequest,
  complaintReference,
  productCategoryName,
  initialMode = "details",
  onViewCustomerProfile,
  onInvoiceGenerated,
}: CompletedServiceDetailsModalProps) {
  const { branding } = useCompanyBranding();
  const serviceThemes = useMemo(() => getTemplatesForKind("service_maintenance"), []);
  const defaultTheme = resolveTemplateForKind(branding, "service_maintenance");

  const [viewMode, setViewMode] = useState<"details" | "invoice">(initialMode);
  const [selectedTheme, setSelectedTheme] = useState<InvoiceTemplateName>(defaultTheme);
  const [linkedInvoice, setLinkedInvoice] = useState<UnifiedInvoice | null>(null);
  const [spareParts, setSpareParts] = useState<ServiceReplacedSpare[]>([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    setSelectedTheme(defaultTheme);
  }, [defaultTheme]);

  useEffect(() => {
    if (!open) return;
    setViewMode(initialMode);
  }, [open, initialMode, serviceRequest?.serviceRequestId]);

  const activeServiceRequestId = serviceRequest?.serviceRequestId ?? "";
  const activeInvoiceId = serviceRequest?.invoiceId ?? null;
  const activeCustomerId = serviceRequest?.customerId ?? "";

  useEffect(() => {
    if (!open || !activeServiceRequestId) {
      setLinkedInvoice(null);
      setSpareParts([]);
      return;
    }

    let cancelled = false;
    setIsLoadingMeta(true);

    const loadInvoicePromise = unifiedInvoiceService.findByServiceRequest(
      activeServiceRequestId,
      activeCustomerId,
      activeInvoiceId
    );

    const loadSparesPromise = activeCustomerId
      ? apiClient
          .get<RawCustomerSpareRecord[] | { data?: RawCustomerSpareRecord[] }>(
            `/api/customer-spares/customer/${encodeURIComponent(activeCustomerId)}`
          )
          .then((res) => {
            const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
            return list
              .filter((sp) => sp.serviceRequestId === activeServiceRequestId)
              .map((sp, idx): ServiceReplacedSpare => {
                const qty = Math.max(1, Number(sp.quantity || 1));
                const price = Number(sp.unitPrice ?? sp.sellingPrice ?? sp.price ?? 0);
                return {
                  id: sp.customerSpareId || sp.id || `sp-${idx}`,
                  name: sp.partName || sp.sparePartName || sp.name || "Spare Part",
                  hsn: sp.hsn ?? sp.hsnCode ?? undefined,
                  quantity: qty,
                  unitPrice: price,
                  gstRate:
                    sp.gstRate !== undefined && sp.gstRate !== null
                      ? Number(sp.gstRate)
                      : 0,
                  lineTotal:
                    sp.totalPrice !== undefined && sp.totalPrice !== null
                      ? Number(sp.totalPrice)
                      : sp.totalAmount !== undefined
                        ? Number(sp.totalAmount)
                        : price * qty,
                };
              });
          })
          .catch(() => [] as ServiceReplacedSpare[])
      : Promise.resolve([] as ServiceReplacedSpare[]);

    Promise.all([loadInvoicePromise, loadSparesPromise])
      .then(([inv, spares]) => {
        if (cancelled) return;
        setLinkedInvoice(inv);
        setSpareParts(spares);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMeta(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeServiceRequestId, activeInvoiceId, activeCustomerId, branding.defaultGstRate]);

  const historicalSpares = useMemo(
    () => parseHistoricalSparesFromNotes(serviceRequest?.internalNotes),
    [serviceRequest?.internalNotes],
  );

  const effectiveSpareParts = useMemo<ServiceReplacedSpare[]>(() => {
    if (spareParts.length > 0) return spareParts;
    return historicalSpares.map((sp) => ({
      id: sp.id,
      name: sp.remark ? `${sp.name} (${sp.remark})` : sp.name,
      quantity: sp.quantity,
      unitPrice: 0,
      gstRate: 0,
      lineTotal: 0,
    }));
  }, [spareParts, historicalSpares]);

  const breakdown = useMemo(() => {
    if (!serviceRequest) return null;
    return extractServiceBillingBreakdown(
      serviceRequest,
      linkedInvoice,
      effectiveSpareParts,
      parseGstRate(branding.defaultGstRate, 18)
    );
  }, [serviceRequest, linkedInvoice, effectiveSpareParts, branding.defaultGstRate]);

  const templateData = useMemo(() => {
    if (!serviceRequest) return null;
    const enriched =
      productCategoryName && !serviceRequest.productCategoryName
        ? { ...serviceRequest, productCategoryName }
        : serviceRequest;
    return mapServiceRequestToTemplateData(enriched, branding, linkedInvoice, effectiveSpareParts);
  }, [serviceRequest, productCategoryName, branding, linkedInvoice, effectiveSpareParts]);

  if (!serviceRequest || !breakdown || !templateData) return null;

  const activeThemeDef = serviceThemes.find((t) => t.id === selectedTheme) || serviceThemes[0];
  const hasExistingInvoice = Boolean(linkedInvoice || serviceRequest.invoiceId);
  const isEligibleForInvoice =
    !hasExistingInvoice &&
    !breakdown.isWarrantyNonBillable &&
    (breakdown.grandTotal > 0 ||
      serviceRequest.serviceType === "Paid Service" ||
      serviceRequest.serviceType === "Out-of-Warranty");

  const resolvedPaymentStatus = breakdown.isWarrantyNonBillable
    ? `Covered (${serviceRequest.serviceType})`
    : linkedInvoice?.status ||
      (breakdown.grandTotal === 0
        ? "Paid"
        : breakdown.balanceDue <= 0
          ? "Paid"
          : breakdown.paidAmount > 0
            ? "Partially Paid"
            : "Pending");

  const handleGenerateInvoice = async () => {
    if (hasExistingInvoice || isGeneratingInvoice) return;
    setIsGeneratingInvoice(true);
    try {
      const existing = await unifiedInvoiceService.findByServiceRequest(
        serviceRequest.serviceRequestId,
        serviceRequest.customerId,
        serviceRequest.invoiceId
      );
      if (existing) {
        setLinkedInvoice(existing);
        toast.info(`Invoice ${existing.invoiceNumber} already exists for this service call.`);
        return;
      }

      const created = await unifiedInvoiceService.createInvoice({
        invoiceNumber:
          serviceRequest.manualBillNumber ||
          `SRV-INV-${serviceRequest.requestNumber.replace(/[^0-9A-Z]/gi, "").slice(-5)}`,
        customerId: serviceRequest.customerId || null,
        customerName: serviceRequest.customerName || "Customer",
        customerPhone: serviceRequest.customerPhone || null,
        customerAddress: serviceRequest.serviceLocation || null,
        invoiceCategory: "Service Booking",
        sourceType: "service_booking",
        sourceId: serviceRequest.serviceRequestId,
        subtotal: breakdown.grandTotal + breakdown.discountAmount,
        taxAmount: breakdown.taxAmount,
        discountAmount: breakdown.discountAmount,
        grandTotal: breakdown.grandTotal,
        amountPaid: breakdown.paidAmount,
        paymentMode: serviceRequest.paymentMode || "Cash",
        notes: `Service Call ${serviceRequest.requestNumber}${serviceRequest.completionNotes ? ` · ${serviceRequest.completionNotes}` : ""}`,
      });

      setLinkedInvoice(created);
      onInvoiceGenerated?.(created);
      toast.success(`Service Invoice ${created.invoiceNumber} generated.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to generate service invoice");
    } finally {
      setIsGeneratingInvoice(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      await downloadDocumentPdf({
        documentType: "sales_invoice",
        documentId: linkedInvoice?.id || serviceRequest.invoiceId || serviceRequest.serviceRequestId,
        documentNumber: templateData.documentNumber,
        templateName: selectedTheme,
      });
      toast.success("Service & Maintenance Invoice PDF downloaded.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "PDF export failed; opening print dialog.");
      printDocumentA4(`Service-Invoice-${templateData.documentNumber}`);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    printDocumentA4(`Service-Invoice-${templateData.documentNumber}`);
  };

  const complaintRef =
    complaintReference ||
    (serviceRequest.internalNotes?.match(/CMP-\d+/i)?.[0] ?? null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[92vh] overflow-y-auto bg-card border-border/80 transition-all",
          viewMode === "invoice" ? "sm:max-w-4xl p-5" : "sm:max-w-3xl p-5"
        )}
      >
        {viewMode === "invoice" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 no-print">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setViewMode("details")}
                  className="h-8 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Service Details
                </Button>
                <div className="text-xs font-bold text-foreground hidden sm:block">
                  {templateData.documentNumber}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <EntityAuditButton
                  entityType="service_invoice"
                  entityId={
                    linkedInvoice?.invoiceNumber ||
                    serviceRequest?.manualBillNumber ||
                    serviceRequest?.requestNumber ||
                    serviceRequest?.serviceRequestId ||
                    ""
                  }
                  entityLabel={
                    linkedInvoice?.invoiceNumber ||
                    serviceRequest?.manualBillNumber ||
                    serviceRequest?.requestNumber ||
                    serviceRequest?.serviceRequestId ||
                    ""
                  }
                  className="h-8 text-xs font-bold gap-1.5 cursor-pointer"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdf}
                  className="h-8 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  {isDownloadingPdf ? "Generating..." : "Download PDF"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShareOpen(true)}
                  className="h-8 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handlePrint}
                  className="h-8 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Invoice
                </Button>
              </div>
            </div>

            <div className="rounded-xl border bg-slate-100/80 p-2 sm:p-5 overflow-y-auto max-h-[74vh]">
              <div className="print-area">
                <ScaledA4Preview>
                  <InvoiceTemplateRenderer
                    templateName={selectedTheme}
                    data={templateData}
                    branding={branding}
                  />
                </ScaledA4Preview>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <DialogHeader className="border-b pb-3">
              <div className="flex flex-wrap items-start justify-between gap-2 pr-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary">
                      {serviceRequest.requestNumber}
                    </span>
                    <StatusBadge tone="success">{serviceRequest.status}</StatusBadge>
                    <StatusBadge tone="info">{serviceRequest.serviceType}</StatusBadge>
                    {(serviceRequest.customerType === "Guest" || serviceRequest.isGuest) && (
                      <Badge
                        variant="outline"
                        className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs whitespace-nowrap"
                      >
                        Guest Customer
                      </Badge>
                    )}
                    {(() => {
                      const catChip =
                        productCategoryName ||
                        (
                          serviceRequest as CustomerServiceRequest & {
                            productCategoryName?: string | null;
                          }
                        ).productCategoryName ||
                        null;
                      return catChip ? (
                        <Badge
                          variant="outline"
                          className="bg-primary/10 text-primary border-primary/30 text-[11px] font-semibold px-2 py-0.5"
                        >
                          {catChip}
                        </Badge>
                      ) : null;
                    })()}
                  </div>
                  <DialogTitle className="text-base font-bold text-foreground mt-1">
                    Completed Service Call Details
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    Full service report, spare parts, billing breakdown, and Service &amp; Maintenance Invoice.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {/* 1. Service Information */}
            <div className="rounded-xl border bg-muted/15 p-3.5 space-y-2 text-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                Service Information
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <span className="text-[10px] text-muted-foreground block">Service ID</span>
                  <span className="font-mono font-bold text-foreground">{serviceRequest.requestNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block">Complaint Ref</span>
                  <span className="font-mono font-semibold text-foreground">{complaintRef || "Direct Call"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block">Scheduled Date</span>
                  <span className="font-semibold text-foreground">
                    {serviceRequest.scheduledDate ? formatDisplayDate(serviceRequest.scheduledDate) : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block">Service Done / Closed Date</span>
                  <span className="font-semibold text-foreground">
                    {serviceRequest.completedDate ? formatDisplayDate(serviceRequest.completedDate) : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block">Next Service Date</span>
                  <span className="font-semibold text-primary">
                    {serviceRequest.nextServiceDate ? formatDisplayDate(serviceRequest.nextServiceDate) : "—"}
                  </span>
                </div>
                {(() => {
                  const sr = serviceRequest as typeof serviceRequest & {
                    approvedByName?: string | null;
                    approvedBy?: string | null;
                    verifiedBy?: string | null;
                    closedBy?: string | null;
                    approvedAt?: number | string | null;
                    approvalDate?: number | string | null;
                    closureTimestamp?: number | string | null;
                  };
                  const approver =
                    sr.approvedByName || sr.approvedBy || sr.verifiedBy || sr.closedBy || null;
                  const approvedRaw =
                    sr.approvedAt ?? sr.approvalDate ?? sr.closureTimestamp ?? null;
                  const approvedLabel = approvedRaw ? formatDisplayDateTime(approvedRaw) : null;
                  return (
                    <>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Approved By</span>
                        <span className="font-semibold text-foreground">{approver || "—"}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Approved At</span>
                        <span className="font-semibold text-foreground">{approvedLabel || "—"}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* 2. Customer & Product Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border bg-muted/15 p-3.5 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" />
                  Customer Information
                </div>
                <p className="font-bold text-foreground text-sm">{serviceRequest.customerName || "Customer"}</p>
                <p className="text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> {serviceRequest.customerPhone || "Phone N/A"}
                </p>
                <p className="text-muted-foreground flex items-start gap-1.5">
                  <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                  <span>{serviceRequest.serviceLocation || "On-site"}</span>
                </p>
              </div>

              <div className="rounded-xl border bg-muted/15 p-3.5 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-primary" />
                  Product Information
                </div>
                <p className="font-bold text-foreground text-sm">
                  {serviceRequest.productName || serviceRequest.serviceCategory}
                </p>
                <p className="text-muted-foreground">
                  Brand / Model: {[serviceRequest.brand, serviceRequest.modelName].filter(Boolean).join(" ") || "—"}
                </p>
                <p className="text-muted-foreground font-mono text-[11px]">
                  Serial No: {serviceRequest.serialNumber || "—"}
                </p>
              </div>
            </div>

            {/* 3. Service Details */}
            <ServiceVerificationBadges
              productVerified={serviceRequest.productVerified}
              barcodeVerified={serviceRequest.barcodeVerified}
              barcodeVerificationMethod={serviceRequest.barcodeVerificationMethod}
              verifiedSerialCode={serviceRequest.verifiedSerialCode}
              serialNumber={serviceRequest.serialNumber}
              status={serviceRequest.status}
            />

            <div className="rounded-xl border bg-card overflow-hidden text-xs">
              <div className="flex items-center gap-1.5 bg-muted/40 px-3.5 py-2 border-b text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Wrench className="h-3.5 w-3.5 text-primary" />
                Service Details
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-border/60">
                    <tr className="hover:bg-muted/20">
                      <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-muted-foreground align-top">
                        Problem Reported
                      </td>
                      <td className="px-3.5 py-2 font-medium text-foreground">
                        {serviceRequest.complaintRemarks || "Routine service / inspection"}
                      </td>
                    </tr>
                    <tr className="hover:bg-muted/20">
                      <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-muted-foreground align-top">
                        Technician
                      </td>
                      <td className="px-3.5 py-2 font-semibold text-foreground">
                        {serviceRequest.technicianName || "Unassigned"}
                      </td>
                    </tr>
                    <tr className="hover:bg-muted/20">
                      <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-muted-foreground align-top">
                        Service Remarks
                      </td>
                      <td className="px-3.5 py-2 text-foreground">
                        {serviceRequest.internalNotes || "—"}
                      </td>
                    </tr>
                    {historicalSpares.length > 0 && spareParts.length === 0 && (
                      <tr className="hover:bg-muted/20">
                        <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-muted-foreground align-top">
                          Spare Parts / Chemicals Used
                        </td>
                        <td className="px-3.5 py-2">
                          <div className="overflow-x-auto rounded-md border border-border/70 bg-muted/15">
                            <table className="w-full text-xs">
                              <thead className="border-b bg-muted/40 text-muted-foreground">
                                <tr>
                                  <th className="px-2.5 py-1.5 text-left font-medium">Part Name</th>
                                  <th className="px-2.5 py-1.5 text-center font-medium w-16">Qty</th>
                                  <th className="px-2.5 py-1.5 text-left font-medium w-28">Remark</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/50">
                                {historicalSpares.map((sp) => (
                                  <tr key={sp.id}>
                                    <td className="px-2.5 py-1.5 font-medium text-foreground">{sp.name}</td>
                                    <td className="px-2.5 py-1.5 text-center tabular-nums">{sp.quantity}</td>
                                    <td className="px-2.5 py-1.5 text-muted-foreground">{sp.remark || "—"}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                    {(() => {
                      const hasLiveHandover =
                        serviceRequest.cashHandedOver !== undefined &&
                        serviceRequest.cashHandedOver !== null;
                      const liveCollected = Number(serviceRequest.customerPaidAmount ?? 0);
                      const liveHandedOver = Number(serviceRequest.cashHandedOver ?? 0);
                      const liveVerified = Number(serviceRequest.officeVerifiedCash ?? 0);
                      const liveShortfall = Number(serviceRequest.cashShortfall ?? 0);
                      const liveReason = serviceRequest.shortfallReason?.trim();
                      const liveHandoverText =
                        liveShortfall > 0
                          ? `Collected: ₹${liveCollected.toLocaleString("en-IN")} | Handed over: ₹${liveHandedOver.toLocaleString("en-IN")}, Office Verified: ₹${liveVerified.toLocaleString("en-IN")} (Total Shortfall: ₹${liveShortfall.toLocaleString("en-IN")}${liveReason ? `, Reason: ${liveReason}` : ""})`
                          : `Collected: ₹${liveCollected.toLocaleString("en-IN")} | Handed over: ₹${liveHandedOver.toLocaleString("en-IN")}, Office Verified: ₹${liveVerified.toLocaleString("en-IN")} (100% matched)`;

                      const parsedRows = serviceRequest.completionNotes
                        ? parseCompletionDetailRows(serviceRequest.completionNotes)
                        : [];
                      const hasHandoverRow = parsedRows.some(
                        (r) => r.label.trim().toLowerCase() === "cash handover",
                      );

                      const finalRows = parsedRows.map((row) =>
                        row.label.trim().toLowerCase() === "cash handover" && hasLiveHandover
                          ? { ...row, value: liveHandoverText }
                          : row,
                      );

                      if (!hasHandoverRow && hasLiveHandover && (liveHandedOver > 0 || liveVerified > 0 || liveShortfall > 0)) {
                        finalRows.push({ label: "Cash Handover", value: liveHandoverText });
                      }

                      if (finalRows.length === 0) {
                        return (
                          <tr className="hover:bg-muted/20">
                            <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-muted-foreground align-top">
                              Work Performed
                            </td>
                            <td className="px-3.5 py-2 text-foreground">Completed as scheduled.</td>
                          </tr>
                        );
                      }

                      return finalRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-muted/20">
                          <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-muted-foreground align-top">
                            {row.label}
                          </td>
                          <td className="px-3.5 py-2 text-foreground">{row.value}</td>
                        </tr>
                      ));
                    })()}
                    {serviceRequest.verificationNotes && (
                      <tr className="hover:bg-muted/20 bg-primary/5">
                        <td className="w-44 whitespace-nowrap px-3.5 py-2 font-semibold text-primary align-top">
                          Verification Notes
                        </td>
                        <td className="px-3.5 py-2 text-foreground whitespace-pre-wrap">
                          {serviceRequest.verificationNotes}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {Array.isArray(serviceRequest.additionalCharges) &&
                serviceRequest.additionalCharges.length > 0 && (
                  <div className="border-t">
                    <div className="bg-muted/30 px-3.5 py-2 border-b text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Additional Charges
                    </div>
                    <div className="divide-y">
                      {serviceRequest.additionalCharges.map((charge, idx) => (
                        <div
                          key={`${charge.label}-${idx}`}
                          className="flex items-center justify-between px-3.5 py-2 text-xs"
                        >
                          <span className="font-medium text-foreground">{charge.label}</span>
                          <span className="font-mono font-semibold text-foreground">
                            {formatInr(Number(charge.amount) || 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="border-t">
                <div className="bg-muted/30 px-3.5 py-2 border-b text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Spare Parts Replaced
                </div>
                {spareParts.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/20 border-b text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-3.5 py-2">Part Name</th>
                          <th className="px-3.5 py-2 text-center">Qty</th>
                          <th className="px-3.5 py-2 text-right">Unit Price</th>
                          <th className="px-3.5 py-2 text-center">GST</th>
                          <th className="px-3.5 py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {spareParts.map((sp) => (
                          <tr key={sp.id} className="hover:bg-muted/20">
                            <td className="px-3.5 py-2 font-semibold text-foreground">{sp.name}</td>
                            <td className="px-3.5 py-2 text-center font-mono font-semibold">{sp.quantity}</td>
                            <td className="px-3.5 py-2 text-right font-mono text-muted-foreground">
                              {formatInr(sp.unitPrice)}
                            </td>
                            <td className="px-3.5 py-2 text-center font-mono text-muted-foreground">
                              {sp.gstRate}%
                            </td>
                            <td className="px-3.5 py-2 text-right font-mono font-bold text-foreground">
                              {formatInr(sp.lineTotal ?? sp.unitPrice * sp.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="px-3.5 py-3 text-muted-foreground italic">
                    No spare parts replaced
                  </div>
                )}
              </div>
            </div>

            {/* 4. Billing Information */}
            <div className="rounded-xl border bg-muted/15 p-3.5 space-y-2 text-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Receipt className="h-3.5 w-3.5 text-primary" />
                Billing Information
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
                <div className="rounded-lg border bg-background p-2">
                  <span className="text-[10px] text-muted-foreground block">Service Charges</span>
                  <span className="font-mono font-bold text-foreground">{formatInr(breakdown.serviceCharges)}</span>
                </div>
                <div className="rounded-lg border bg-background p-2">
                  <span className="text-[10px] text-muted-foreground block">Labour Charges</span>
                  <span className="font-mono font-bold text-foreground">{formatInr(breakdown.labourCharges)}</span>
                </div>
                <div className="rounded-lg border bg-background p-2">
                  <span className="text-[10px] text-muted-foreground block">Spare Parts</span>
                  <span className="font-mono font-bold text-foreground">{formatInr(breakdown.sparePartsCost)}</span>
                </div>
                <div className="rounded-lg border bg-background p-2">
                  <span className="text-[10px] text-muted-foreground block">
                    {breakdown.isWarrantyNonBillable
                      ? serviceRequest.serviceType === "AMC"
                        ? "AMC Covered"
                        : "Warranty Covered"
                      : "Discount"}
                  </span>
                  <span
                    className={
                      breakdown.isWarrantyNonBillable
                        ? serviceRequest.serviceType === "AMC"
                          ? "font-mono font-bold text-indigo-700"
                          : "font-mono font-bold text-emerald-700"
                        : "font-mono font-bold text-emerald-700"
                    }
                  >
                    {breakdown.isWarrantyNonBillable
                      ? formatInr(Number(serviceRequest.coverageWaiverAmount ?? 0))
                      : formatInr(breakdown.discountAmount)}
                  </span>
                </div>
                <div className="rounded-lg border bg-background p-2">
                  <span className="text-[10px] text-muted-foreground block">GST Breakdown</span>
                  <span className="font-mono font-bold text-foreground">{formatInr(breakdown.taxAmount)}</span>
                </div>
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-2">
                  <span className="text-[10px] text-primary font-bold block">Final Amount</span>
                  <span className="font-mono font-black text-foreground">{formatInr(breakdown.grandTotal)}</span>
                </div>
              </div>
            </div>

            {/* 5. Dedicated Service & Maintenance Invoice Section */}
            <div className="rounded-xl border border-emerald-300/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                  <FileText className="h-4 w-4" />
                  Service &amp; Maintenance Invoice
                  {isLoadingMeta && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px] bg-background">
                    Theme: {activeThemeDef?.name || "Classic Field & AMC"}
                  </Badge>
                  <StatusBadge tone={paymentStatusTone(resolvedPaymentStatus)}>
                    {resolvedPaymentStatus}
                  </StatusBadge>
                </div>
              </div>

              {breakdown.isWarrantyNonBillable && !hasExistingInvoice ? (
                <div className="rounded-lg border border-emerald-200 bg-background/80 p-3 flex items-center gap-2 text-emerald-800">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Covered under <strong>{serviceRequest.serviceType}</strong> — non-billable service (₹0.00). No paid invoice is required.
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-lg border bg-background p-2">
                    <span className="text-[10px] text-muted-foreground block">Invoice Number</span>
                    <span className="font-mono font-bold text-foreground">
                      {hasExistingInvoice ? templateData.documentNumber : "Not Generated"}
                    </span>
                  </div>
                  <div className="rounded-lg border bg-background p-2">
                    <span className="text-[10px] text-muted-foreground block">Invoice Date</span>
                    <span className="font-semibold text-foreground">{templateData.issueDate}</span>
                  </div>
                  <div className="rounded-lg border bg-background p-2">
                    <span className="text-[10px] text-muted-foreground block">Invoice Amount</span>
                    <span className="font-mono font-bold text-foreground">{formatInr(breakdown.grandTotal)}</span>
                  </div>
                  <div className="rounded-lg border bg-background p-2">
                    <span className="text-[10px] text-muted-foreground block">Payment Status</span>
                    <span className="font-semibold text-foreground">{resolvedPaymentStatus}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(hasExistingInvoice || breakdown.isWarrantyNonBillable) && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setViewMode("invoice")}
                        className="h-8 text-xs font-bold gap-1.5 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        View Invoice
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isDownloadingPdf}
                        onClick={handleDownloadPdf}
                        className="h-8 text-xs font-bold gap-1.5 cursor-pointer bg-background"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {isDownloadingPdf ? "Downloading..." : "Download PDF"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrint}
                        className="h-8 text-xs font-bold gap-1.5 cursor-pointer bg-background"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Invoice
                      </Button>
                    </>
                  )}

                  {isEligibleForInvoice && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isGeneratingInvoice}
                      onClick={handleGenerateInvoice}
                      className="h-8 text-xs font-bold gap-1.5 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {isGeneratingInvoice ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <FilePlus2 className="h-3.5 w-3.5" />
                      )}
                      {isGeneratingInvoice ? "Generating..." : "Generate Invoice"}
                    </Button>
                  )}
                </div>

                {serviceRequest.customerId && onViewCustomerProfile && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewCustomerProfile(serviceRequest.customerId)}
                    className="h-8 text-xs font-semibold gap-1 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Customer Profile
                  </Button>
                )}
              </div>
            </div>

            {/* Service Start & Completed Photos */}
            {((serviceRequest.startImages?.length ?? 0) > 0 ||
              (serviceRequest.completeImages?.length ?? 0) > 0) && (
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2.5 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Service Photos
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(serviceRequest.startImages?.length ?? 0) > 0 && (
                    <div className="space-y-1.5">
                      <span className="font-semibold text-muted-foreground block">
                        Before Work ({serviceRequest.startImages!.length})
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {serviceRequest.startImages!.map((img) => (
                          <a
                            key={img.mediaId}
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-lg border bg-background overflow-hidden hover:border-primary/50 transition-colors"
                            title={img.originalName || "Open full size"}
                          >
                            <img
                              src={img.url}
                              alt={img.originalName || "Before Work Photo"}
                              className="h-28 w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  {(serviceRequest.completeImages?.length ?? 0) > 0 && (
                    <div className="space-y-1.5">
                      <span className="font-semibold text-muted-foreground block">
                        Service Completed ({serviceRequest.completeImages!.length})
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {serviceRequest.completeImages!.map((img) => (
                          <a
                            key={img.mediaId}
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-lg border bg-background overflow-hidden hover:border-primary/50 transition-colors"
                            title={img.originalName || "Open full size"}
                          >
                            <img
                              src={img.url}
                              alt={img.originalName || "Service Completed Photo"}
                              className="h-28 w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(serviceRequest.completeImages?.length ?? 0) === 0 && (
              <DispatchAttachmentViewer
                title="Service Completed Images"
                entityType="service_request_complete"
                entityId={serviceRequest.serviceRequestId}
              />
            )}

            <DispatchAttachmentViewer
              title="Technician Bill Receipt Scan"
              entityType="service_bill_scan"
              entityId={serviceRequest.serviceRequestId}
            />
            {serviceRequest.billScanUrl && (
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-muted-foreground">Uploaded Bill Scan</span>
                  <a
                    href={serviceRequest.billScanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1 font-semibold"
                  >
                    Open full size
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                {!serviceRequest.billScanUrl.toLowerCase().endsWith(".pdf") && (
                  <img
                    src={serviceRequest.billScanUrl}
                    alt="Technician Bill Scan"
                    className="max-h-48 w-full object-contain rounded border bg-background p-1"
                  />
                )}
              </div>
            )}

            {/* Hidden print/PDF container when in Details mode */}
            <div className="hidden print:block print-area">
              <InvoiceTemplateRenderer
                templateName={selectedTheme}
                data={templateData}
                branding={branding}
              />
            </div>
          </div>
        )}
      </DialogContent>
      <ShareDocumentDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        documentType="sales_invoice"
        documentId={linkedInvoice?.id || serviceRequest.invoiceId || serviceRequest.serviceRequestId}
        documentNumber={templateData.documentNumber}
        recipientName={serviceRequest.customerName}
        recipientPhone={serviceRequest.customerPhone || undefined}
        branding={branding}
        documentData={templateData}
        templateName={selectedTheme}
      />
    </Dialog>
  );
}
