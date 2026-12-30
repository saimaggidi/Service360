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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  BadgeIndianRupee,
  CalendarClock,
  CheckCircle2,
  Loader2,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDateISO, formatDisplayDate } from "@/lib/date-utils";
import { mastersService } from "@/features/masters/services/masters.service";
import {
  buildPaymentModeOptions,
  extractOptionRecords,
  type BillingPaymentMode,
} from "@/features/billing/utils/billing-line-items";
import { creditNoteService } from "../services/credit-note.service";
import { computeConversionPreview } from "../utils/credit-note-helpers";
import type {
  ConvertCreditNotePayload,
  ConvertToInvoiceResponse,
  CreditNoteRecord,
} from "@/types/credit-note.types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatInr = (n: number | undefined | null) => {
  if (n === undefined || n === null || Number.isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

const getDefaultDueDateISO = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return formatDateISO(d);
};

export interface ConvertCreditNoteToInvoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditNote: CreditNoteRecord | null;
  onSuccess: (result: ConvertToInvoiceResponse) => void | Promise<void>;
}

export function ConvertCreditNoteToInvoiceModal({
  open,
  onOpenChange,
  creditNote,
  onSuccess,
}: ConvertCreditNoteToInvoiceModalProps) {
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingModes, setLoadingModes] = useState(false);

  const [collectAmountInput, setCollectAmountInput] = useState<string>("");
  const [selectedPayMode, setSelectedPayMode] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(() => formatDateISO(new Date()));
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>(getDefaultDueDateISO);
  const [dueNote, setDueNote] = useState<string>("");
  const [invoiceNotes, setInvoiceNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initializedForIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !creditNote) {
      initializedForIdRef.current = null;
      return;
    }

    if (initializedForIdRef.current === creditNote.creditNoteId) {
      return;
    }
    initializedForIdRef.current = creditNote.creditNoteId;

    const initialPreview = computeConversionPreview(creditNote, 0);
    setCollectAmountInput(
      initialPreview.remainingBeforeCollection > 0
        ? String(initialPreview.remainingBeforeCollection)
        : "0"
    );
    setPaymentDate(formatDateISO(new Date()));
    setReferenceNo("");
    setDueDate(getDefaultDueDateISO());
    setDueNote("");
    setInvoiceNotes(creditNote.notes || "");

    let isMounted = true;
    async function loadModes() {
      setLoadingModes(true);
      try {
        const res = await mastersService.getOptions("payment-modes");
        if (!isMounted) return;
        const modes = buildPaymentModeOptions(extractOptionRecords(res));
        setPaymentModes(modes);
        const defaultName =
          modes.find((m) => m.isDefault)?.name ||
          creditNote?.paymentMode ||
          modes[0]?.name ||
          "";
        setSelectedPayMode(defaultName);
      } catch {
        if (isMounted) setPaymentModes([]);
      } finally {
        if (isMounted) setLoadingModes(false);
      }
    }

    void loadModes();
    return () => {
      isMounted = false;
    };
  }, [open, creditNote]);

  const activePayMode =
    selectedPayMode ||
    paymentModes.find((m) => m.isDefault)?.name ||
    paymentModes[0]?.name ||
    creditNote?.paymentMode ||
    "";

  const parsedCollectAmount = useMemo(() => {
    const n = parseFloat(collectAmountInput);
    return Number.isFinite(n) ? n : 0;
  }, [collectAmountInput]);

  const preview = useMemo(() => {
    if (!creditNote) {
      return {
        grandTotal: 0,
        appliedCredit: 0,
        remainingBeforeCollection: 0,
        requestedCollectAmount: 0,
        collectedNow: 0,
        excessAmount: 0,
        totalSettledOnInvoice: 0,
        finalBalanceDue: 0,
        requiresDueDate: false,
        isOverCollecting: false,
      };
    }
    return computeConversionPreview(creditNote, parsedCollectAmount);
  }, [creditNote, parsedCollectAmount]);

  if (!creditNote) return null;

  const todayISO = formatDateISO(new Date());
  const halfRemaining = Math.round(preview.remainingBeforeCollection / 2);

  const submitLabel =
    preview.remainingBeforeCollection === 0
      ? "Generate Paid Invoice"
      : preview.collectedNow > 0 && preview.finalBalanceDue === 0
        ? `Collect ${formatInr(preview.collectedNow)} & Generate Paid Invoice`
        : preview.collectedNow > 0 && preview.finalBalanceDue > 0
          ? `Collect ${formatInr(preview.collectedNow)} & Generate Invoice`
          : `Generate Invoice (${formatInr(preview.finalBalanceDue)} Due)`;

  const handleConfirmConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (parsedCollectAmount < 0) {
      toast.error("Collected amount cannot be negative.");
      return;
    }
    if (preview.isOverCollecting) {
      toast.error(
        `Collected amount cannot exceed remaining balance (${formatInr(preview.remainingBeforeCollection)}).`
      );
      return;
    }
    if (preview.collectedNow > 0 && !activePayMode) {
      toast.error("Please select a payment mode for the collected amount.");
      return;
    }
    if (preview.requiresDueDate && !dueDate) {
      toast.error("Please select a Due Date for the remaining unpaid balance.");
      return;
    }

    const matchedMode = paymentModes.find((m) => m.name === activePayMode);
    const hasUuidMode = matchedMode?.id ? UUID_REGEX.test(matchedMode.id) : false;

    const payload: ConvertCreditNotePayload = {
      notes: invoiceNotes.trim() || null,
    };

    if (preview.collectedNow > 0) {
      payload.additionalPaymentAmount = preview.collectedNow;
      payload.additionalPaymentModeId = hasUuidMode && matchedMode ? matchedMode.id : null;
      payload.additionalPaymentMode = activePayMode || null;
      payload.additionalPaymentDate = paymentDate || todayISO;
      payload.additionalReferenceNo = referenceNo.trim() || null;
    }

    if (preview.requiresDueDate) {
      payload.dueDate = dueDate;
      payload.dueNote = dueNote.trim() || null;
    }

    setIsSubmitting(true);
    try {
      const result = await creditNoteService.convertToInvoice(creditNote.creditNoteId, payload);
      const receiptsText = [result.receiptNumber, result.additionalPaymentReceiptNumber]
        .filter(Boolean)
        .join(", ");
      toast.success(
        `Tax Invoice ${result.invoiceNumber} generated (${result.status})${
          receiptsText ? ` · Receipt: ${receiptsText}` : ""
        }`
      );
      onOpenChange(false);
      await onSuccess(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to convert credit note to invoice";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] sm:max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <BadgeIndianRupee className="h-5 w-5 text-primary" />
            Generate Tax Invoice · <span className="font-mono">{creditNote.code}</span>
          </DialogTitle>
          <DialogDescription>
            {creditNote.customerName}
            {creditNote.customerPhone ? ` · ${creditNote.customerPhone}` : ""} — collect any
            remaining balance or set a due date before generating the invoice.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleConfirmConvert(e)} className="space-y-4 pt-1">
          {creditNote.status === "Draft" && (
            <div className="flex items-start gap-2 rounded-lg border border-blue-300/60 bg-blue-50/70 p-2.5 text-xs text-blue-900 dark:border-blue-800/60 dark:bg-blue-950/30 dark:text-blue-200">
              <ReceiptText className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                This note is currently a <strong>Draft</strong>. Converting it will finalize{" "}
                <strong>{formatInr(preview.appliedCredit)}</strong> credit adjustment on the invoice.
              </span>
            </div>
          )}

          {/* Breakdown Strip */}
          <div className="grid grid-cols-3 gap-2.5 rounded-lg border bg-muted/40 p-3 text-center">
            <div>
              <div className="text-[11px] font-medium text-muted-foreground">Order Value</div>
              <div className="mt-0.5 text-base font-bold tabular-nums">
                {formatInr(preview.grandTotal)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-muted-foreground">Credit Applied</div>
              <div className="mt-0.5 text-base font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                − {formatInr(preview.appliedCredit)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-muted-foreground">Remaining Balance</div>
              <div
                className={cn(
                  "mt-0.5 text-base font-bold tabular-nums",
                  preview.remainingBeforeCollection > 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
                )}
              >
                {formatInr(preview.remainingBeforeCollection)}
              </div>
            </div>
          </div>

          {/* Prior Deposit Installments Breakdown */}
          {creditNote.payments && creditNote.payments.length > 0 && (
            <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                <span>Prior Deposits Recorded ({creditNote.payments.length})</span>
                <span>Total: {formatInr(preview.appliedCredit)}</span>
              </div>
              <div className="space-y-1 text-xs">
                {creditNote.payments.map((p) => (
                  <div key={p.paymentId} className="flex items-center justify-between gap-2 text-muted-foreground">
                    <span className="truncate">
                      <span className="font-medium text-foreground">{p.receiptNumber}</span> ·{" "}
                      {p.paymentMode} · {formatDisplayDate(p.paymentDate)}
                    </span>
                    <span className="shrink-0 font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      +{formatInr(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remaining Payment Collection */}
          {preview.remainingBeforeCollection > 0 ? (
            <div className="space-y-3 rounded-lg border border-border/80 bg-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="cn-convert-collect-amount" className="text-xs font-bold">
                  Remaining Amount Collecting Now (₹)
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      preview.collectedNow === preview.remainingBeforeCollection
                        ? "default"
                        : "outline"
                    }
                    className="h-6 px-2 text-[11px] cursor-pointer"
                    onClick={() =>
                      setCollectAmountInput(String(preview.remainingBeforeCollection))
                    }
                  >
                    Full ({formatInr(preview.remainingBeforeCollection)})
                  </Button>
                  {halfRemaining > 0 && halfRemaining < preview.remainingBeforeCollection && (
                    <Button
                      type="button"
                      size="sm"
                      variant={preview.collectedNow === halfRemaining ? "default" : "outline"}
                      className="h-6 px-2 text-[11px] cursor-pointer"
                      onClick={() => setCollectAmountInput(String(halfRemaining))}
                    >
                      50% ({formatInr(halfRemaining)})
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant={preview.collectedNow === 0 ? "default" : "outline"}
                    className="h-6 px-2 text-[11px] cursor-pointer"
                    onClick={() => setCollectAmountInput("0")}
                  >
                    ₹0 · Keep All Due
                  </Button>
                </div>
              </div>

              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="cn-convert-collect-amount"
                  type="number"
                  min={0}
                  max={preview.remainingBeforeCollection}
                  step="0.01"
                  value={collectAmountInput}
                  onChange={(e) => setCollectAmountInput(e.target.value)}
                  placeholder="0"
                  className="h-9 pl-7 font-semibold tabular-nums"
                />
              </div>

              {preview.isOverCollecting && (
                <p className="text-xs font-medium text-destructive">
                  Amount exceeds remaining balance of {formatInr(preview.remainingBeforeCollection)}.
                </p>
              )}

              {preview.collectedNow > 0 && (
                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cn-convert-pay-mode" className="text-xs font-semibold">
                      Payment Mode <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={activePayMode}
                      onValueChange={setSelectedPayMode}
                      disabled={loadingModes && paymentModes.length === 0}
                    >
                      <SelectTrigger id="cn-convert-pay-mode" className="h-9 text-xs">
                        <SelectValue
                          placeholder={loadingModes ? "Loading modes..." : "Select payment mode..."}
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
                    <Label htmlFor="cn-convert-pay-date" className="text-xs font-semibold">
                      Collection Date
                    </Label>
                    <Input
                      id="cn-convert-pay-date"
                      type="date"
                      max={todayISO}
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="cn-convert-ref-no" className="text-xs font-semibold">
                      Transaction / Reference No.
                    </Label>
                    <Input
                      id="cn-convert-ref-no"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="UTR / Cheque / Card txn reference"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-300/60 bg-emerald-50/70 p-3 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Credit / advance covers 100% of this order. Invoice will be marked{" "}
                <strong>Paid</strong> with ₹0 balance due.
              </span>
            </div>
          )}

          {/* Mandatory Due Date Section when any balance remains unpaid */}
          {preview.requiresDueDate ? (
            <div className="space-y-3 rounded-lg border border-amber-300/80 bg-amber-50/60 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/25">
              <div className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <div className="text-xs">
                  <div className="font-bold text-amber-900 dark:text-amber-100">
                    Remaining Balance Due: {formatInr(preview.finalBalanceDue)}
                  </div>
                  <p className="text-amber-800/90 dark:text-amber-200/80">
                    A due date is required because part of the invoice balance remains unpaid.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cn-convert-due-date" className="text-xs font-semibold">
                    Next Payment / Due Date <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cn-convert-due-date"
                    type="date"
                    required
                    min={todayISO}
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="h-9 bg-background text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cn-convert-due-note" className="text-xs font-semibold">
                    Due Note
                  </Label>
                  <Input
                    id="cn-convert-due-note"
                    value={dueNote}
                    onChange={(e) => setDueNote(e.target.value)}
                    placeholder="e.g. Balance payable on delivery"
                    className="h-9 bg-background text-xs"
                  />
                </div>
              </div>
            </div>
          ) : (
            preview.remainingBeforeCollection > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-300/60 bg-emerald-50/70 p-2.5 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Total settled ({formatInr(preview.totalSettledOnInvoice)}) covers the full order
                  value. Invoice status will be <strong>Paid</strong>.
                </span>
              </div>
            )
          )}

          {/* Invoice Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="cn-convert-notes" className="text-xs font-semibold">
              Invoice Remarks (Optional)
            </Label>
            <Textarea
              id="cn-convert-notes"
              rows={2}
              value={invoiceNotes}
              onChange={(e) => setInvoiceNotes(e.target.value)}
              placeholder="Optional remarks stored on the Tax Invoice..."
              className="text-xs"
            />
          </div>

          {/* Live Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              Total Paid:{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {formatInr(preview.totalSettledOnInvoice)}
              </strong>{" "}
              (CN {formatInr(preview.appliedCredit)} + Now {formatInr(preview.collectedNow)})
            </span>
            <Badge
              variant="outline"
              className={cn(
                "font-semibold",
                preview.finalBalanceDue > 0
                  ? "border-amber-400/70 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  : "border-emerald-400/70 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              )}
            >
              {preview.finalBalanceDue > 0
                ? `Due: ${formatInr(preview.finalBalanceDue)}${
                    dueDate ? ` · ${formatDisplayDate(dueDate)}` : ""
                  }`
                : "Paid in Full"}
            </Badge>
          </div>

          <DialogFooter className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                parsedCollectAmount < 0 ||
                preview.isOverCollecting ||
                (preview.collectedNow > 0 && !activePayMode) ||
                (preview.requiresDueDate && !dueDate)
              }
              className="gap-1.5 bg-primary text-white cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : preview.isOverCollecting ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <BadgeIndianRupee className="h-4 w-4" />
              )}
              {isSubmitting ? "Generating Invoice..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

