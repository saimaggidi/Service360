import React, { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, Boxes, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  inventorySettingsService,
  type BatchItemType,
  type InventoryBatchDto,
} from "@/features/inventory/services/inventory-settings.service";

export interface BatchAllocationSelection {
  batchId: string;
  batchNumber: string;
  expiryDate: string | null;
  quantity: number;
}

interface BatchSelectStripProps {
  itemType: BatchItemType;
  itemId: string;
  itemName: string;
  requiredQty: number;
  allowManual: boolean;
  blockExpiredSales: boolean;
  mode: "FEFO" | "MANUAL";
  allocations: BatchAllocationSelection[];
  onChange: (nextMode: "FEFO" | "MANUAL", nextAllocations: BatchAllocationSelection[]) => void;
}

export function BatchSelectStrip({
  itemType,
  itemId,
  itemName,
  requiredQty,
  allowManual,
  blockExpiredSales,
  mode,
  allocations,
  onChange,
}: BatchSelectStripProps) {
  const [batches, setBatches] = useState<InventoryBatchDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [draftQtyMap, setDraftQtyMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!itemId) return;
    let active = true;
    setLoading(true);
    inventorySettingsService
      .getEligibleBatches(itemType, itemId)
      .then((list) => {
        if (!active) return;
        setBatches(list);
      })
      .catch(() => {
        if (active) setBatches([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [itemType, itemId]);

  const fefoPreview = useMemo(() => {
    const out: BatchAllocationSelection[] = [];
    let remaining = requiredQty;
    for (const b of batches) {
      if (remaining <= 0) break;
      if (blockExpiredSales && b.isExpired) continue;
      if (b.availableQuantity <= 0) continue;
      const take = Math.min(b.availableQuantity, remaining);
      remaining -= take;
      out.push({
        batchId: b.batchId,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        quantity: take,
      });
    }
    return { list: out, shortBy: remaining };
  }, [batches, requiredQty, blockExpiredSales]);

  const activeList = mode === "MANUAL" && allocations.length > 0 ? allocations : fefoPreview.list;
  const activeSum = activeList.reduce((s, a) => s + a.quantity, 0);
  const manualMismatch = mode === "MANUAL" && allocations.length > 0 && activeSum !== requiredQty;
  const draftSum = Object.values(draftQtyMap).reduce((s, n) => s + (n || 0), 0);

  const openManualModal = () => {
    const initial: Record<string, number> = {};
    for (const a of activeList) {
      initial[a.batchId] = a.quantity;
    }
    setDraftQtyMap(initial);
    setModalOpen(true);
  };

  const applyManualSelection = () => {
    const next: BatchAllocationSelection[] = [];
    for (const b of batches) {
      const q = Math.floor(draftQtyMap[b.batchId] || 0);
      if (q > 0) {
        next.push({
          batchId: b.batchId,
          batchNumber: b.batchNumber,
          expiryDate: b.expiryDate,
          quantity: q,
        });
      }
    }
    onChange("MANUAL", next);
    setModalOpen(false);
  };

  if (loading) {
    return (
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" />
        Loading batches…
      </div>
    );
  }

  return (
    <>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 px-3 py-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <Boxes className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="font-semibold text-foreground">
            {mode === "MANUAL" ? "Manual Batch:" : "FEFO Auto:"}
          </span>
          {activeList.length > 0 ? (
            activeList.map((a) => (
              <Badge key={a.batchId} variant="secondary" className="text-[10px] font-mono px-1.5 py-0">
                {a.batchNumber} × {a.quantity}
                {a.expiryDate ? ` (exp ${a.expiryDate})` : ""}
              </Badge>
            ))
          ) : (
            <span className="text-rose-600 font-medium inline-flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              No eligible non-expired batch stock
            </span>
          )}
          {mode === "FEFO" && fefoPreview.shortBy > 0 && activeList.length > 0 && (
            <span className="text-rose-600 font-medium">
              (Short by {fefoPreview.shortBy})
            </span>
          )}
          {manualMismatch && (
            <span className="text-rose-600 font-medium inline-flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Allocated {activeSum} ≠ Qty {requiredQty}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {mode === "MANUAL" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange("FEFO", [])}
              className="h-6 px-2 text-[10px] cursor-pointer"
            >
              Reset FEFO
            </Button>
          )}
          {allowManual && batches.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openManualModal}
              className="h-6 px-2 text-[10px] cursor-pointer bg-background"
            >
              Select / Split Batch
            </Button>
          )}
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={(o) => !o && setModalOpen(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">Select Batch(es) — {itemName}</DialogTitle>
            <DialogDescription className="text-xs">
              Allocate exactly <strong>{requiredQty}</strong> unit(s) across eligible batches. Expired batches cannot be selected.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-72 overflow-y-auto divide-y rounded-lg border">
            {batches.map((b) => {
              const disabled = blockExpiredSales && b.isExpired;
              const val = draftQtyMap[b.batchId] ?? 0;
              return (
                <div
                  key={b.batchId}
                  className={cn(
                    "flex items-center justify-between gap-3 px-3 py-2 text-xs",
                    disabled && "bg-rose-500/5 opacity-70",
                  )}
                >
                  <div>
                    <div className="font-mono font-semibold text-foreground flex items-center gap-1.5">
                      <span>{b.batchNumber}</span>
                      {b.isExpired && (
                        <Badge className="bg-rose-100 text-rose-700 border-0 text-[9px] px-1 py-0">
                          Expired
                        </Badge>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Exp: {b.expiryDate || "No Expiry"} · Avail: {b.availableQuantity}
                    </div>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={b.availableQuantity}
                    disabled={disabled}
                    value={val}
                    onChange={(e) => {
                      const n = Math.max(0, Math.min(b.availableQuantity, Math.floor(Number(e.target.value) || 0)));
                      setDraftQtyMap((prev) => ({ ...prev, [b.batchId]: n }));
                    }}
                    className="h-8 w-20 text-right font-mono text-xs"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className={cn(draftSum === requiredQty ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold")}>
              Allocated: {draftSum} / {requiredQty}
            </span>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={draftSum !== requiredQty} onClick={applyManualSelection}>
              Apply Batch Allocation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
