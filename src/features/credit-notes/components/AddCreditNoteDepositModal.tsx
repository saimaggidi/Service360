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
import { BadgeIndianRupee, CheckCircle2, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatDateISO } from "@/lib/date-utils";
import { mastersService } from "@/features/masters/services/masters.service";
import {
  buildPaymentModeOptions,
  extractOptionRecords,
  type BillingPaymentMode,
} from "@/features/billing/utils/billing-line-items";
import { creditNoteService } from "../services/credit-note.service";
import { exportCreditNoteReceiptPdf } from "../utils/credit-note-receipt-pdf";
import type { CreditNotePayment, CreditNoteRecord } from "@/types/credit-note.types";

const formatInr = (n: number | undefined | null) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AddCreditNoteDepositModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditNote: CreditNoteRecord | null;
  companyName?: string;
  companyPhone?: string;
  onSuccess: (creditNote: CreditNoteRecord, payment: CreditNotePayment) => void | Promise<void>;
}

export function AddCreditNoteDepositModal({
  open,
  onOpenChange,
  creditNote,
  companyName,
  companyPhone,
  onSuccess,
}: AddCreditNoteDepositModalProps) {
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingModes, setLoadingModes] = useState(false);

  const [amountInput, setAmountInput] = useState("");
  const [selectedMode, setSelectedMode] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => formatDateISO(new Date()));
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedResult, setSavedResult] = useState<{
    creditNote: CreditNoteRecord;
    payment: CreditNotePayment;
  } | null>(null);

  useEffect(() => {
    if (!open || !creditNote) {
      setSavedResult(null);
      return;
    }

    setSavedResult(null);
    setAmountInput("");
    setPaymentDate(formatDateISO(new Date()));
    setReferenceNo("");
    setNotes("");

    let mounted = true;
    async function loadModes() {
      setLoadingModes(true);
      try {
        const res = await mastersService.getOptions("payment-modes");
        if (!mounted) return;
        const modes = buildPaymentModeOptions(extractOptionRecords(res));
        setPaymentModes(modes);
        const def =
          modes.find((m) => m.isDefault)?.name ||
          creditNote?.paymentMode ||
          modes[0]?.name ||
          "Cash";
        setSelectedMode(def);
      } catch {
        if (mounted) {
          setPaymentModes([]);
          setSelectedMode(creditNote?.paymentMode || "Cash");
        }
      } finally {
        if (mounted) setLoadingModes(false);
      }
    }
    void loadModes();
    return () => {
      mounted = false;
    };
  }, [open, creditNote]);

  const remainingBalance = useMemo(() => {
    if (!creditNote) return 0;
    return Math.max(0, Number(creditNote.grandTotal || 0) - Number(creditNote.creditAmount || 0));
  }, [creditNote]);

  const parsedAmount = Number(amountInput) || 0;
  const isOver = parsedAmount > remainingBalance + 0.001;

  if (!creditNote) return null;

  const setPercent = (pct: number) => {
    const raw =
      pct >= 100
        ? remainingBalance
        : Math.min(remainingBalance, Math.round((Number(creditNote.grandTotal || 0) * pct) / 100));
    setAmountInput(raw > 0 ? String(raw) : "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (parsedAmount <= 0) {
      toast.error("Enter a deposit amount greater than ₹0.");
      return;
    }
    if (isOver) {
      toast.error(`Deposit cannot exceed remaining balance (${formatInr(remainingBalance)}).`);
      return;
    }
    const modeObj = paymentModes.find((m) => m.name === selectedMode);
    const modeId = modeObj?.id && UUID_REGEX.test(modeObj.id) ? modeObj.id : null;

    setIsSubmitting(true);
    try {
      const result = await creditNoteService.addPayment(creditNote.creditNoteId, {
        amount: parsedAmount,
        paymentModeId: modeId,
        paymentMode: selectedMode || "Cash",
        paymentDate,
        referenceNo: referenceNo.trim() || null,
        notes: notes.trim() || null,
      });
      setSavedResult(result);
      toast.success(
        `Deposit ${formatInr(result.payment.amount)} recorded (${result.payment.receiptNumber}).`
      );
      await onSuccess(result.creditNote, result.payment);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record deposit.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!savedResult) return;
    exportCreditNoteReceiptPdf(
      {
        ...savedResult.creditNote,
        creditAmount: savedResult.payment.amount,
        paymentMode: savedResult.payment.paymentMode,
        referenceNo: savedResult.payment.referenceNo,
        issueDate: savedResult.payment.paymentDate,
      },
      {
        name: companyName || "Vyavastha ERP",
        phone: companyPhone || undefined,
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BadgeIndianRupee className="h-5 w-5 text-primary" />
            Add Deposit Installment
          </DialogTitle>
          <DialogDescription>
            Record another deposit payment for <strong>{creditNote.code}</strong> ({creditNote.customerName}).
          </DialogDescription>
        </DialogHeader>

        {savedResult ? (
          <div className="space-y-4 py-2">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Deposit Recorded — {savedResult.payment.receiptNumber}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
                <span className="text-emerald-700">Installment Paid:</span>
                <span className="font-semibold text-right">
                  {formatInr(savedResult.payment.amount)}
                </span>
                <span className="text-emerald-700">Total Deposited:</span>
                <span className="font-semibold text-right">
                  {formatInr(savedResult.creditNote.creditAmount)}
                </span>
                <span className="text-emerald-700">Remaining Payable:</span>
                <span className="font-semibold text-right">
                  {formatInr(savedResult.creditNote.balancePayable)}
                </span>
              </div>
            </div>
            <DialogFooter className="gap-2 sm:justify-between">
              <Button type="button" variant="outline" onClick={handleDownloadReceipt}>
                <Download className="mr-1.5 h-4 w-4" />
                Download Receipt PDF
              </Button>
              <Button type="button" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/40 p-3 text-center text-xs">
              <div>
                <p className="text-muted-foreground">Order Total</p>
                <p className="mt-0.5 font-semibold">{formatInr(creditNote.grandTotal)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Already Paid</p>
                <p className="mt-0.5 font-semibold text-emerald-600">
                  {formatInr(creditNote.creditAmount)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Remaining</p>
                <p className="mt-0.5 font-semibold text-amber-600">
                  {formatInr(remainingBalance)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="deposit-amount">Deposit Amount (₹)</Label>
              <Input
                id="deposit-amount"
                type="number"
                min="1"
                step="0.01"
                max={remainingBalance}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Enter installment amount"
                required
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[10, 20, 50, 100].map((pct) => (
                  <Button
                    key={pct}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => setPercent(pct)}
                  >
                    {pct === 100 ? "Full Balance" : `${pct}%`}
                  </Button>
                ))}
              </div>
              {isOver && (
                <p className="text-xs text-destructive">
                  Exceeds remaining balance ({formatInr(remainingBalance)}).
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Payment Mode</Label>
                <Select value={selectedMode} onValueChange={setSelectedMode} disabled={loadingModes}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select mode" />
                  </SelectTrigger>
                  <SelectContent>
                    {(paymentModes.length > 0 ? paymentModes : [{ id: "cash", name: "Cash" }]).map(
                      (m) => (
                        <SelectItem key={m.id} value={m.name}>
                          {m.name}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deposit-date">Payment Date</Label>
                <Input
                  id="deposit-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deposit-ref">Reference No. (Optional)</Label>
              <Input
                id="deposit-ref"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="UTR / Cheque / Receipt ref"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deposit-notes">Notes (Optional)</Label>
              <Textarea
                id="deposit-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Second 10% booking installment"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || parsedAmount <= 0 || isOver}>
                {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Save Deposit {parsedAmount > 0 ? formatInr(parsedAmount) : ""}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
