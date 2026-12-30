import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { mastersService } from "@/features/masters/services/masters.service";
import {
  buildPaymentModeOptions,
  extractOptionRecords,
  type BillingPaymentMode,
} from "@/features/billing/utils/billing-line-items";
import { formatDateISO, formatDisplayDate } from "@/lib/date-utils";
import { creditNoteService } from "../services/credit-note.service";
import type {
  CreditNoteRecord,
  RefundCreditNoteResponse,
} from "@/types/credit-note.types";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Download,
  Loader2,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { useIdempotencyKey } from "@/hooks/useIdempotencyKey";
import { useCompanyBranding } from "@/features/settings";
import { exportRefundReceiptPdf } from "../utils/credit-note-receipt-pdf";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatInr = (n: number | undefined | null) => {
  if (n === undefined || n === null || Number.isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

const toPaise = (v: number | undefined | null): number => Math.round((Number(v) || 0) * 100);
const fromPaise = (p: number): number => Math.round(p) / 100;

export interface RefundCreditNoteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditNote: CreditNoteRecord | null;
  onSuccess: (result: RefundCreditNoteResponse) => void | Promise<void>;
}

export function RefundCreditNoteModal({
  open,
  onOpenChange,
  creditNote,
  onSuccess,
}: RefundCreditNoteModalProps) {
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingModes, setLoadingModes] = useState(false);

  const [requestedInput, setRequestedInput] = useState<string>("");
  const [selectedPayMode, setSelectedPayMode] = useState<string>("");
  const [refundDate, setRefundDate] = useState<string>(() => formatDateISO(new Date()));
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [retainToAdvance, setRetainToAdvance] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedResult, setCompletedResult] = useState<RefundCreditNoteResponse | null>(null);
  const { branding } = useCompanyBranding();

  const initializedIdRef = useRef<string | null>(null);
  const { getKey: getIdempotencyKey, reset: resetIdempotencyKey } = useIdempotencyKey("cn-refund");

  useEffect(() => {
    if (!open || !creditNote) {
      initializedIdRef.current = null;
      return;
    }
    if (initializedIdRef.current === creditNote.creditNoteId) return;
    initializedIdRef.current = creditNote.creditNoteId;

    const avail = Math.max(0, Number(creditNote.remainingCredit || 0));
    setRequestedInput(avail > 0 ? String(avail) : "");
    setSelectedPayMode(creditNote.paymentMode || "");
    setRefundDate(formatDateISO(new Date()));
    setReferenceNo("");
    setNotes("");
    setRetainToAdvance(false);
    setCompletedResult(null);
  }, [open, creditNote]);

  useEffect(() => {
    if (!open || paymentModes.length > 0) return;
    let active = true;
    setLoadingModes(true);
    mastersService
      .getOptions("payment-modes")
      .then((res) => {
        if (!active) return;
        const rows = extractOptionRecords(res);
        setPaymentModes(buildPaymentModeOptions(rows));
      })
      .catch(() => {
        if (!active) return;
        setPaymentModes([]);
      })
      .finally(() => {
        if (active) setLoadingModes(false);
      });
    return () => {
      active = false;
    };
  }, [open, paymentModes.length]);

  const activePayMode = selectedPayMode || paymentModes[0]?.name || "";

  const calc = useMemo(() => {
    if (!creditNote) {
      return {
        originalAmount: 0,
        amountReceived: 0,
        alreadyUsedOrRefunded: 0,
        eligibleForRefund: 0,
        unsettledAmount: 0,
        requestedAmount: 0,
        actualRefundAmount: 0,
        isExceedingReceived: false,
        remainingRefundableAfter: 0,
        canRetainRemaining: false,
        retainedToAdvance: 0,
      };
    }

    const originalPaise = Math.max(0, toPaise(creditNote.grandTotal));
    const receivedPaise = Math.max(0, toPaise(creditNote.creditAmount));
    const eligiblePaise = Math.max(0, toPaise(creditNote.remainingCredit));
    const usedOrRefundedPaise = Math.max(0, receivedPaise - eligiblePaise);
    const unsettledPaise =
      creditNote.noteType !== "direct" && creditNote.status !== "Invoiced"
        ? Math.max(0, originalPaise - receivedPaise)
        : 0;

    const parsedReq = Number(requestedInput);
    const rawReqPaise =
      Number.isFinite(parsedReq) && parsedReq > 0 ? toPaise(parsedReq) : 0;
    const isExceedingReceived = rawReqPaise > eligiblePaise;
    const actualRefundPaise = Math.min(rawReqPaise, eligiblePaise);
    const remainingAfterPaise = Math.max(0, eligiblePaise - actualRefundPaise);
    const isDirectAdvance = creditNote.noteType === "direct";
    const isPartialRefund = actualRefundPaise > 0 && remainingAfterPaise > 0;
    const canRetainRemaining = !isDirectAdvance && isPartialRefund;
    const retainedPaise = canRetainRemaining && retainToAdvance ? remainingAfterPaise : 0;
    const remainingOpenPaise = Math.max(0, remainingAfterPaise - retainedPaise);

    return {
      originalAmount: fromPaise(originalPaise),
      amountReceived: fromPaise(receivedPaise),
      alreadyUsedOrRefunded: fromPaise(usedOrRefundedPaise),
      eligibleForRefund: fromPaise(eligiblePaise),
      unsettledAmount: fromPaise(unsettledPaise),
      requestedAmount: fromPaise(rawReqPaise),
      actualRefundAmount: fromPaise(actualRefundPaise),
      isExceedingReceived,
      remainingRefundableAfter: fromPaise(remainingOpenPaise),
      canRetainRemaining,
      retainedToAdvance: fromPaise(retainedPaise),
    };
  }, [creditNote, requestedInput, retainToAdvance]);

  const handleSubmit = async () => {
    if (!creditNote || isSubmitting) return;
    const parsedReq = Number(requestedInput);
    if (!Number.isFinite(parsedReq) || calc.actualRefundAmount <= 0) {
      toast.error("Enter a valid refund amount greater than ₹0.");
      return;
    }
    if (!activePayMode) {
      toast.error("Please select a refund payment mode.");
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedMode = paymentModes.find((m) => m.name === activePayMode);
      const paymentModeId =
        matchedMode?.id && UUID_REGEX.test(matchedMode.id) ? matchedMode.id : null;
      const payload = {
        requestedAmount: calc.actualRefundAmount,
        refundAmount: calc.actualRefundAmount,
        retainRemainingAsAdvance: calc.canRetainRemaining && retainToAdvance,
        paymentModeId,
        paymentMode: activePayMode,
        referenceNo: referenceNo.trim() || null,
        refundDate,
        notes: notes.trim() || null,
      };
      // Reuse the same key when the user retries an identical refund so the
      // server can de-duplicate a request that succeeded but timed out client-side.
      const idempotencyKey = getIdempotencyKey(
        JSON.stringify([creditNote.creditNoteId, payload])
      );

      const result = await creditNoteService.refund(creditNote.creditNoteId, {
        ...payload,
        idempotencyKey,
      });

      resetIdempotencyKey();
      setCompletedResult(result);
      await onSuccess(result);
      toast.success(
        `Refund ${result.receiptNumber} recorded for ${formatInr(result.refund.refundAmount)}.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to process refund";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        {completedResult ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Refund Settled — {completedResult.receiptNumber}
              </DialogTitle>
              <DialogDescription>
                Credit Note {completedResult.creditNote.code} updated on{" "}
                {formatDisplayDate(completedResult.refund.refundDate)}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2.5 rounded-lg border bg-card p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Receipt Number</span>
                <span className="font-mono font-semibold">{completedResult.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount Refunded</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {formatInr(completedResult.refund.refundAmount)} ({completedResult.refund.paymentMode})
                </span>
              </div>
              {completedResult.refund.retainedToAdvanceAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Retained in Advance Payments</span>
                  <span className="font-semibold text-sky-700 dark:text-sky-400">
                    {formatInr(completedResult.refund.retainedToAdvanceAmount)}
                  </span>
                </div>
              )}
              {completedResult.refund.unsettledBalanceSnapshot > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unsettled Product Balance</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {formatInr(completedResult.refund.unsettledBalanceSnapshot)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2">
                <span className="text-muted-foreground">Credit Note Status</span>
                <Badge variant="outline">
                  {completedResult.refund.retainedToAdvanceAmount > 0
                    ? `${completedResult.creditNote.status} (${formatInr(completedResult.refund.refundAmount)} Given · ${formatInr(completedResult.refund.retainedToAdvanceAmount)} → Advance)`
                    : `100% ${completedResult.creditNote.status}`}
                </Badge>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={async () => {
                  const summary = [
                    `Refund Receipt: ${completedResult.receiptNumber}`,
                    `Credit Note: ${completedResult.creditNote.code}`,
                    `Customer: ${completedResult.creditNote.customerName}`,
                    `Refunded: ${formatInr(completedResult.refund.refundAmount)} (${completedResult.refund.paymentMode})`,
                    completedResult.refund.retainedToAdvanceAmount > 0
                      ? `Moved to Advance: ${formatInr(completedResult.refund.retainedToAdvanceAmount)}`
                      : null,
                    `Status: ${completedResult.creditNote.status}`,
                  ]
                    .filter(Boolean)
                    .join("\n");
                  try {
                    await navigator.clipboard.writeText(summary);
                    toast.success("Refund receipt summary copied to clipboard.");
                  } catch {
                    toast.error("Unable to copy summary.");
                  }
                }}
              >
                <Share2 className="mr-1.5 h-4 w-4" />
                Share Summary
              </Button>
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => {
                  try {
                    exportRefundReceiptPdf(completedResult, {
                      name: branding.companyName,
                      phone: branding.companyPhone,
                      email: branding.companyEmail,
                      address: [branding.addressLine1, branding.addressLine2]
                        .filter(Boolean)
                        .join(", ") || undefined,
                      gstin: branding.gstin || undefined,
                    });
                    toast.success(`Downloaded ${completedResult.receiptNumber}.pdf`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to generate PDF");
                  }
                }}
              >
                <Download className="mr-1.5 h-4 w-4" />
                Download PDF
              </Button>
              <Button className="cursor-pointer" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5 text-primary" />
                Refund / Return Amount — {creditNote?.code}
              </DialogTitle>
              <DialogDescription>
                Refunds are strictly capped at money actually received from the customer.
              </DialogDescription>
            </DialogHeader>

            {creditNote && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5 rounded-lg border bg-muted/20 p-3 text-xs">
                  <div>
                    <div className="text-muted-foreground">Original Credit Note Amount</div>
                    <div className="text-sm font-bold text-foreground">
                      {formatInr(calc.originalAmount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Amount Already Received</div>
                    <div className="text-sm font-bold text-foreground">
                      {formatInr(calc.amountReceived)}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Amount Eligible for Refund</div>
                    <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {formatInr(calc.eligibleForRefund)}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Remaining / Unsettled Amount</div>
                    <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {formatInr(calc.unsettledAmount)}
                    </div>
                  </div>
                </div>

                {calc.isExceedingReceived && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-400/60 bg-amber-50/70 p-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      Requested {formatInr(calc.requestedAmount)}, but only{" "}
                      <strong>{formatInr(calc.eligibleForRefund)}</strong> was received. Refund
                      will be capped at <strong>{formatInr(calc.actualRefundAmount)}</strong>
                      {calc.unsettledAmount > 0
                        ? ` and ${formatInr(calc.unsettledAmount)} will remain unsettled on this product-linked credit note.`
                        : "."}
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Amount to Return (₹) *</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={requestedInput}
                      onChange={(e) => setRequestedInput(e.target.value)}
                      placeholder="0.00"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 cursor-pointer px-2 text-[11px]"
                        onClick={() =>
                          setRequestedInput(String(Math.round((calc.eligibleForRefund / 2) * 100) / 100))
                        }
                      >
                        50%
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 cursor-pointer px-2 text-[11px]"
                        onClick={() => setRequestedInput(String(calc.eligibleForRefund))}
                      >
                        Full Eligible ({formatInr(calc.eligibleForRefund)})
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Refund Mode *</Label>
                    <Select
                      value={activePayMode}
                      onValueChange={setSelectedPayMode}
                      disabled={loadingModes && paymentModes.length === 0}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={loadingModes ? "Loading..." : "Select refund mode..."}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentModes.map((m) => (
                          <SelectItem key={m.id} value={m.name}>
                            {m.name}
                          </SelectItem>
                        ))}
                        {activePayMode && !paymentModes.some((m) => m.name === activePayMode) && (
                          <SelectItem value={activePayMode}>{activePayMode}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Refund Date</Label>
                    <Input
                      type="date"
                      value={refundDate}
                      onChange={(e) => setRefundDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Reference No.</Label>
                    <Input
                      placeholder="UTR / UPI / Txn ID"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                    />
                  </div>
                </div>

                {creditNote.noteType !== "direct" && (
                  <div className="flex items-start gap-2.5 rounded-md border bg-muted/20 p-2.5 text-xs">
                    <Checkbox
                      id="retain-advance-chk"
                      checked={calc.canRetainRemaining && retainToAdvance}
                      onCheckedChange={(checked) => setRetainToAdvance(Boolean(checked))}
                      disabled={!calc.canRetainRemaining}
                    />
                    <label
                      htmlFor="retain-advance-chk"
                      className={calc.canRetainRemaining ? "text-foreground cursor-pointer" : "text-muted-foreground"}
                    >
                      <span className="font-semibold">
                        Move remaining eligible balance to Customer Advance Payments
                      </span>
                      <div className="text-muted-foreground">
                        {!calc.canRetainRemaining
                          ? "Enter a partial amount to optionally transfer the remainder to Advance Payments."
                          : retainToAdvance
                            ? `${formatInr(calc.retainedToAdvance)} will move to Customer Advance Payments and close this Credit Note.`
                            : `Leave unchecked to keep ${formatInr(calc.remainingRefundableAfter)} open on this Credit Note (Partially Refunded).`}
                      </div>
                    </label>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>Notes / Reason</Label>
                  <Textarea
                    rows={2}
                    placeholder="Optional notes for accounts & customer receipt..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-center text-xs">
                  <div>
                    <div className="text-muted-foreground">Returning Now</div>
                    <div className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatInr(calc.actualRefundAmount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">To Advance</div>
                    <div className="font-bold text-sky-700 dark:text-sky-400">
                      {formatInr(calc.retainedToAdvance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Credit Note Balance</div>
                    <div className="font-bold text-foreground">
                      {calc.remainingRefundableAfter > 0
                        ? formatInr(calc.remainingRefundableAfter)
                        : "₹0 (Closed)"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
                className="cursor-pointer"
              >
                Close
              </Button>
              <Button
                disabled={isSubmitting || calc.actualRefundAmount <= 0}
                onClick={() => void handleSubmit()}
                className="cursor-pointer"
              >
                {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Confirm Refund ({formatInr(calc.actualRefundAmount)})
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
