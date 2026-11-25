import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateISO } from "@/lib/date-utils";
import { toast } from "sonner";

export interface BalanceDueConfirmData {
  repaymentDate: string;
  notes: string;
}

export interface BalanceDueModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  totalAmount: number;
  totalPaid: number;
  balanceDue: number;
  initialDate?: string;
  initialNotes?: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
  onConfirm: (data: BalanceDueConfirmData) => void;
}

export function BalanceDueModal({
  open,
  onOpenChange,
  totalAmount,
  totalPaid,
  balanceDue,
  initialDate,
  initialNotes = "",
  title = "Balance Due",
  confirmLabel = "Generate Invoice",
  cancelLabel = "Cancel",
  isSubmitting = false,
  onConfirm,
}: BalanceDueModalProps) {
  const getDefaultDate = () => {
    if (initialDate) return initialDate;
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return formatDateISO(d);
  };

  const [repaymentDate, setRepaymentDate] = useState(getDefaultDate);
  const [notes, setNotes] = useState(initialNotes);

  useEffect(() => {
    if (open) {
      setRepaymentDate(getDefaultDate());
      setNotes(initialNotes);
    }
  }, [open, initialDate, initialNotes]);

  const handleSubmit = () => {
    if (!repaymentDate) {
      toast.error("Please select next payment date.");
      return;
    }
    onConfirm({
      repaymentDate,
      notes: notes.trim(),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Amount details: Total Amount, Amount Paid, Balance Due */}
          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-lg bg-muted/50 border border-border">
            <div>
              <span className="text-xs text-muted-foreground block">Total Amount</span>
              <span className="text-base font-semibold text-foreground">
                ₹{totalAmount.toLocaleString("en-IN")}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Amount Paid</span>
              <span className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                ₹{totalPaid.toLocaleString("en-IN")}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Balance Due</span>
              <span className="text-base font-bold text-destructive">
                ₹{balanceDue.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Next Payment Date */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Next Payment Date <span className="text-destructive">*</span>
            </label>
            <Input
              type="date"
              value={repaymentDate}
              min={formatDateISO(new Date())}
              onChange={(e) => setRepaymentDate(e.target.value)}
              className="h-9 text-sm"
            />
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Note
            </label>
            <Input
              placeholder="Enter note (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={handleSubmit}
            className="bg-primary text-white"
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
