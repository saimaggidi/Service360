import { useEffect, useMemo, useState } from "react";
import { hasPermission } from "@/lib/permissions";
import { AlertTriangle, Camera, CheckCircle2, FileText, Loader2, Lock, Pencil, Receipt, RotateCcw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { mediaService } from "@/features/media/media.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { useCompanyBranding } from "@/features/settings";
import { apiClient } from "@/services/api/api-client";
import {
  mapServiceRequestToTemplateData,
  parseGstRate,
  type ServiceReplacedSpare,
} from "@/features/invoice-templates";
import type { UnifiedInvoice } from "@/types/invoice.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type {
  ApprovalCollectionChannel,
  ApproveAndSettlePayload,
  WorkQueueItemDto,
} from "@/types/service-work-queue.types";
import { CompletedServiceDetailsModal } from "../CompletedServiceDetailsModal";
import { ServiceCompletionClosureModal } from "../ServiceCompletionClosureModal";
import { ServiceVerificationBadges } from "../ServiceVerificationBadges";
import { NextServiceDateSelector, getTodayIstIso } from "@/components/shared";

const SHORTFALL_REASONS = [
  "Technician Retention / Balance Pending",
  "Emergency Fuel & Travel Advance",
  "Spare Part Purchase Adjustment",
  "Customer Discount / Rounding Adjustment",
  "Other",
];

interface OfficeApprovalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: WorkQueueItemDto | null;
  onApprove: (payload: ApproveAndSettlePayload) => Promise<void>;
  onReject: (serviceRequestId: string, reason: string) => Promise<void>;
  onCorrected?: () => Promise<void> | void;
}

function parseCompletionNoteRows(notes: string): Array<{ label: string; value: string }> {
  const segments = notes
    .split(/(?:\s*•\s*|\.\s+|\.$|\n+)/g)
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
      label: idx === 0 ? "Verification Status" : "Notes",
      value: seg,
    };
  });
}

export function OfficeApprovalModal({
  open,
  onOpenChange,
  item,
  onApprove,
  onReject,
  onCorrected,
}: OfficeApprovalModalProps) {
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const [channel, setChannel] = useState<ApprovalCollectionChannel>("amc_warranty_zero");
  const [officeVerifiedCash, setOfficeVerifiedCash] = useState("0");
  const [directOfficeAmount, setDirectOfficeAmount] = useState("0");
  const [directOfficeMode, setDirectOfficeMode] = useState("UPI");
  const [directOfficeRef, setDirectOfficeRef] = useState("");
  const [directOfficeReceived, setDirectOfficeReceived] = useState<boolean | null>(null);
  const [customerDueCollected, setCustomerDueCollected] = useState("0");
  const [shortfallReason, setShortfallReason] = useState(SHORTFALL_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [nextServiceDate, setNextServiceDate] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [saving, setSaving] = useState(false);
  const { branding } = useCompanyBranding();
  const [fullService, setFullService] = useState<CustomerServiceRequest | null>(null);
  const [linkedInvoice, setLinkedInvoice] = useState<UnifiedInvoice | null>(null);
  const [spareParts, setSpareParts] = useState<ServiceReplacedSpare[]>([]);
  const [refreshToken, setRefreshToken] = useState(0);
  const [loadingFullService, setLoadingFullService] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [detailsModalMode, setDetailsModalMode] = useState<"details" | "invoice">("invoice");
  const [correctModalOpen, setCorrectModalOpen] = useState(false);
  const [saveInstalledImage, setSaveInstalledImage] = useState(false);
  const [selectedInstalledImageMediaId, setSelectedInstalledImageMediaId] = useState<string | null>(null);
  const [overrideInstalledImageUrl, setOverrideInstalledImageUrl] = useState<string | null>(null);
  const [uploadingReplacementPhoto, setUploadingReplacementPhoto] = useState(false);

  useEffect(() => {
    if (!open || !item?.id) {
      setFullService(null);
      setLinkedInvoice(null);
      setSpareParts([]);
      setLoadingFullService(false);
      return;
    }
    if (refreshToken === 0) {
      setNextServiceDate("");
    }
    let cancelled = false;
    setLoadingFullService(true);
    const isInstall = item.serviceCategory?.trim().toLowerCase() === "installation";
    const defaultGst = parseGstRate(branding.defaultGstRate, 18);
    customerServiceRequestService
      .getById(item.id)
      .then(async (res) => {
        if (cancelled) return;
        setFullService(res);
        if (isInstall) {
          const firstImg = res?.completeImages?.[0];
          if (firstImg) {
            setSelectedInstalledImageMediaId((prev) => prev ?? firstImg.mediaId);
            setSaveInstalledImage(true);
          } else {
            setSaveInstalledImage(false);
          }
        }
        if (res) {
          const [invRes, sparesRes] = await Promise.all([
            unifiedInvoiceService
              .findByServiceRequest(res.serviceRequestId, res.customerId, res.invoiceId)
              .catch(() => null),
            res.customerId
              ? apiClient
                  .get<Array<Record<string, unknown>> | { data?: Array<Record<string, unknown>> }>(
                    `/api/customer-spares/customer/${encodeURIComponent(res.customerId)}`,
                  )
                  .then((raw) => {
                    const list = Array.isArray(raw)
                      ? raw
                      : Array.isArray(raw?.data)
                        ? raw.data
                        : [];
                    return list
                      .filter(
                        (row) => String(row.serviceRequestId || "") === res.serviceRequestId,
                      )
                      .map((row, idx): ServiceReplacedSpare => {
                        const qty = Math.max(1, Number(row.quantity ?? row.qty ?? 1));
                        const price = Number(row.unitPrice ?? row.sellingPrice ?? row.price ?? 0);
                        return {
                          id: String(row.id ?? row.customerSparePartId ?? `sp-${idx}`),
                          name: String(row.partName ?? row.name ?? "Spare Part"),
                          hsn: (row.hsn as string | null) ?? (row.hsnCode as string | null) ?? undefined,
                          quantity: qty,
                          unitPrice: price,
                          gstRate:
                            row.gstRate !== undefined && row.gstRate !== null
                              ? Number(row.gstRate)
                              : 0,
                          lineTotal:
                            row.totalPrice !== undefined && row.totalPrice !== null
                              ? Number(row.totalPrice)
                              : row.totalAmount !== undefined && row.totalAmount !== null
                                ? Number(row.totalAmount)
                                : price * qty,
                        };
                      });
                  })
                  .catch(() => [] as ServiceReplacedSpare[])
              : Promise.resolve([] as ServiceReplacedSpare[]),
          ]);
          if (!cancelled) {
            setLinkedInvoice(invRes);
            setSpareParts(sparesRes);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFullService(null);
          setLinkedInvoice(null);
          setSpareParts([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingFullService(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, item?.id, item?.serviceCategory, refreshToken, branding.defaultGstRate]);

  const invoicePreviewData = useMemo(() => {
    if (!fullService) return null;
    const enriched =
      item?.productCategoryName && !fullService.productCategoryName
        ? { ...fullService, productCategoryName: item.productCategoryName }
        : fullService;
    return mapServiceRequestToTemplateData(enriched, branding, linkedInvoice, spareParts);
  }, [fullService, item?.productCategoryName, branding, linkedInvoice, spareParts]);

  const totalBill = fullService
    ? Number(fullService.totalCharges || 0)
    : item
      ? Number(item.totalCharges || 0)
      : 0;
  const prevDirect = fullService
    ? Number(fullService.directOfficeAmount || 0)
    : item
      ? Number(item.directOfficeAmount || 0)
      : 0;
  const prevPaid = fullService
    ? Number(fullService.customerPaidAmount || 0)
    : item
      ? Number(item.amountCollected || 0)
      : 0;
  const techCollected = Math.max(0, prevPaid - prevDirect);
  const currentCustomerDue = fullService
    ? Number(fullService.customerBalanceDue || 0)
    : item
      ? Number(item.amountDue || 0)
      : 0;
  const isZeroBill = totalBill === 0 && prevPaid === 0 && currentCustomerDue === 0;
  const isApproved =
    item?.approvalStatus === "approved" || fullService?.approvalStatus === "approved";

  useEffect(() => {
    if (!item || !open) return;
    setMode("approve");
    setNotes("");
    setRejectReason("");
    setDirectOfficeRef(fullService?.paymentReference || "");
    setDirectOfficeMode("UPI");
    setDirectOfficeReceived(null);
    setSaveInstalledImage(item.serviceCategory?.trim().toLowerCase() === "installation");
    setSelectedInstalledImageMediaId(null);
    setOverrideInstalledImageUrl(null);
    setUploadingReplacementPhoto(false);
    setShortfallReason(
      item.shortfallReason && SHORTFALL_REASONS.includes(item.shortfallReason)
        ? item.shortfallReason
        : SHORTFALL_REASONS[0],
    );

    if (totalBill === 0 && prevPaid === 0 && currentCustomerDue === 0) {
      setChannel("amc_warranty_zero");
      setOfficeVerifiedCash("0");
      setDirectOfficeAmount("0");
      setCustomerDueCollected("0");
    } else if (techCollected > 0) {
      setChannel("tech_handover");
      const preVerified =
        Number(item.officeVerifiedCash || 0) > 0
          ? Number(item.officeVerifiedCash)
          : Number(item.cashHandedOver || 0);
      setOfficeVerifiedCash(preVerified > 0 ? String(Math.min(preVerified, techCollected)) : "");
      setDirectOfficeAmount("0");
      setCustomerDueCollected("0");
    } else {
      setChannel("direct_office");
      setOfficeVerifiedCash("0");
      setDirectOfficeAmount(prevDirect > 0 ? String(prevDirect) : prevPaid > 0 ? String(prevPaid) : "0");
      setCustomerDueCollected("0");
    }
  }, [item, open, totalBill, prevPaid, currentCustomerDue, techCollected]);

  // Hydrate submitted UPI ID / Ref # once fullService finishes loading asynchronously
  useEffect(() => {
    if (!open || !fullService?.paymentReference) return;
    setDirectOfficeRef((prev) => prev || fullService.paymentReference || "");
  }, [open, fullService?.paymentReference]);

  const rawVerifiedCash = Math.max(0, Number(officeVerifiedCash) || 0);
  const parsedVerifiedCash =
    techCollected > 0 ? Math.min(rawVerifiedCash, techCollected) : rawVerifiedCash;
  const rawDirectOffice = Math.max(0, Number(directOfficeAmount) || 0);
  const parsedDirectOffice =
    channel === "direct_office" || channel === "mixed"
      ? Math.min(rawDirectOffice, currentCustomerDue)
      : 0;
  const maxDueCollectable =
    channel === "mixed"
      ? Math.max(0, currentCustomerDue - parsedDirectOffice)
      : currentCustomerDue;
  const rawDueCollected = Math.max(0, Number(customerDueCollected) || 0);
  const parsedDueCollected =
    channel === "tech_handover" || channel === "mixed"
      ? Math.min(rawDueCollected, maxDueCollectable)
      : 0;

  const shortfall = useMemo(() => {
    if (channel === "amc_warranty_zero" || channel === "direct_office") return 0;
    return Math.max(0, techCollected - parsedVerifiedCash);
  }, [channel, techCollected, parsedVerifiedCash]);

  const remainingDueAfter = useMemo(() => {
    if (channel === "amc_warranty_zero") return 0;
    const directAdd = channel === "direct_office" || channel === "mixed" ? parsedDirectOffice : 0;
    const dueCol = channel === "tech_handover" || channel === "mixed" ? parsedDueCollected : 0;
    return Math.max(0, currentCustomerDue - directAdd - dueCol);
  }, [channel, currentCustomerDue, parsedDirectOffice, parsedDueCollected]);

  if (!item) return null;

  const handleReplacementPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingReplacementPhoto(true);
    try {
      const asset = await mediaService.upload("service_request_complete", file, {
        entityId: item.id,
      });
      setOverrideInstalledImageUrl(asset.url);
      setSelectedInstalledImageMediaId(null);
      setSaveInstalledImage(true);
      toast.success("Replacement installation photo uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload replacement photo");
    } finally {
      setUploadingReplacementPhoto(false);
    }
  };

  const handleSubmitApprove = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextServiceDate)) {
      toast.error("Please select a valid Next Service Date before approving");
      return;
    }
    if (
      (channel === "tech_handover" || channel === "mixed") &&
      techCollected > 0 &&
      officeVerifiedCash.trim() === ""
    ) {
      toast.error("Please enter the amount handed over to office");
      return;
    }
    if (
      channel === "direct_office" &&
      (prevDirect > 0 || parsedDirectOffice > 0) &&
      directOfficeReceived === null
    ) {
      toast.error("Please confirm whether the direct office payment was received (Yes or No)");
      return;
    }
    setSaving(true);
    try {
      const isInstallation = item.serviceCategory?.trim().toLowerCase() === "installation";
      const hasInstalledPhotoSource =
        Boolean(overrideInstalledImageUrl) ||
        (fullService?.completeImages?.length ?? 0) > 0;
      await onApprove({
        serviceRequestId: item.id,
        collectionChannel: channel,
        officeVerifiedCash:
          channel === "tech_handover" || channel === "mixed" ? parsedVerifiedCash : 0,
        directOfficeAmount:
          channel === "direct_office" || channel === "mixed" ? parsedDirectOffice : 0,
        directOfficeMode:
          channel === "direct_office" || channel === "mixed" ? directOfficeMode : undefined,
        directOfficeRef:
          channel === "direct_office" || channel === "mixed"
            ? directOfficeRef.trim() || undefined
            : undefined,
        ...(channel === "direct_office" && directOfficeReceived !== null
          ? { directOfficeReceived }
          : {}),
        customerDueCollected:
          channel === "tech_handover" || channel === "mixed" ? parsedDueCollected : 0,
        shortfallReason: shortfall > 0 ? shortfallReason : undefined,
        notes: notes.trim() || undefined,
        nextServiceDate,
        ...(isInstallation
          ? {
              saveInstalledImage: saveInstalledImage && hasInstalledPhotoSource,
              selectedInstalledImageMediaId: overrideInstalledImageUrl
                ? null
                : selectedInstalledImageMediaId,
              overrideInstalledImageUrl,
            }
          : {}),
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReject = async () => {
    if (rejectReason.trim().length < 3) return;
    setSaving(true);
    try {
      await onReject(item.id, rejectReason.trim());
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden p-0">
        <DialogHeader className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5 border-b shrink-0 pr-12">
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>Office Verification &amp; Approval</span>
            <Badge variant="outline" className="font-mono text-xs">
              {item.srNumber}
            </Badge>
            {item.isGuest && (
              <Badge
                variant="outline"
                className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs whitespace-nowrap"
              >
                Guest Customer
              </Badge>
            )}
            {item.productCategoryName && (
              <Badge
                variant="outline"
                className="bg-primary/10 text-primary border-primary/30 text-[11px] font-semibold px-2 py-0.5"
              >
                {item.productCategoryName}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-1.5">
            <span>
              {item.customerName} · {item.equipment || item.serviceCategory}
            </span>
            {item.serviceCategory && item.equipment && (
              <span className="text-muted-foreground">({item.serviceCategory})</span>
            )}
            <span>
              · Tech: <strong>{item.technicianName || "Unassigned"}</strong>
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* Action Bar: Verify & Approve + Invoice / Details Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-6 sm:py-3 shrink-0 bg-muted/15">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <CheckCircle2 className="h-4 w-4" />
            <span>Verify &amp; Approve Settlement</span>
          </div>

          {fullService && (
            <div className="flex flex-wrap items-center gap-2">
              {isApproved ? (
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <Lock className="h-3 w-3" />
                  Approved · Read-only
                </Badge>
              ) : (
                hasPermission("services:approve") && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setCorrectModalOpen(true)}
                    className="gap-1.5 text-xs border-amber-500/50 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Correct Details
                  </Button>
                )
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setDetailsModalMode("details");
                  setDetailsModalOpen(true);
                }}
                className="gap-1.5 text-xs"
              >
                <FileText className="h-3.5 w-3.5" />
                Service Details
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setDetailsModalMode("invoice");
                  setDetailsModalOpen(true);
                }}
                className="gap-1.5 text-xs border-primary/40 text-primary hover:bg-primary/5"
              >
                <Receipt className="h-3.5 w-3.5" />
                View Invoice
              </Button>
            </div>
          )}
        </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
            {/* Financial Snapshot */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-lg border bg-muted/30 p-3 text-center text-xs items-center">
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Bill</div>
                <div className="font-bold tabular-nums mt-0.5">₹{totalBill.toLocaleString("en-IN")}</div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Cust Paid</div>
                <div className="font-bold tabular-nums text-foreground mt-0.5">
                  ₹{prevPaid.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Paid to Office</div>
                <div className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  ₹{(
                    (Number(fullService?.officeVerifiedCash ?? item.officeVerifiedCash ?? 0) > 0
                      ? Number(fullService?.officeVerifiedCash ?? item.officeVerifiedCash ?? 0)
                      : Number(fullService?.cashHandedOver ?? item.cashHandedOver ?? 0)) + prevDirect
                  ).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Tech Pending</div>
                <div className="font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                  ₹{Math.max(Number(fullService?.cashShortfall ?? item.cashShortfall ?? 0), shortfall).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Cust Due</div>
                <div className="font-bold tabular-nums text-destructive mt-0.5">
                  ₹{currentCustomerDue.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* Itemized Charges & Invoice Table */}
            {fullService && invoicePreviewData && invoicePreviewData.items.length > 0 && (
              <div className="rounded-lg border bg-card overflow-hidden text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-3.5 py-2">
                  <span className="font-bold text-foreground">Itemized Charges Breakdown</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {fullService.paymentMode && (
                      <Badge variant="secondary" className="text-[10px]">
                        Mode: {fullService.paymentMode}
                      </Badge>
                    )}
                    {(linkedInvoice?.invoiceNumber || fullService.manualBillNumber) && (
                      <Badge variant="outline" className="font-mono text-[10px]">
                        Bill #{linkedInvoice?.invoiceNumber || fullService.manualBillNumber}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="border-b bg-muted/20 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 w-20">Type</th>
                        <th className="px-3 py-2">Description</th>
                        <th className="px-3 py-2 text-center w-12">Qty</th>
                        <th className="px-3 py-2 text-right w-24">Rate</th>
                        <th className="px-3 py-2 text-center w-14">GST</th>
                        <th className="px-3 py-2 text-right w-24">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {invoicePreviewData.items.map((row) => {
                        const isExtra = row.description === "Additional charge";
                        const badgeLabel =
                          row.itemType === "spare_part"
                            ? "SPARE"
                            : isExtra
                              ? "EXTRA"
                              : "LABOUR";
                        const badgeClass =
                          row.itemType === "spare_part"
                            ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300"
                            : isExtra
                              ? "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300"
                              : "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300";
                        return (
                          <tr key={row.id} className="hover:bg-muted/20">
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${badgeClass}`}
                              >
                                {badgeLabel}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-foreground">{row.name}</div>
                              {row.description && (
                                <div className="text-[10px] text-muted-foreground">
                                  {row.description}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2 text-center font-mono">{row.quantity}</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
                              ₹{Number(row.unitPrice || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="px-3 py-2 text-center font-mono text-muted-foreground">
                              {Number(row.gstRate || 0)}%
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-foreground">
                              ₹{Number(row.lineTotal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="border-t bg-muted/15 px-3.5 py-2">
                  <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 text-[11px]">
                    {invoicePreviewData.taxTotal > 0 && (
                      <div className="text-muted-foreground">
                        GST:{" "}
                        <strong className="font-mono text-foreground">
                          ₹{invoicePreviewData.taxTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </strong>
                      </div>
                    )}
                    {invoicePreviewData.discountTotal > 0 && (
                      <div className="text-muted-foreground">
                        Discount:{" "}
                        <strong className="font-mono text-emerald-700">
                          -₹{invoicePreviewData.discountTotal.toLocaleString("en-IN")}
                        </strong>
                      </div>
                    )}
                    <div className="text-muted-foreground">
                      Total:{" "}
                      <strong className="font-mono text-foreground">
                        ₹{totalBill.toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Field Agent Start & Completion Notes */}
            {fullService && (
              <ServiceVerificationBadges
                productVerified={fullService.productVerified}
                barcodeVerified={fullService.barcodeVerified}
                barcodeVerificationMethod={fullService.barcodeVerificationMethod}
                verifiedSerialCode={fullService.verifiedSerialCode}
                serialNumber={fullService.serialNumber}
                status={fullService.status}
              />
            )}

            {fullService && (fullService.internalNotes || fullService.completionNotes) && (
              <div className="rounded-lg border bg-card overflow-hidden text-xs">
                <div className="border-b bg-muted/30 px-3.5 py-2 font-bold text-foreground">
                  Field Agent Work &amp; Verification Notes
                </div>
                <div className="divide-y divide-border/60">
                  {fullService.internalNotes && (
                    <div className="px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 text-[11px]">
                      <span className="font-semibold text-muted-foreground">Start / Dispatch Notes</span>
                      <span className="text-foreground leading-relaxed">{fullService.internalNotes}</span>
                    </div>
                  )}
                  {fullService.completionNotes &&
                    parseCompletionNoteRows(fullService.completionNotes).map((row, idx) => (
                      <div
                        key={`${row.label}-${idx}`}
                        className="px-3.5 py-2 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 text-[11px] hover:bg-muted/15"
                      >
                        <span className="font-semibold text-muted-foreground">{row.label}</span>
                        <span className="text-foreground leading-relaxed break-words">{row.value}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Field Agent Uploaded Before & After Photos */}
            {fullService &&
              ((fullService.startImages?.length ?? 0) > 0 ||
                (fullService.completeImages?.length ?? 0) > 0) && (
                <div className="rounded-lg border bg-card p-3 text-xs space-y-2.5">
                  <div className="font-bold text-foreground">Field Agent Service Photos</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(fullService.startImages?.length ?? 0) > 0 && (
                      <div>
                        <div className="mb-1 text-[11px] font-medium text-muted-foreground">
                          Before Work ({fullService.startImages?.length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {fullService.startImages?.map((img) => (
                            <a
                              key={img.mediaId}
                              href={img.url}
                              target="_blank"
                              rel="noreferrer"
                              className="h-16 w-16 overflow-hidden rounded-md border bg-muted hover:opacity-80 transition"
                            >
                              <img
                                src={img.url}
                                alt={img.originalName || "Before Work"}
                                className="h-full w-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                    {(fullService.completeImages?.length ?? 0) > 0 && (
                      <div>
                        <div className="mb-1 text-[11px] font-medium text-muted-foreground">
                          After Work ({fullService.completeImages?.length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {fullService.completeImages?.map((img) => (
                            <a
                              key={img.mediaId}
                              href={img.url}
                              target="_blank"
                              rel="noreferrer"
                              className="h-16 w-16 overflow-hidden rounded-md border bg-muted hover:opacity-80 transition"
                            >
                              <img
                                src={img.url}
                                alt={img.originalName || "After Work"}
                                className="h-full w-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

            {item.serviceCategory?.trim().toLowerCase() === "installation" && (
              <div className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3 space-y-2.5 dark:border-blue-900/50 dark:bg-blue-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Camera className="h-3.5 w-3.5 text-blue-600" />
                    <span>Update this image as the Customer Product&apos;s Installed Photo?</span>
                  </div>
                  <Badge
                    variant={
                      saveInstalledImage &&
                      (Boolean(overrideInstalledImageUrl) ||
                        (fullService?.completeImages?.length ?? 0) > 0)
                        ? "default"
                        : "secondary"
                    }
                    className="text-[10px]"
                  >
                    {saveInstalledImage &&
                    (Boolean(overrideInstalledImageUrl) ||
                      (fullService?.completeImages?.length ?? 0) > 0)
                      ? "Yes — Will update Product Photo"
                      : "No — Will not update product photo"}
                  </Badge>
                </div>

                {loadingFullService && !overrideInstalledImageUrl ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground py-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Loading installation photos...</span>
                  </div>
                ) : overrideInstalledImageUrl ? (
                  <div className="flex items-center gap-3">
                    <a
                      href={overrideInstalledImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-16 w-16 overflow-hidden rounded-md border-2 border-primary bg-muted shrink-0"
                    >
                      <img
                        src={overrideInstalledImageUrl}
                        alt="Replacement installation photo"
                        className="h-full w-full object-cover"
                      />
                    </a>
                    <div className="space-y-1 text-xs">
                      <p className="font-medium text-foreground">Replacement photo selected</p>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                          setOverrideInstalledImageUrl(null);
                          const firstImg = fullService?.completeImages?.[0];
                          setSelectedInstalledImageMediaId(firstImg?.mediaId ?? null);
                          setSaveInstalledImage(Boolean(firstImg));
                        }}
                      >
                        Revert to technician photo
                      </Button>
                    </div>
                  </div>
                ) : (fullService?.completeImages?.length ?? 0) > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-muted-foreground">
                      Select the technician&apos;s installation photo to appear in Customer Profile → Products → Installed Product Photo:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {fullService?.completeImages?.map((img) => {
                        const isSelected =
                          saveInstalledImage &&
                          (selectedInstalledImageMediaId
                            ? selectedInstalledImageMediaId === img.mediaId
                            : fullService.completeImages?.[0]?.mediaId === img.mediaId);
                        return (
                          <button
                            key={img.mediaId}
                            type="button"
                            onClick={() => {
                              setSelectedInstalledImageMediaId(img.mediaId);
                              setSaveInstalledImage(true);
                            }}
                            className={`relative h-16 w-16 overflow-hidden rounded-md border-2 bg-muted transition ${
                              isSelected
                                ? "border-primary ring-2 ring-primary/30"
                                : "border-border opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={img.url}
                              alt={img.originalName || "Installation photo"}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No technician installation photo uploaded. You can upload one below.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(Boolean(overrideInstalledImageUrl) ||
                    (fullService?.completeImages?.length ?? 0) > 0) && (
                    <div className="inline-flex rounded-md border bg-background p-0.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={saveInstalledImage ? "default" : "ghost"}
                        className="h-7 px-2.5 text-xs gap-1"
                        disabled={saving}
                        onClick={() => setSaveInstalledImage(true)}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Yes
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={!saveInstalledImage ? "destructive" : "ghost"}
                        className="h-7 px-2.5 text-xs gap-1"
                        disabled={saving}
                        onClick={() => setSaveInstalledImage(false)}
                      >
                        <Trash2 className="h-3 w-3" />
                        No
                      </Button>
                    </div>
                  )}

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition">
                    {uploadingReplacementPhoto ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {uploadingReplacementPhoto ? "Uploading..." : "Re-upload Photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploadingReplacementPhoto || saving}
                      onChange={handleReplacementPhotoUpload}
                    />
                  </label>
                </div>
              </div>
            )}

            {(item.shortfallReason || item.shortfallSettlementNotes) && (
              <div className="rounded-lg border border-amber-300/60 bg-amber-50/60 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200 space-y-0.5">
                {item.shortfallReason && (
                  <div>
                    <span className="font-semibold">Shortfall Reason: </span>
                    {item.shortfallReason}
                  </div>
                )}
                {item.shortfallSettlementNotes && (
                  <div>
                    <span className="font-semibold">Closing Remarks: </span>
                    {item.shortfallSettlementNotes}
                  </div>
                )}
              </div>
            )}

            {isZeroBill ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-semibold">
                    ₹0 Bill ({item.warrantyType} Service)
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-90">
                    Confirm that the service work was completed properly to move this call to Work
                    Complete.
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Collection &amp; Settlement Mode</Label>
                  <Select
                    value={channel}
                    onValueChange={(v) => setChannel(v as ApprovalCollectionChannel)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tech_handover">
                        Technician Cash Handover
                      </SelectItem>
                      <SelectItem value="direct_office">
                        Direct Payment to Office Account
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(channel === "tech_handover" || channel === "mixed") && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-lg border bg-muted/30 px-3 py-2 flex flex-col justify-center">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Collected by Agent (₹)
                        </span>
                        <span className="text-base font-bold text-foreground">
                          ₹{techCollected.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">
                          Handed Over to Office (₹)
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          max={techCollected}
                          placeholder="Enter amount"
                          value={officeVerifiedCash}
                          onChange={(e) => setOfficeVerifiedCash(e.target.value)}
                        />
                      </div>
                    </div>
                    {currentCustomerDue > 0 && (
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">
                          Customer Due Collected (₹)
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          max={maxDueCollectable}
                          value={customerDueCollected}
                          onChange={(e) => setCustomerDueCollected(e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                )}

                {officeVerifiedCash.trim() !== "" && shortfall > 0 && (
                  <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50/70 p-3 text-xs dark:bg-amber-950/30">
                    <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span>
                        ₹{shortfall.toLocaleString("en-IN")} Shortfall will be added to{" "}
                        {item.technicianName || "Technician"}&apos;s Staff Profile
                      </span>
                    </div>
                    <Select value={shortfallReason} onValueChange={setShortfallReason}>
                      <SelectTrigger className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SHORTFALL_REASONS.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {channel === "direct_office" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Direct Office (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={directOfficeAmount}
                          disabled={prevDirect > 0}
                          readOnly={prevDirect > 0}
                          className={prevDirect > 0 ? "bg-muted/60 font-mono" : undefined}
                          onChange={(e) => setDirectOfficeAmount(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Mode</Label>
                        <Select
                          value={directOfficeMode}
                          onValueChange={setDirectOfficeMode}
                          disabled={prevDirect > 0}
                        >
                          <SelectTrigger className={prevDirect > 0 ? "bg-muted/60" : undefined}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="UPI">UPI</SelectItem>
                            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                            <SelectItem value="Card">Card</SelectItem>
                            <SelectItem value="Cash">Cash at Office</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">UPI ID / Ref / UTR #</Label>
                        <Input
                          value={directOfficeRef}
                          disabled={prevDirect > 0}
                          readOnly={prevDirect > 0}
                          className={prevDirect > 0 ? "bg-muted/60 font-mono" : undefined}
                          onChange={(e) => setDirectOfficeRef(e.target.value)}
                          placeholder={prevDirect > 0 ? "Not provided" : "Optional"}
                        />
                      </div>
                    </div>

                    {(prevDirect > 0 || rawDirectOffice > 0) && (
                      <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                        <div className="text-xs font-semibold text-foreground">
                          Did you receive{" "}
                          <span className="font-mono font-bold">
                            ₹{(prevDirect > 0 ? prevDirect : rawDirectOffice).toLocaleString("en-IN")}
                          </span>{" "}
                          in the office account? <span className="text-destructive">*</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={directOfficeReceived === true ? "default" : "outline"}
                            className={
                              directOfficeReceived === true
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                : "text-xs font-semibold"
                            }
                            onClick={() => setDirectOfficeReceived(true)}
                          >
                            Yes, Received
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={directOfficeReceived === false ? "destructive" : "outline"}
                            className="text-xs font-semibold"
                            onClick={() => setDirectOfficeReceived(false)}
                          >
                            No, Not Received
                          </Button>
                        </div>
                        {directOfficeReceived === false && (
                          <div className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50/80 px-2.5 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <span>
                              ₹{(prevDirect > 0 ? prevDirect : rawDirectOffice).toLocaleString("en-IN")} will be added to{" "}
                              <strong>Staff Submissions Pending</strong>.
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {remainingDueAfter > 0 && (
                  <div className="rounded-lg border border-amber-300/60 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    Remaining Customer Due:{" "}
                    <strong>₹{remainingDueAfter.toLocaleString("en-IN")}</strong> — approving will
                    mark this service <strong>Completed</strong> and track the due in{" "}
                    <strong>Customer Due Payments</strong>.
                  </div>
                )}
              </>
            )}

            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
              <NextServiceDateSelector
                value={nextServiceDate}
                onChange={setNextServiceDate}
                anchorDate={getTodayIstIso()}
                label="Next Service Date"
                required
                helperText="Mandatory: choose a quick duration or pick an exact Next Service Date before approving."
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Verification Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Office verification remarks..."
                rows={2}
              />
            </div>
          </div>

            <DialogFooter className="px-4 py-3 sm:px-6 border-t shrink-0 bg-background">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              {!isApproved && hasPermission("services:approve") && (
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmitApprove()}
                >
                  {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Approve &amp; Complete
                </Button>
              )}
            </DialogFooter>
      </DialogContent>
    </Dialog>

    <CompletedServiceDetailsModal
      open={detailsModalOpen}
      onOpenChange={setDetailsModalOpen}
      serviceRequest={fullService}
      productCategoryName={item.productCategoryName ?? null}
      initialMode={detailsModalMode}
    />

    {!isApproved && fullService && (
      <ServiceCompletionClosureModal
        open={correctModalOpen}
        onOpenChange={setCorrectModalOpen}
        serviceRequest={fullService}
        mode="edit"
        onSuccess={() => {
          setCorrectModalOpen(false);
          setRefreshToken((n) => n + 1);
          void onCorrected?.();
        }}
      />
    )}
    </>
  );
}

