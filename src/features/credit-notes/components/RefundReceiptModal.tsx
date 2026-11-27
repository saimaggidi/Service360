import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatDisplayDate } from "@/lib/date-utils";
import type { RefundReceiptData } from "@/types/payment.types";
import { CheckCircle2, Printer } from "lucide-react";
import { toast } from "sonner";

const formatInr = (n: number | undefined | null) => {
  if (n === undefined || n === null || Number.isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

export interface RefundReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receipt: RefundReceiptData | null;
}

export function RefundReceiptModal({
  open,
  onOpenChange,
  receipt,
}: RefundReceiptModalProps) {
  if (!receipt) return null;
  const { refund, customer, allocations } = receipt;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Refund Receipt — {refund.code}
          </DialogTitle>
          <DialogDescription>
            Official payout receipt recorded on {formatDisplayDate(refund.refundDate)}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border bg-card p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs text-muted-foreground">Customer</div>
              <div className="font-semibold text-foreground">{customer?.name || "Customer"}</div>
              {customer?.phone && (
                <div className="font-mono text-xs text-muted-foreground">{customer.phone}</div>
              )}
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
              {refund.status}
            </Badge>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <div className="text-muted-foreground">Receipt #</div>
              <div className="font-mono font-semibold">{refund.code}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Source</div>
              <div className="font-semibold">
                {refund.refundSource === "advance_payment"
                  ? "Customer Advance Balance"
                  : "Credit Note Settlement"}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Payment Mode</div>
              <div className="font-semibold">{refund.paymentMode}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Reference No.</div>
              <div className="font-mono font-medium">{refund.referenceNo || "—"}</div>
            </div>
          </div>

          <Separator />

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Eligible Balance Before</span>
              <span className="tabular-nums font-medium">{formatInr(refund.eligibleBefore)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-emerald-700 dark:text-emerald-400">
              <span>Amount Refunded to Customer</span>
              <span className="tabular-nums">{formatInr(refund.refundAmount)}</span>
            </div>
            {refund.retainedToAdvanceAmount > 0 && (
              <div className="flex justify-between text-sky-700 dark:text-sky-400">
                <span>Retained in Customer Advance</span>
                <span className="tabular-nums font-semibold">
                  {formatInr(refund.retainedToAdvanceAmount)}
                </span>
              </div>
            )}
            {refund.unsettledBalanceSnapshot > 0 && (
              <div className="flex justify-between text-amber-700 dark:text-amber-400">
                <span>Remaining Unsettled on Product CN</span>
                <span className="tabular-nums font-semibold">
                  {formatInr(refund.unsettledBalanceSnapshot)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1.5">
              <span className="text-muted-foreground">Remaining Balance After</span>
              <span className="tabular-nums font-semibold">{formatInr(refund.eligibleAfter)}</span>
            </div>
          </div>

          {allocations.length > 0 && (
            <>
              <Separator />
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Settled Advance Sources
                </div>
                {allocations.map((alloc) => (
                  <div
                    key={alloc.allocationId}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-mono text-foreground">
                      {alloc.sourceCode || alloc.sourceType}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatInr(alloc.allocatedAmount)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {refund.notes && (
            <div className="rounded bg-muted/40 p-2 text-xs text-muted-foreground">
              {refund.notes}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() => toast.info(`Printing refund receipt ${refund.code}...`)}
          >
            <Printer className="mr-1.5 h-4 w-4" />
            Print Receipt
          </Button>
          <Button className="cursor-pointer" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
