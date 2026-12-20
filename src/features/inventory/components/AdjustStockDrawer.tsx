import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { mastersService } from "@/features/masters/services/masters.service";
import { stockAdjustmentService } from "../services/stock-adjustment.service";
import type { StockAdjustmentRecord } from "@/types/stock-adjustment.types";
import type { CatalogViewItem } from "@/components/shared/catalog/CatalogViewDrawer";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Package,
  AlertTriangle,
  Upload,
  X,
  Loader2,
  SlidersHorizontal,
  CheckCircle2,
  Info,
} from "lucide-react";

interface AdjustStockDrawerProps {
  open: boolean;
  item: CatalogViewItem | null;
  itemType?: "product" | "spare";
  onClose: () => void;
  onAdjustmentComplete: (
    updatedItem: CatalogViewItem,
    adjustment: StockAdjustmentRecord
  ) => void;
}

export function AdjustStockDrawer({
  open,
  item,
  itemType,
  onClose,
  onAdjustmentComplete,
}: AdjustStockDrawerProps) {
  const currentStock = Number(item?.stock ?? 0);
  const uom = item?.uom || item?.unit || "PCS";
  const itemCode = item?.code || item?.id || "—";
  const itemName = item?.name || "Product";
  const itemSku = item?.sku && item?.sku !== "—" ? item.sku : "—";
  const itemBrand = item?.brand && item?.brand !== "—" ? item.brand : "—";

  // Form state
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [reasonOptions, setReasonOptions] = useState<Array<{ id: string; name: string; isDefault?: boolean }>>([]);
  const [loadingReasons, setLoadingReasons] = useState<boolean>(false);
  const [damagedQtyStr, setDamagedQtyStr] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");
  const [attachment, setAttachment] = useState<{
    name: string;
    url: string;
    size: number;
  } | null>(null);

  // Validation / UI state
  const [touched, setTouched] = useState<boolean>(false);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset form and fetch Stock Adjustment Reason options when drawer opens
  useEffect(() => {
    if (!open) return;
    setSelectedReason("");
    setDamagedQtyStr("");
    setRemarks("");
    setAttachment(null);
    setTouched(false);
    setConfirmOpen(false);
    setIsSubmitting(false);

    let cancelled = false;
    setLoadingReasons(true);
    mastersService
      .getOptions("stock-adjustment-reasons")
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : [];
        const mapped = list
          .filter((r) => r && r.name)
          .map((r) => ({
            id: String(r.id || r.code || r.name),
            name: String(r.name),
            isDefault: Boolean((r as { isDefault?: boolean }).isDefault),
          }));
        setReasonOptions(mapped);
        const def = mapped.find((r) => r.isDefault);
        if (def) {
          setSelectedReason(def.name);
        }
      })
      .catch(() => {
        if (!cancelled) setReasonOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReasons(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, item?.id]);

  // Numeric parsing
  const damagedQuantity = useMemo(() => {
    if (!damagedQtyStr.trim()) return 0;
    const val = parseInt(damagedQtyStr, 10);
    return isNaN(val) ? 0 : val;
  }, [damagedQtyStr]);

  // Live calculation: Remaining Stock = Current Stock - Damaged Quantity
  const remainingStock = useMemo(() => {
    return currentStock - damagedQuantity;
  }, [currentStock, damagedQuantity]);

  // Validation rules
  const qtyError = useMemo(() => {
    if (!touched && !damagedQtyStr) return null;
    if (!damagedQtyStr.trim()) {
      return "Damaged quantity is required";
    }
    const num = Number(damagedQtyStr);
    if (isNaN(num) || !Number.isInteger(num)) {
      return "Please enter a valid whole number";
    }
    if (num <= 0) {
      return "Quantity must be greater than zero";
    }
    if (num > currentStock) {
      return `Damaged quantity cannot exceed current stock of ${currentStock} ${uom}`;
    }
    return null;
  }, [damagedQtyStr, currentStock, uom, touched]);

  const reasonError = useMemo(() => {
    if (!touched) return null;
    if (!selectedReason.trim()) {
      return "Stock adjustment reason is required";
    }
    return null;
  }, [selectedReason, touched]);

  const isValid =
    Boolean(selectedReason.trim()) &&
    damagedQuantity > 0 &&
    damagedQuantity <= currentStock &&
    !qtyError;

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file (PNG, JPG, WEBP)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        setAttachment({
          name: file.name,
          url: result,
          size: file.size,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Open confirmation
  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);

    if (!isValid) {
      if (reasonError) {
        toast.error(reasonError);
      } else if (qtyError) {
        toast.error(qtyError);
      }
      return;
    }

    setConfirmOpen(true);
  };

  // Execute adjustment after confirmation
  const handleConfirmSubmit = async () => {
    if (!item || !isValid || isSubmitting) return;

    setIsSubmitting(true);
    try {
      // 1. Record stock adjustment
      const record = await stockAdjustmentService.createAdjustment({
        itemId: item.id,
        itemCode: itemCode,
        itemName,
        itemType: itemType || (item.meta?.type as "product" | "spare") || "product",
        sku: itemSku,
        brand: itemBrand,
        uom,
        damagedQuantity,
        previousStock: currentStock,
        reason: selectedReason.trim(),
        remarks: remarks.trim() || selectedReason.trim(),
        adjustedBy: "Admin",
        attachmentName: attachment?.name,
        attachmentUrl: attachment?.url,
      });

      // 2. Updated item with deducted stock
      const newStock = Math.max(0, currentStock - damagedQuantity);
      const updatedItem: CatalogViewItem = {
        ...item,
        stock: newStock,
        meta: {
          ...item.meta,
          stock: newStock,
        },
      };

      // 3. Callback to parent to update local state and master rows
      onAdjustmentComplete(updatedItem, record);

      // 4. Toast notification
      toast.success(
        `Stock adjusted: ${damagedQuantity} ${uom} deducted from ${itemName}`
      );

      // 5. Close confirmation and drawer
      setConfirmOpen(false);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to adjust stock: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col bg-background border-l">
          {/* Header */}
          <SheetHeader className="px-6 py-5 border-b bg-muted/20">
            <div className="flex items-center gap-2 text-primary font-semibold text-xs uppercase tracking-wider">
              <SlidersHorizontal className="h-4 w-4" />
              Inventory Action
            </div>
            <SheetTitle className="text-xl font-bold text-foreground">
              Adjust Stock
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Record damaged stock and update inventory quantity.
            </SheetDescription>
          </SheetHeader>

          {/* Form Scrollable Content */}
          <form
            id="adjust-stock-form"
            onSubmit={handlePreSubmit}
            className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
          >
            {/* Product Information (Read Only) */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Product Information (Read Only)
              </Label>
              <Card className="p-4 bg-muted/40 border border-border/70 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-foreground truncate">
                      {itemName}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>Code:</span>
                      <span className="font-mono font-semibold text-foreground">
                        {itemCode}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-xs font-semibold">
                    Current: {currentStock} {uom}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground border-t pt-2.5">
                  <div>
                    <span className="font-medium text-foreground">SKU: </span>
                    <span className="font-mono">{itemSku}</span>
                  </div>
                  <div>
                    <span className="font-medium text-foreground">Brand: </span>
                    <span>{itemBrand}</span>
                  </div>
                  <div>
                    <span className="font-medium text-foreground">Current Stock: </span>
                    <span className="font-bold text-foreground">
                      {currentStock} {uom}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-foreground">UoM: </span>
                    <span>{uom}</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Live Stock Calculation Preview Card */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Live Stock Calculation Preview
              </Label>
              <Card className="p-4 border border-border/70 bg-card shadow-xs">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {/* Current Stock */}
                  <div className="rounded-lg border bg-muted/40 p-2.5 flex flex-col justify-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Current Stock
                    </span>
                    <span className="text-base font-bold text-foreground mt-1 tabular-nums">
                      {currentStock} {uom}
                    </span>
                  </div>

                  {/* Damaged Quantity */}
                  <div
                    className={cn(
                      "rounded-lg border p-2.5 flex flex-col justify-center transition-colors",
                      damagedQuantity > 0
                        ? "border-destructive/30 bg-destructive/10 text-destructive"
                        : "border-border/60 bg-muted/20 text-muted-foreground"
                    )}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Damaged Quantity
                    </span>
                    <span className="text-base font-bold mt-1 tabular-nums">
                      {damagedQuantity > 0 ? `-${damagedQuantity}` : "0"} {uom}
                    </span>
                  </div>

                  {/* Remaining Stock */}
                  <div
                    className={cn(
                      "rounded-lg border p-2.5 flex flex-col justify-center transition-colors",
                      remainingStock < 0
                        ? "border-destructive/40 bg-destructive/10 text-destructive"
                        : damagedQuantity > 0
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                        : "border-border/60 bg-muted/20 text-foreground"
                    )}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Remaining Stock
                    </span>
                    <span className="text-base font-bold mt-1 tabular-nums">
                      {remainingStock < 0 ? "Invalid" : `${remainingStock} ${uom}`}
                    </span>
                  </div>
                </div>

                {remainingStock < 0 && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Damaged quantity exceeds current available stock.</span>
                  </div>
                )}
              </Card>
            </div>

            {/* Stock Adjustment Form Fields */}
            <div className="space-y-4 pt-1">
              {/* 1. Stock Adjustment Reason (Required) */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="stock-adjustment-reason-select"
                  className="text-xs font-semibold text-foreground flex items-center gap-1"
                >
                  Stock Adjustment Reason <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={selectedReason}
                  onValueChange={(val) => {
                    setSelectedReason(val);
                    setTouched(true);
                  }}
                  disabled={loadingReasons}
                >
                  <SelectTrigger
                    id="stock-adjustment-reason-select"
                    className={cn(
                      "h-9 text-xs",
                      reasonError && "border-destructive focus:ring-destructive"
                    )}
                  >
                    <SelectValue
                      placeholder={
                        loadingReasons
                          ? "Loading reasons..."
                          : "Select stock adjustment reason"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {reasonOptions.length === 0 ? (
                      <div className="px-2 py-2 text-xs text-muted-foreground text-center">
                        {loadingReasons ? "Loading..." : "No reasons found"}
                      </div>
                    ) : (
                      reasonOptions.map((opt) => (
                        <SelectItem key={opt.id} value={opt.name} className="text-xs">
                          {opt.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {reasonError && (
                  <p className="text-xs text-destructive font-medium flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3 w-3" />
                    {reasonError}
                  </p>
                )}
              </div>

              {/* 2. Damaged Quantity (Required) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="damaged-quantity-input"
                    className="text-xs font-semibold text-foreground flex items-center gap-1"
                  >
                    Damaged Quantity <span className="text-destructive">*</span>
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Available: {currentStock} {uom}
                  </span>
                </div>
                <div className="relative">
                  <Input
                    id="damaged-quantity-input"
                    type="number"
                    min={1}
                    max={currentStock}
                    step={1}
                    value={damagedQtyStr}
                    placeholder="Enter damaged quantity"
                    onChange={(e) => {
                      const val = e.target.value;
                      // Only allow whole positive integers
                      if (val === "" || /^\d+$/.test(val)) {
                        setDamagedQtyStr(val);
                      }
                    }}
                    onBlur={() => setTouched(true)}
                    className={cn(
                      "pr-16 text-sm font-semibold tabular-nums",
                      qtyError && "border-destructive focus-visible:ring-destructive"
                    )}
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs font-bold text-muted-foreground">
                    {uom}
                  </div>
                </div>
                {qtyError && (
                  <p className="text-xs text-destructive font-medium flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3 w-3" />
                    {qtyError}
                  </p>
                )}
              </div>

              {/* 3. Remarks (Optional) */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="damage-remarks-input"
                  className="text-xs font-semibold text-foreground flex items-center gap-1"
                >
                  Remarks (Optional)
                </Label>
                <Textarea
                  id="damage-remarks-input"
                  rows={3}
                  value={remarks}
                  placeholder="e.g. Two units damaged during transportation, defective during inspection..."
                  onChange={(e) => setRemarks(e.target.value)}
                  className="text-xs leading-relaxed resize-none"
                />
              </div>

              {/* 3. Attachment (Optional) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground">
                    Attachment (Optional)
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Damage photograph (PNG, JPG, max 5MB)
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {attachment ? (
                  <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={attachment.url}
                        alt="Damage preview"
                        className="h-10 w-10 rounded object-cover border"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate text-foreground">
                          {attachment.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {(attachment.size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleRemoveAttachment}
                      className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex flex-col items-center justify-center gap-1.5 p-4 rounded-lg border border-dashed border-border/80 hover:border-primary/50 hover:bg-muted/30 transition cursor-pointer text-center"
                  >
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-xs font-medium text-foreground">
                      Click to upload damage photograph
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Supports JPG, PNG, WEBP up to 5MB
                    </span>
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Footer Actions */}
          <div className="border-t bg-muted/20 px-6 py-4 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="adjust-stock-form"
              size="sm"
              disabled={!isValid || isSubmitting}
              className="gap-1.5 font-semibold"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Submit Adjustment
                </>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Confirm Stock Adjustment
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground pt-1">
              Are you sure you want to adjust{" "}
              <strong className="text-foreground">
                {damagedQuantity} damaged {uom}
              </strong>{" "}
              from <strong className="text-foreground">{itemName}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Adjustment Summary */}
          <div className="rounded-lg border bg-muted/40 p-3 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Current Stock:</span>
              <span className="font-semibold text-foreground">
                {currentStock} {uom}
              </span>
            </div>
            <div className="flex justify-between items-center text-destructive">
              <span className="font-medium">Damaged to Deduct:</span>
              <span className="font-bold">
                -{damagedQuantity} {uom}
              </span>
            </div>
            <div className="flex justify-between items-center border-t pt-2 text-emerald-600">
              <span className="font-medium">Remaining Stock:</span>
              <span className="font-bold text-sm">
                {remainingStock} {uom}
              </span>
            </div>
          </div>

          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmSubmit}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5 font-semibold"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Adjusting...
                </>
              ) : (
                "Confirm Adjustment"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

