import React, { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  inventorySettingsService,
  type BatchItemType,
  type BatchSummaryDto,
  type InventoryBatchDto,
} from "@/features/inventory/services/inventory-settings.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord } from "@/types/masters.types";

export function BatchManagementView() {
  const [batches, setBatches] = useState<InventoryBatchDto[]>([]);
  const [summary, setSummary] = useState<BatchSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [itemTypeFilter, setItemTypeFilter] = useState<"" | BatchItemType>("");
  const [statusFilter, setStatusFilter] = useState("");

  // Reconcile modal
  const [reconcileTarget, setReconcileTarget] = useState<InventoryBatchDto | null>(null);
  const [reconcileQty, setReconcileQty] = useState(0);
  const [reconcileReason, setReconcileReason] = useState("Stock reconciliation");
  const [reconcileType, setReconcileType] = useState<"CORRECTION" | "DAMAGED" | "EXPIRED" | "MISSING">("CORRECTION");
  const [reconciling, setReconciling] = useState(false);

  // Opening allocation modal
  const [openAllocModal, setOpenAllocModal] = useState(false);
  const [allocItemType, setAllocItemType] = useState<BatchItemType>("product");
  const [allocItemId, setAllocItemId] = useState("");
  const [allocBatchNo, setAllocBatchNo] = useState("");
  const [allocMfg, setAllocMfg] = useState("");
  const [allocExp, setAllocExp] = useState("");
  const [allocQty, setAllocQty] = useState(1);
  const [allocating, setAllocating] = useState(false);
  const [products, setProducts] = useState<MasterRecord[]>([]);
  const [spares, setSpares] = useState<MasterRecord[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, sumRes] = await Promise.all([
        inventorySettingsService.listBatches({
          page: 1,
          limit: 100,
          search: search || undefined,
          itemType: itemTypeFilter || undefined,
          status: statusFilter || undefined,
        }),
        inventorySettingsService.getBatchSummary(),
      ]);
      setBatches(listRes.data);
      setSummary(sumRes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load inventory batches.");
    } finally {
      setLoading(false);
    }
  }, [search, itemTypeFilter, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!openAllocModal) return;
    void Promise.all([
      mastersService.list("products", { page: 1, limit: 100 }),
      mastersService.list("spare-parts", { page: 1, limit: 100 }),
    ]).then(([p, s]) => {
      setProducts(Array.isArray(p?.data) ? p.data : []);
      setSpares(Array.isArray(s?.data) ? s.data : []);
    });
  }, [openAllocModal]);

  const handleReconcile = async () => {
    if (!reconcileTarget) return;
    setReconciling(true);
    try {
      await inventorySettingsService.reconcileBatch(reconcileTarget.batchId, {
        newAvailableQuantity: Math.max(0, Math.floor(reconcileQty)),
        reason: reconcileReason.trim() || "Batch reconciliation",
        adjustmentType: reconcileType,
      });
      toast.success(`Batch "${reconcileTarget.batchNumber}" reconciled.`);
      setReconcileTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reconcile batch.");
    } finally {
      setReconciling(false);
    }
  };

  const handleOpeningAlloc = async () => {
    if (!allocItemId || !allocBatchNo.trim() || allocQty <= 0) {
      toast.error("Please select an item, enter a batch number, and set quantity > 0.");
      return;
    }
    setAllocating(true);
    try {
      await inventorySettingsService.allocateOpeningStock({
        itemType: allocItemType,
        productId: allocItemType === "product" ? allocItemId : null,
        sparePartId: allocItemType === "spare_part" ? allocItemId : null,
        batchNumber: allocBatchNo.trim(),
        manufacturingDate: allocMfg || null,
        expiryDate: allocExp || null,
        quantity: Math.floor(allocQty),
      });
      toast.success("Opening batch allocated successfully.");
      setOpenAllocModal(false);
      setAllocItemId("");
      setAllocBatchNo("");
      setAllocMfg("");
      setAllocExp("");
      setAllocQty(1);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to allocate opening batch.");
    } finally {
      setAllocating(false);
    }
  };

  const itemChoices = allocItemType === "product" ? products : spares;

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-border/70">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-muted-foreground">Active Batches</div>
              <div className="text-2xl font-bold mt-0.5">{summary?.activeBatches ?? 0}</div>
            </div>
            <Boxes className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-muted-foreground">Total Available Qty</div>
              <div className="text-2xl font-bold mt-0.5">{summary?.totalAvailableQty ?? 0}</div>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </CardContent>
        </Card>
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Expiring ({summary?.expiryAlertDays ?? 30}d)
              </div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                {summary?.expiringSoonBatches ?? 0}
              </div>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </CardContent>
        </Card>
        <Card className="border-rose-500/30 bg-rose-500/5">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">Expired Batches</div>
              <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-0.5">
                {summary?.expiredBatches ?? 0}
              </div>
            </div>
            <AlertTriangle className="h-5 w-5 text-rose-600" />
          </CardContent>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch, product, supplier…"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <select
            value={itemTypeFilter}
            onChange={(e) => setItemTypeFilter(e.target.value as "" | BatchItemType)}
            className="h-8 rounded-md border bg-background px-2 text-xs"
          >
            <option value="">All Types</option>
            <option value="product">Products</option>
            <option value="spare_part">Spare Parts</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border bg-background px-2 text-xs"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRED">Expired</option>
            <option value="DEPLETED">Depleted</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} className="h-8 text-xs gap-1.5 cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setOpenAllocModal(true)} className="h-8 text-xs gap-1.5 cursor-pointer">
            <Plus className="h-3.5 w-3.5" />
            Allocate Opening Batch
          </Button>
        </div>
      </div>

      {/* Batch Table */}
      <div className="rounded-xl border bg-card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-muted/60 text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 text-left font-semibold">Batch No.</th>
              <th className="px-3 py-2.5 text-left font-semibold">Item</th>
              <th className="px-3 py-2.5 text-left font-semibold">Supplier / PO</th>
              <th className="px-3 py-2.5 text-left font-semibold">MFG Date</th>
              <th className="px-3 py-2.5 text-left font-semibold">Expiry Date</th>
              <th className="px-3 py-2.5 text-right font-semibold">Available / Initial</th>
              <th className="px-3 py-2.5 text-left font-semibold">Status</th>
              <th className="px-3 py-2.5 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto mb-1 text-primary" />
                  Loading batches…
                </td>
              </tr>
            ) : batches.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-muted-foreground">
                  No batches found. Create a batch purchase or allocate opening stock.
                </td>
              </tr>
            ) : (
              batches.map((b) => {
                const expiringSoon =
                  !b.isExpired &&
                  b.availableQuantity > 0 &&
                  b.daysToExpiry !== null &&
                  b.daysToExpiry <= (summary?.expiryAlertDays ?? 30);
                return (
                  <tr key={b.batchId} className={cn(b.isExpired && b.availableQuantity > 0 && "bg-rose-500/5")}>
                    <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{b.batchNumber}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-foreground">{b.itemName}</div>
                      <div className="text-[10px] text-muted-foreground capitalize">
                        {b.itemType === "spare_part" ? "Spare Part" : "Product"}
                        {b.sku ? ` · ${b.sku}` : ""}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">
                      <div>{b.supplierName || "—"}</div>
                      {b.poCode && <div className="text-[10px] font-mono">{b.poCode}</div>}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">{b.manufacturingDate || "—"}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      <div>{b.expiryDate || "No Expiry"}</div>
                      {b.isExpired && b.availableQuantity > 0 && (
                        <div className="text-[10px] text-rose-600 font-semibold">Expired</div>
                      )}
                      {expiringSoon && (
                        <div className="text-[10px] text-amber-600 font-semibold">
                          In {b.daysToExpiry}d
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      <span className="font-bold text-foreground">{b.availableQuantity}</span>
                      <span className="text-muted-foreground"> / {b.initialQuantity}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      {b.status === "EXPIRED" ? (
                        <Badge className="bg-rose-100 text-rose-700 border-0 text-[10px]">Expired</Badge>
                      ) : b.status === "DEPLETED" ? (
                        <Badge variant="outline" className="text-[10px]">Depleted</Badge>
                      ) : expiringSoon ? (
                        <Badge className="bg-amber-100 text-amber-800 border-0 text-[10px]">Expiring Soon</Badge>
                      ) : (
                        <Badge className="bg-emerald-100 text-emerald-700 border-0 text-[10px]">Active</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setReconcileTarget(b);
                          setReconcileQty(b.availableQuantity);
                          setReconcileReason("Batch stock reconciliation");
                          setReconcileType(b.isExpired ? "EXPIRED" : "CORRECTION");
                        }}
                        className="h-7 px-2 text-[11px] gap-1 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        Reconcile
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Reconcile Batch Dialog */}
      <Dialog open={!!reconcileTarget} onOpenChange={(o) => !o && !reconciling && setReconcileTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reconcile Batch — {reconcileTarget?.batchNumber}</DialogTitle>
            <DialogDescription className="text-xs">
              Adjust available quantity for {reconcileTarget?.itemName}. Aggregated inventory stock updates by the exact same delta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <label className="font-semibold">New Available Quantity</label>
              <Input
                type="number"
                min={0}
                value={reconcileQty}
                onChange={(e) => setReconcileQty(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold">Adjustment Type</label>
              <select
                value={reconcileType}
                onChange={(e) => setReconcileType(e.target.value as typeof reconcileType)}
                className="h-9 w-full rounded-md border bg-background px-2 text-xs"
              >
                <option value="CORRECTION">Correction / Count</option>
                <option value="EXPIRED">Expired Write-off</option>
                <option value="DAMAGED">Damaged</option>
                <option value="MISSING">Missing / Lost</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold">Reason</label>
              <Input
                value={reconcileReason}
                onChange={(e) => setReconcileReason(e.target.value)}
                placeholder="Reason for adjustment"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setReconcileTarget(null)} disabled={reconciling}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void handleReconcile()} disabled={reconciling} className="gap-1.5">
              {reconciling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Reconciliation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Allocate Opening Batch Dialog */}
      <Dialog open={openAllocModal} onOpenChange={(o) => !o && !allocating && setOpenAllocModal(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Allocate Opening Stock to Batch</DialogTitle>
            <DialogDescription className="text-xs">
              Assign legacy unbatched stock into an explicit batch record without double-counting total product stock.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold">Item Type</label>
                <select
                  value={allocItemType}
                  onChange={(e) => {
                    setAllocItemType(e.target.value as BatchItemType);
                    setAllocItemId("");
                  }}
                  className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                >
                  <option value="product">Product</option>
                  <option value="spare_part">Spare Part</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold">Quantity *</label>
                <Input
                  type="number"
                  min={1}
                  value={allocQty}
                  onChange={(e) => setAllocQty(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold">Item *</label>
              <select
                value={allocItemId}
                onChange={(e) => setAllocItemId(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-2 text-xs"
              >
                <option value="">Select {allocItemType === "product" ? "product" : "spare part"}…</option>
                {itemChoices.map((c) => {
                  const rec = c as MasterRecord & { productId?: string; sparePartId?: string };
                  const id = String(rec.productId || rec.sparePartId || rec.id || "");
                  return (
                    <option key={id} value={id}>
                      {c.name}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold">Batch Number *</label>
              <Input
                value={allocBatchNo}
                onChange={(e) => setAllocBatchNo(e.target.value)}
                placeholder="e.g. OPEN-2026-01"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold">MFG Date (Optional)</label>
                <Input type="date" value={allocMfg} onChange={(e) => setAllocMfg(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="font-semibold">Expiry Date (Optional)</label>
                <Input type="date" value={allocExp} onChange={(e) => setAllocExp(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpenAllocModal(false)} disabled={allocating}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void handleOpeningAlloc()} disabled={allocating} className="gap-1.5">
              {allocating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Batch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
