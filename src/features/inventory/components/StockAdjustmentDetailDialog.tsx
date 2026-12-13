import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDisplayDateTime } from "@/lib/date-utils";
import type { StockAdjustmentRecord } from "@/types/stock-adjustment.types";
import {
  CheckCircle2,
  Calendar,
  User,
  Package,
  FileText,
  Image as ImageIcon,
  ArrowRight,
} from "lucide-react";

interface StockAdjustmentDetailDialogProps {
  adjustment: StockAdjustmentRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StockAdjustmentDetailDialog({
  adjustment,
  open,
  onOpenChange,
}: StockAdjustmentDetailDialogProps) {
  if (!adjustment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b bg-muted/20">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className="font-mono text-xs px-2.5 py-0.5 font-bold bg-primary/10 text-primary border-primary/20"
            >
              {adjustment.adjustmentNumber}
            </Badge>
            <Badge
              variant="outline"
              className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-medium flex items-center gap-1"
            >
              <CheckCircle2 className="h-3 w-3" />
              {adjustment.status}
            </Badge>
          </div>
          <DialogTitle className="text-lg font-bold mt-2">
            Stock Adjustment Details
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
            <Calendar className="h-3 w-3" />
            {formatDisplayDateTime(adjustment.createdAt)}
          </DialogDescription>
        </DialogHeader>

        {/* Content */}
        <div className="px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Product Info Card */}
          <Card className="p-3.5 bg-muted/40 border border-border/70 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Package className="h-3.5 w-3.5" />
              Product Information
            </div>
            <div className="text-sm font-bold text-foreground">
              {adjustment.itemName}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1">
              <div>
                <span className="font-medium text-foreground">Code: </span>
                <span className="font-mono">{adjustment.itemCode || "â€”"}</span>
              </div>
              <div>
                <span className="font-medium text-foreground">SKU: </span>
                <span className="font-mono">{adjustment.sku || "â€”"}</span>
              </div>
              <div>
                <span className="font-medium text-foreground">Brand: </span>
                <span>{adjustment.brand || "â€”"}</span>
              </div>
              <div>
                <span className="font-medium text-foreground">UoM: </span>
                <span>{adjustment.uom || "PCS"}</span>
              </div>
            </div>
          </Card>

          {/* Stock Impact Summary */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Stock Impact
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border bg-muted/30 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Previous Stock
                </div>
                <div className="text-sm font-bold text-foreground mt-0.5">
                  {adjustment.previousStock} {adjustment.uom}
                </div>
              </div>

              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-destructive">
                  Damaged
                </div>
                <div className="text-sm font-bold text-destructive mt-0.5">
                  -{adjustment.damagedQuantity} {adjustment.uom}
                </div>
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-emerald-600">
                  Remaining
                </div>
                <div className="text-sm font-bold text-emerald-600 mt-0.5">
                  {adjustment.remainingStock} {adjustment.uom}
                </div>
              </div>
            </div>
          </div>

          {/* Reason / Remarks */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              Reason / Remarks
            </div>
            <div className="rounded-md border bg-muted/20 p-3 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
              {adjustment.reason || "No remarks provided"}
            </div>
          </div>

          {/* Adjusted By */}
          <div className="flex items-center justify-between text-xs border-t pt-2.5 text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              <span>Adjusted By</span>
            </div>
            <span className="font-semibold text-foreground">
              {adjustment.adjustedBy || "Admin"}
            </span>
          </div>

          {/* Attachment Preview (if uploaded) */}
          {adjustment.attachmentUrl && (
            <div className="space-y-1.5 border-t pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <ImageIcon className="h-3.5 w-3.5" />
                Damage Photograph
              </div>
              <div className="overflow-hidden rounded-lg border bg-muted/20">
                <img
                  src={adjustment.attachmentUrl}
                  alt={adjustment.attachmentName || "Damage photo"}
                  className="w-full max-h-56 object-contain bg-black/5"
                />
                {adjustment.attachmentName && (
                  <div className="p-2 text-[11px] text-muted-foreground text-center truncate border-t bg-muted/30">
                    {adjustment.attachmentName}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t bg-muted/10 px-6 py-3 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

