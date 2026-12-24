import React, { useState, useEffect } from "react";
import { Loader2, Calendar } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NextServiceDateSelector } from "./NextServiceDateSelector";
import { customerProductService } from "@/features/customers/services/customer-product.service";

export interface EditNextServiceDateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerProductId: string;
  productName?: string;
  currentNextServiceDate?: string | null;
  onSaved?: (newDate: string) => void | Promise<void>;
}

export const EditNextServiceDateModal: React.FC<EditNextServiceDateModalProps> = ({
  open,
  onOpenChange,
  customerProductId,
  productName,
  currentNextServiceDate,
  onSaved,
}) => {
  const [nextDate, setNextDate] = useState("");
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNextDate(
        currentNextServiceDate && /^\d{4}-\d{2}-\d{2}/.test(currentNextServiceDate)
          ? currentNextServiceDate.slice(0, 10)
          : "",
      );
      setReason("");
    }
  }, [open, currentNextServiceDate]);

  const handleSave = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      toast.error("Please select a valid Next Service Date.");
      return;
    }
    setIsSaving(true);
    try {
      await customerProductService.updateNextServiceDate(customerProductId, {
        nextServiceDate: nextDate,
        reason: reason.trim() || undefined,
      });
      toast.success("Next Service Date updated.");
      onOpenChange(false);
      await onSaved?.(nextDate);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update Next Service Date");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !isSaving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Edit Next Service Date
          </DialogTitle>
          <DialogDescription>
            Update the expected next service date for{" "}
            <strong>{productName || "this product"}</strong>. The previous date will be preserved in history without creating a service record.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {currentNextServiceDate && currentNextServiceDate !== "—" && (
            <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs flex items-center justify-between">
              <span className="text-muted-foreground font-medium">Current Next Service Date</span>
              <span className="font-mono font-bold text-foreground">{currentNextServiceDate.slice(0, 10)}</span>
            </div>
          )}

          <NextServiceDateSelector
            value={nextDate}
            onChange={setNextDate}
            label="New Next Service Date"
            required
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Reason for Change (optional)
            </label>
            <Textarea
              placeholder="e.g., Customer rescheduled, or serviced by external technician..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="text-xs resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={isSaving || !nextDate} onClick={handleSave}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            Save Next Service Date
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
