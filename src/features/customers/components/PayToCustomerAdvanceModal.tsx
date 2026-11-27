import { useEffect, useMemo, useState } from "react";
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
import { paymentService } from "@/features/finance/services/payment.service";
import { formatDateISO } from "@/lib/date-utils";
import type {
  CustomerAdvanceSummary,
  PayCustomerAdvanceResult,
} from "@/types/payment.types";
import { AlertTriangle, Banknote, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useIdempotencyKey } from "@/hooks/useIdempotencyKey";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatInr = (n: number | undefined | null) => {
  if (n === undefined || n === null || Number.isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

export interface PayToCustomerAdvanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  customerName: string;
  advanceSummary: CustomerAdvanceSummary | null;
  onSuccess: (result: PayCustomerAdvanceResult) => void | Promise<void>;
}

export function PayToCustomerAdvanceModal({
  open,
  onOpenChange,
  customerId,
  customerName,
  advanceSummary,
  onSuccess,
}: PayToCustomerAdvanceModalProps) {
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingModes, setLoadingModes] = useState(false);

  const [amountInput, setAmountInput] = useState<string>("");
  const [selectedPayMode, setSelectedPayMode] = useState<string>("");
  const [refundDate, setRefundDate] = useState<string>(() => formatDateISO(new Date()));
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { getKey: getIdempotencyKey, reset: resetIdempotencyKey } = useIdempotencyKey("adv-payout");

  useEffect(() => {
    if (!open || !advanceSummary) return;
    setAmountInput(
      advanceSummary.eligibleAdvanceBalance > 0
        ? String(advanceSummary.eligibleAdvanceBalance)
        : ""
    );
    setRefundDate(formatDateISO(new Date()));
    setReferenceNo("");
    setNotes("");
  }, [open, advanceSummary]);

  useEffect(() => {
    if (!open || paymentModes.length > 0) return;
    let active = true;
    setLoadingModes(true);
    mastersService
      .list("payment-modes", { limit: 100 })
      .then((res) => {
        if (!active) return;
        setPaymentModes(buildPaymentModeOptions(extractOptionRecords(res)));
      })
      .catch(() => {
        if (active) setPaymentModes([]);
      })
      .finally(() => {
        if (active) setLoadingModes(false);
      });
    return () => {
      active = false;
    };
  }, [open, paymentModes.length]);

  const activePayMode = selectedPayMode || paymentModes[0]?.name || "";
  const eligible = Math.max(0, Number(advanceSummary?.eligibleAdvanceBalance || 0));
  const lockedProduct = Math.max(0, Number(advanceSummary?.lockedProductCreditBalance || 0));

  const parsedAmount = useMemo(() => {
    const val = Number(amountInput) || 0;
    return Math.round(val * 100) / 100;
  }, [amountInput]);

  const isOver = parsedAmount > eligible;
  const remainingAfter = Math.max(0, Math.round((eligible - Math.min(parsedAmount, eligible)) * 100) / 100);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (parsedAmount <= 0) {
      toast.error("Enter a refund amount greater than ₹0.");
      return;
    }
    if (isOver) {
      toast.error(
        `Cannot pay ${formatInr(parsedAmount)}. Maximum eligible advance is ${formatInr(eligible)}.`
      );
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
        refundAmount: parsedAmount,
        paymentModeId,
        paymentMode: activePayMode,
        referenceNo: referenceNo.trim() || null,
        refundDate,
        notes: notes.trim() || null,
      };
      // Reuse the same key when the user retries an identical payout so the
      // server can de-duplicate a request that succeeded but timed out client-side.
      const idempotencyKey = getIdempotencyKey(JSON.stringify([customerId, payload]));

      const result = await paymentService.refundCustomerAdvance(customerId, {
        ...payload,
        idempotencyKey,
      });

      resetIdempotencyKey();
      await onSuccess(result);
      toast.success(
        `Paid ${formatInr(result.refund.refundAmount)} to ${customerName} (${result.refund.code}).`
      );
      onOpenChange(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to process advance payout";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            Pay to Customer — {customerName}
          </DialogTitle>
          <DialogDescription>
            Refund available general advance balance. Active product-linked credit notes remain
            isolated and must be settled individually.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-emerald-500/10 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Available Eligible Advance Balance
              </span>
              <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {formatInr(eligible)}
              </span>
            </div>
            {advanceSummary && (
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-emerald-500/20 pt-2 text-[11px]">
                <div>
                  <div className="text-muted-foreground">Direct CNs</div>
                  <div className="font-semibold">
                    {formatInr(advanceSummary.breakdown.directCreditNotesBalance)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Retained Advance</div>
                  <div className="font-semibold">
                    {formatInr(advanceSummary.breakdown.retainedFromProductCnsBalance)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Unallocated Receipts</div>
                  <div className="font-semibold">
                    {formatInr(advanceSummary.breakdown.unallocatedPaymentsBalance)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {lockedProduct > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/60 bg-amber-50/70 p-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>{formatInr(lockedProduct)}</strong> in active{" "}
                <strong>Product-Linked Credit Notes</strong> is excluded from this payout and
                stays linked to its product/order. Use{" "}
                <strong>Refund / Return Amount</strong> on that credit note to settle it.
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Refund Amount (₹) *</Label>
              <Input
                type="number"
                min={0}
                max={eligible}
                step="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
              />
              <div className="flex gap-1.5 pt-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 cursor-pointer px-2 text-[11px]"
                  onClick={() => setAmountInput(String(Math.round((eligible / 2) * 100) / 100))}
                >
                  50%
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 cursor-pointer px-2 text-[11px]"
                  onClick={() => setAmountInput(String(eligible))}
                >
                  Full ({formatInr(eligible)})
                </Button>
              </div>
              {isOver && (
                <p className="text-[11px] font-medium text-destructive">
                  Exceeds eligible advance ({formatInr(eligible)}).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Refund Payment Mode *</Label>
              <Select
                value={activePayMode}
                onValueChange={setSelectedPayMode}
                disabled={loadingModes && paymentModes.length === 0}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={loadingModes ? "Loading..." : "Select payment mode..."}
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
              <Label>Payout Date</Label>
              <Input
                type="date"
                value={refundDate}
                onChange={(e) => setRefundDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Reference No.</Label>
              <Input
                placeholder="UTR / UPI / Cheque No."
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Remarks</Label>
            <Textarea
              rows={2}
              placeholder="Reason or payout remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-xs">
            <span className="text-muted-foreground">Remaining Advance After Payout</span>
            <span className="font-bold text-foreground">{formatInr(remainingAfter)}</span>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            disabled={isSubmitting || parsedAmount <= 0 || isOver || eligible <= 0}
            onClick={() => void handleSubmit()}
            className="cursor-pointer"
          >
            {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Pay {formatInr(Math.min(parsedAmount, eligible))} & Generate Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
