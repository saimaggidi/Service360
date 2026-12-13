import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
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
import type {
  ApprovalCollectionChannel,
  ApproveAndSettlePayload,
  WorkQueueItemDto,
} from "@/types/service-work-queue.types";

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
  const parsedDirectOffice = Math.max(0, Number(directOfficeAmount) || 0);
  const parsedDueCollected = Math.max(0, Number(customerDueCollected) || 0);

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[88dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden p-0">
        <DialogHeader className="px-4 pt-3 pb-3 sm:px-6 sm:pt-5 border-b shrink-0 pr-10">
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>Office Verification &amp; Approval</span>
            <Badge variant="outline" className="font-mono text-xs">
              {item.srNumber}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            {item.customerName} Â· {item.equipment || item.serviceCategory} Â· Tech:{" "}
            <strong>{item.technicianName || "Unassigned"}</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Action Mode Switch */}
        <div className="flex flex-wrap gap-2 border-b px-4 py-2.5 sm:px-6 sm:py-3 shrink-0">
          <Button
            type="button"
            size="sm"
            variant={mode === "approve" ? "default" : "outline"}
            onClick={() => setMode("approve")}
            className="gap-1.5 text-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verify &amp; Approve
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "reject" ? "destructive" : "outline"}
            onClick={() => setMode("reject")}
            className="gap-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Send Back to Assigned
          </Button>
        </div>

        {mode === "reject" ? (
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 space-y-3">
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
              Returning this service call to <strong>Assigned</strong> lets the technician revisit
              and complete the pending work.
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Reason for Sending Back</Label>
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Describe what still needs to be completed or verified..."
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={rejectReason.trim().length < 3 || saving}
                onClick={() => void handleSubmitReject()}
              >
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Send Back to Assigned
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <>
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
            {/* Financial Snapshot */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-lg border bg-muted/30 p-2.5 text-center text-xs">
              <div>
                <div className="text-[10px] uppercase text-muted-foreground">Bill</div>
                <div className="font-bold">â‚¹{totalBill.toLocaleString("en-IN")}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted-foreground">Cust Paid</div>
                <div className="font-bold text-foreground">
                  â‚¹{prevPaid.toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted-foreground">Paid to Office</div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  â‚¹{(
                    (Number(item.officeVerifiedCash || 0) > 0
                      ? Number(item.officeVerifiedCash)
                      : Number(item.cashHandedOver || 0)) + prevDirect
                  ).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted-foreground">Tech Pending</div>
                <div className="font-bold text-amber-600 dark:text-amber-400">
                  â‚¹{Math.max(Number(item.cashShortfall || 0), shortfall).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted-foreground">Cust Due</div>
                <div className="font-bold text-destructive">
                  â‚¹{currentCustomerDue.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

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
              <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Completion Notes: </span>
                {item.completionNotes}
              </div>
            )}

            {isZeroBill ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-semibold">
                    â‚¹0 Bill ({item.warrantyType} Service)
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
                        Direct Payment to Office Account (Tech â‚¹0)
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
                        Handed Over to Office (â‚¹)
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
                          Customer Due Collected (â‚¹)
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          max={currentCustomerDue}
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
                        â‚¹{shortfall.toLocaleString("en-IN")} Shortfall will be added to{" "}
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
                      <Label className="text-xs font-semibold">Direct Office (â‚¹)</Label>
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
                    Remaining Customer Due: <strong>â‚¹{remainingDueAfter.toLocaleString("en-IN")}</strong>{" "}
                    â€” this call will stay in <strong>Pending Approval</strong> under Customer Due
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
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

