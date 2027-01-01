import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
  Package,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { hasPermission, isAdministrator } from "@/lib/permissions";
import {
  inventorySettingsService,
  type BatchAllocationStrategy,
  type InventoryTrackingMode,
} from "@/features/inventory/services/inventory-settings.service";
import { notifyInventorySettingsChanged } from "@/features/inventory/hooks/useInventorySettings";

interface InventorySettingsViewProps {
  onOpenBatchManagement?: () => void;
}

export function InventorySettingsView({ onOpenBatchManagement }: InventorySettingsViewProps) {
  const canConfigure = isAdministrator() || hasPermission("inventory:configure");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMode, setSavedMode] = useState<InventoryTrackingMode>("normal");
  const [mode, setMode] = useState<InventoryTrackingMode>("normal");
  const [strategy, setStrategy] = useState<BatchAllocationStrategy>("FEFO");
  const [allowManual, setAllowManual] = useState(true);
  const [blockExpired, setBlockExpired] = useState(true);
  const [expiryAlertDays, setExpiryAlertDays] = useState(30);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setBlockError(null);
    try {
      const data = await inventorySettingsService.getSettings();
      setSavedMode(data.trackingMode);
      setMode(data.trackingMode);
      setStrategy(data.defaultAllocationStrategy);
      setAllowManual(data.allowManualBatchSelection);
      setBlockExpired(data.blockExpiredSales);
      setExpiryAlertDays(data.expiryAlertDays);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load inventory settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const performSave = async () => {
    setSaving(true);
    setBlockError(null);
    try {
      const updated = await inventorySettingsService.updateSettings({
        trackingMode: mode,
        defaultAllocationStrategy: strategy,
        allowManualBatchSelection: allowManual,
        blockExpiredSales: blockExpired,
        expiryAlertDays: Math.max(0, Math.min(365, Math.floor(expiryAlertDays) || 0)),
      });
      setSavedMode(updated.trackingMode);
      setMode(updated.trackingMode);
      notifyInventorySettingsChanged();
      setConfirmOpen(false);
      toast.success(
        updated.trackingMode === "batch"
          ? "Batch-wise Inventory enabled for your organization."
          : "Switched back to Normal Inventory mode.",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save inventory settings.";
      setConfirmOpen(false);
      if (msg.toLowerCase().includes("cannot disable batch-wise inventory")) {
        setBlockError(msg);
      }
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    if (!canConfigure) {
      toast.error("Only authorized administrators can change inventory tracking mode.");
      return;
    }
    if (mode !== savedMode) {
      setConfirmOpen(true);
    } else {
      void performSave();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm">Loading inventory tracking configuration…</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-border/70">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold">
                Inventory Tracking Configuration
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Choose how your organization tracks stock across Purchases, Inventory, and Billing. Both modes operate on one unified system.
              </CardDescription>
            </div>
            <Badge
              className={cn(
                "text-xs font-semibold px-2.5 py-1 border-0",
                savedMode === "batch"
                  ? "bg-primary/15 text-primary"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
              )}
            >
              Active: {savedMode === "batch" ? "Batch-wise Inventory" : "Normal Inventory"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {!canConfigure && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Read-only view. Only authorized administrators can switch inventory tracking mode.
              </span>
            </div>
          )}

          {blockError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-800 dark:text-rose-200">
              <div className="flex items-start gap-2.5 max-w-2xl">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <div className="font-bold">Cannot Disable Batch-wise Inventory</div>
                  <div className="mt-0.5">{blockError}</div>
                </div>
              </div>
              {onOpenBatchManagement && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onOpenBatchManagement}
                  className="border-rose-500/40 text-rose-700 hover:bg-rose-500/10 cursor-pointer"
                >
                  Open Batch Management
                </Button>
              )}
            </div>
          )}

          {/* Mutually Exclusive Mode Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={!canConfigure || saving}
              onClick={() => setMode("normal")}
              className={cn(
                "text-left rounded-xl border-2 p-4 transition-all cursor-pointer",
                mode === "normal"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40 bg-card",
                (!canConfigure || saving) && "opacity-75 cursor-not-allowed",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground flex items-center gap-2">
                      Normal Inventory
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        Default
                      </Badge>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Standard product &amp; spare part stock tracking
                    </div>
                  </div>
                </div>
                {mode === "normal" && <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />}
              </div>
              <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                <li>• Uses existing Purchase &amp; Billing workflow unchanged</li>
                <li>• No batch number, MFG date, or expiry date required</li>
                <li>• Hides Batch Management UI automatically</li>
              </ul>
            </button>

            <button
              type="button"
              disabled={!canConfigure || saving}
              onClick={() => setMode("batch")}
              className={cn(
                "text-left rounded-xl border-2 p-4 transition-all cursor-pointer",
                mode === "batch"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40 bg-card",
                (!canConfigure || saving) && "opacity-75 cursor-not-allowed",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Boxes className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground">
                      Batch-wise Inventory
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Batch numbers, expiry dates &amp; FEFO billing
                    </div>
                  </div>
                </div>
                {mode === "batch" && <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />}
              </div>
              <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                <li>• Batch purchase entry for Products &amp; Spare Parts</li>
                <li>• FEFO automatic or manual multi-batch billing</li>
                <li>• Expiry alerts &amp; Batch Management under Masters</li>
              </ul>
            </button>
          </div>

          {/* Batch Mode Configuration Options */}
          {mode === "batch" && (
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Batch Tracking Options
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Default Billing Allocation Strategy
                  </label>
                  <select
                    value={strategy}
                    disabled={!canConfigure || saving}
                    onChange={(e) => setStrategy(e.target.value as BatchAllocationStrategy)}
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs"
                  >
                    <option value="FEFO">FEFO (First Expired, First Out — Recommended)</option>
                    <option value="MANUAL">Manual Batch Selection</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Expiry Alert Window (Days)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={365}
                    value={expiryAlertDays}
                    disabled={!canConfigure || saving}
                    onChange={(e) => setExpiryAlertDays(Number(e.target.value) || 0)}
                    className="h-9 text-xs bg-background"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5">
                  <div>
                    <div className="text-xs font-semibold">Allow Manual Batch Selection</div>
                    <div className="text-[11px] text-muted-foreground">
                      Let cashiers override FEFO and split batches manually
                    </div>
                  </div>
                  <Switch
                    checked={allowManual}
                    disabled={!canConfigure || saving}
                    onCheckedChange={setAllowManual}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5">
                  <div>
                    <div className="text-xs font-semibold">Block Expired Stock Sales</div>
                    <div className="text-[11px] text-muted-foreground">
                      Prevent billing expired batches automatically
                    </div>
                  </div>
                  <Switch
                    checked={blockExpired}
                    disabled={!canConfigure || saving}
                    onCheckedChange={setBlockExpired}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t">
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>
                Existing stock is never silently converted. Historical batch &amp; invoice snapshots are always preserved.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {savedMode === "batch" && onOpenBatchManagement && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenBatchManagement}
                  className="cursor-pointer"
                >
                  Open Batch Management
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                disabled={!canConfigure || saving}
                onClick={handleSaveClick}
                className="gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Configuration
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={(o) => !o && !saving && setConfirmOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {mode === "batch"
                ? "Enable Batch-wise Inventory?"
                : "Switch back to Normal Inventory?"}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="text-xs text-muted-foreground space-y-2 pt-1">
                {mode === "batch" ? (
                  <>
                    <p>
                      Purchases will require a <strong>Batch Number</strong> (with optional MFG &amp; Expiry dates) for both Products and Spare Parts.
                    </p>
                    <p>
                      Existing stock will <strong>not</strong> be auto-converted into fake batches. You can explicitly allocate opening stock in <strong>Batch Management</strong> anytime.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      All batch-specific UI in Purchase, Inventory, and Billing will be hidden. Historical batch records and invoice snapshots remain preserved.
                    </p>
                    <p>
                      This change is allowed only when all active batch quantities are reconciled to <strong>0</strong>.
                    </p>
                  </>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void performSave()} disabled={saving} className="gap-1.5">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
