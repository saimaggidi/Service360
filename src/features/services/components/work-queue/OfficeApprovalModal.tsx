import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Loader2, Receipt, RotateCcw } from "lucide-react";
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
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type {
  ApprovalCollectionChannel,
  ApproveAndSettlePayload,
  WorkQueueItemDto,
} from "@/types/service-work-queue.types";
import { CompletedServiceDetailsModal } from "../CompletedServiceDetailsModal";
import { ServiceVerificationBadges } from "../ServiceVerificationBadges";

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
}

function parseCompletionNoteRows(notes: string): Array<{ label: string; value: string }> {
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
      label: idx === 0 ? "Status" : "Notes",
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
}: OfficeApprovalModalProps) {
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const [channel, setChannel] = useState<ApprovalCollectionChannel>("amc_warranty_zero");
  const [officeVerifiedCash, setOfficeVerifiedCash] = useState("0");
  const [directOfficeAmount, setDirectOfficeAmount] = useState("0");
  const [directOfficeMode, setDirectOfficeMode] = useState("UPI");
  const [directOfficeRef, setDirectOfficeRef] = useState("");
  const [customerDueCollected, setCustomerDueCollected] = useState("0");
  const [shortfallReason, setShortfallReason] = useState(SHORTFALL_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [fullService, setFullService] = useState<CustomerServiceRequest | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [detailsModalMode, setDetailsModalMode] = useState<"details" | "invoice">("invoice");

  useEffect(() => {
    if (!open || !item?.id) {
      setFullService(null);
      return;
    }
    let cancelled = false;
    customerServiceRequestService
      .getById(item.id)
      .then((res) => {
        if (!cancelled) setFullService(res);
      })
      .catch(() => {
        if (!cancelled) setFullService(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, item?.id]);

  const totalBill = item ? Number(item.totalCharges || 0) : 0;
  const prevDirect = item ? Number(item.directOfficeAmount || 0) : 0;
  const prevPaid = item ? Number(item.amountCollected || 0) : 0;
  const techCollected = Math.max(0, prevPaid - prevDirect);
  const currentCustomerDue = item ? Number(item.amountDue || 0) : 0;
  const isZeroBill = totalBill === 0 && prevPaid === 0 && currentCustomerDue === 0;

  useEffect(() => {
    if (!item || !open) return;
    setMode("approve");
    setNotes("");
    setRejectReason("");
    setDirectOfficeRef("");
    setDirectOfficeMode("UPI");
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
      setOfficeVerifiedCash(String(preVerified > 0 ? Math.min(preVerified, techCollected) : techCollected));
      setDirectOfficeAmount("0");
      setCustomerDueCollected("0");
    } else {
      setChannel("direct_office");
      setOfficeVerifiedCash("0");
      setDirectOfficeAmount(String(currentCustomerDue > 0 ? currentCustomerDue : prevDirect));
      setCustomerDueCollected("0");
    }
  }, [item, open, totalBill, prevPaid, currentCustomerDue, techCollected]);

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

  const handleSubmitApprove = async () => {
    setSaving(true);
    try {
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
        customerDueCollected:
          channel === "tech_handover" || channel === "mixed" ? parsedDueCollected : 0,
        shortfallReason: shortfall > 0 ? shortfallReason : undefined,
        notes: notes.trim() || undefined,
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
          </DialogTitle>
          <DialogDescription>
            {item.customerName} · {item.equipment || item.serviceCategory} · Tech:{" "}
            <strong>{item.technicianName || "Unassigned"}</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Action Bar: Verify & Approve + Invoice / Details Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-6 sm:py-3 shrink-0 bg-muted/15">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <CheckCircle2 className="h-4 w-4" />
            <span>Verify &amp; Approve Settlement</span>
          </div>

          {fullService && (
            <div className="flex items-center gap-2">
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
                    (Number(item.officeVerifiedCash || 0) > 0
                      ? Number(item.officeVerifiedCash)
                      : Number(item.cashHandedOver || 0)) + prevDirect
                  ).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Tech Pending</div>
                <div className="font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                  ₹{Math.max(Number(item.cashShortfall || 0), shortfall).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">Cust Due</div>
                <div className="font-bold tabular-nums text-destructive mt-0.5">
                  ₹{currentCustomerDue.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* Completed Service Breakdown (Bill #, Payment Mode, Totals) */}
            {fullService && (
              <div className="rounded-lg border bg-card p-3 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-1.5">
                  <span className="font-bold text-foreground">Completed Service Summary</span>
                  <div className="flex items-center gap-1.5">
                    {fullService.paymentMode && (
                      <Badge variant="secondary" className="text-[10px]">
                        Mode: {fullService.paymentMode}
                      </Badge>
                    )}
                    {fullService.manualBillNumber && (
                      <Badge variant="outline" className="font-mono text-[10px]">
                        Bill #{fullService.manualBillNumber}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5 text-[11px] text-muted-foreground">
                  <div>
                    Total Charges: <strong className="text-foreground">₹{Number(fullService.totalCharges || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    Paid: <strong className="text-emerald-700">₹{Number(fullService.customerPaidAmount || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    Balance Due: <strong className="text-destructive">₹{Number(fullService.customerBalanceDue || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    Bill Date: <strong className="text-foreground">{fullService.billDate || fullService.completedDate?.slice(0, 10) || "—"}</strong>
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
              <div className="rounded-lg border bg-card p-3 text-xs space-y-2">
                <div className="font-bold text-foreground">Field Agent Work &amp; Verification Notes</div>
                {fullService.internalNotes && (
                  <div className="rounded-md bg-muted/40 p-2.5 text-[11px] whitespace-pre-line">
                    <span className="font-semibold text-foreground block mb-0.5">
                      Start / Dispatch Notes
                    </span>
                    <span className="text-muted-foreground">{fullService.internalNotes}</span>
                  </div>
                )}
                {fullService.completionNotes && (
                  <div className="rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 p-2.5 text-[11px] whitespace-pre-line">
                    <span className="font-semibold text-emerald-900 dark:text-emerald-200 block mb-0.5">
                      After-Work Completion Description
                    </span>
                    <span className="text-emerald-950 dark:text-emerald-100">
                      {fullService.completionNotes}
                    </span>
                  </div>
                )}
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

            {item.completionNotes && (
              <div className="rounded-lg border bg-card overflow-hidden">
                <div className="bg-muted/40 px-3 py-1.5 border-b text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Completion Summary
                </div>
                <table className="w-full text-xs">
                  <tbody className="divide-y">
                    {parseCompletionNoteRows(item.completionNotes).map((row, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="px-3 py-2 font-semibold text-muted-foreground w-36 align-top whitespace-nowrap">
                          {row.label}
                        </td>
                        <td className="px-3 py-2 text-foreground">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
                        Direct Payment to Office Account (Tech ₹0)
                      </SelectItem>
                      <SelectItem value="mixed">
                        Mixed (Tech Handover + Direct Office / Due Collection)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(channel === "tech_handover" || channel === "mixed") && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">
                        Handed Over to Office (₹)
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        max={techCollected}
                        value={officeVerifiedCash}
                        onChange={(e) => setOfficeVerifiedCash(e.target.value)}
                      />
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

                {shortfall > 0 && (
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

                {(channel === "direct_office" || channel === "mixed") && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Direct Office (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={directOfficeAmount}
                        onChange={(e) => setDirectOfficeAmount(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Mode</Label>
                      <Select value={directOfficeMode} onValueChange={setDirectOfficeMode}>
                        <SelectTrigger>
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
                      <Label className="text-xs font-semibold">Ref / UTR #</Label>
                      <Input
                        value={directOfficeRef}
                        onChange={(e) => setDirectOfficeRef(e.target.value)}
                        placeholder="Optional"
                      />
                    </div>
                  </div>
                )}

                {remainingDueAfter > 0 && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    Remaining Customer Due: <strong>₹{remainingDueAfter.toLocaleString("en-IN")}</strong>{" "}
                    — this call will stay in <strong>Pending Approval</strong> under Customer Due
                    until settled.
                  </div>
                )}
              </>
            )}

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
              <Button
                type="button"
                disabled={saving}
                onClick={() => void handleSubmitApprove()}
              >
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                {remainingDueAfter > 0 ? "Save Partial Verification" : "Approve & Complete"}
              </Button>
            </DialogFooter>
      </DialogContent>
    </Dialog>

    <CompletedServiceDetailsModal
      open={detailsModalOpen}
      onOpenChange={setDetailsModalOpen}
      serviceRequest={fullService}
      initialMode={detailsModalMode}
    />
    </>
  );
}

