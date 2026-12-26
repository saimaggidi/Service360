import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  Boxes,
  CalendarDays,
  History,
  Loader2,
  RefreshCw,
  Upload,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/data-primitives";
import { BackButton, ProductSelectCombobox } from "@/components/shared";
import type { CatalogProductItem } from "@/components/shared/catalog/ProductSelectCombobox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTimeParts } from "@/lib/date-utils";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import {
  staffSparesService,
  type DailyMovementResponse,
  type SpareReturnCondition,
  type StaffSpareTransfer,
  type StaffTrunkItem,
} from "@/features/staff/services/staff-spares.service";

interface CatalogSpareOption {
  id: string;
  name: string;
}

function getTodayIso(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60_000);
  return ist.toISOString().slice(0, 10);
}

function makeKey(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function extractSafeLabel(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj.name === "string" && obj.name.trim()) return obj.name.trim();
    if (typeof obj.label === "string" && obj.label.trim()) return obj.label.trim();
  }
  return fallback;
}

function transferBadge(type: StaffSpareTransfer["transferType"]): {
  label: string;
  tone: "success" | "warning" | "info";
} {
  if (type === "ISSUE") return { label: "Taken", tone: "success" };
  if (type === "RETURN") return { label: "Returned", tone: "warning" };
  return { label: "Used", tone: "info" };
}

export function StaffSparePartsManagePage() {
  const { staffMemberId } = useParams({ from: "/staff-spares_/$staffMemberId" });
  const canMutate =
    hasPermission("staff_spares:manage") ||
    hasPermission("staff:create") ||
    hasPermission("staff:edit") ||
    hasPermission("inventory:edit");

  const [tab, setTab] = useState("spareparts");
  const [staffInfo, setStaffInfo] = useState<{
    name: string;
    code: string;
    phone: string;
    isActive: boolean;
  } | null>(null);
  const [trunk, setTrunk] = useState<StaffTrunkItem[]>([]);
  const [trunkError, setTrunkError] = useState<string | null>(null);
  const [dailyDate, setDailyDate] = useState<string>(() => getTodayIso());
  const [daily, setDaily] = useState<DailyMovementResponse | null>(null);
  const [transfers, setTransfers] = useState<StaffSpareTransfer[]>([]);
  const [historyType, setHistoryType] = useState<"ALL" | "ISSUE" | "CONSUME" | "RETURN">("ALL");
  const [historyPartId, setHistoryPartId] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  // Assign form (matches StaffDetailPage 2-column UI)
  const [selectedPart, setSelectedPart] = useState<CatalogProductItem | null>(null);
  const [selectedPartSku, setSelectedPartSku] = useState("");
  const [assignQty, setAssignQty] = useState(1);
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);

  // Return modal (matches StaffDetailPage inline Return action + Condition)
  const [returningPart, setReturningPart] = useState<StaffTrunkItem | null>(null);
  const [returnQty, setReturnQty] = useState(1);
  const [returnCondition, setReturnCondition] = useState<SpareReturnCondition>("Good");
  const [returnNotes, setReturnNotes] = useState("");
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);

  const isActionInProgress = isSubmittingAssign || isSubmittingReturn;

  const loadCore = useCallback(async () => {
    if (!staffMemberId) return;
    setLoading(true);
    setTrunkError(null);
    try {
      const [staffRes, trunkRes] = await Promise.all([
        apiClient.get<Record<string, unknown>>(`/api/staff/${staffMemberId}`).catch(() => null),
        staffSparesService.getStaffTrunk(staffMemberId),
      ]);
      if (staffRes) {
        const s = unwrapApiData<Record<string, unknown>>(staffRes);
        setStaffInfo({
          name: String(s.name || "Field Staff"),
          code: String(s.code || ""),
          phone: String(s.phone || ""),
          isActive: s.isActive !== false,
        });
      }
      setTrunk(trunkRes);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load staff spare parts";
      setTrunkError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [staffMemberId]);

  const loadDaily = useCallback(async () => {
    if (!staffMemberId) return;
    try {
      const res = await staffSparesService.getDailyMovement(staffMemberId, dailyDate);
      setDaily(res);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load stock report");
    }
  }, [staffMemberId, dailyDate]);

  const loadHistory = useCallback(async () => {
    if (!staffMemberId) return;
    try {
      const res = await staffSparesService.getTransfers(staffMemberId, {
        limit: 200,
        transferType: historyType === "ALL" ? undefined : historyType,
        sparePartId: historyPartId === "ALL" ? undefined : historyPartId,
      });
      setTransfers(res);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load movement history");
    }
  }, [staffMemberId, historyType, historyPartId]);

  useEffect(() => {
    void loadCore();
  }, [loadCore]);

  const partFilterOptions = useMemo<CatalogSpareOption[]>(() => {
    const map = new Map<string, string>();
    trunk.forEach((t) => {
      if (t.sparePartId && t.name) map.set(t.sparePartId, t.name);
    });
    transfers.forEach((t) => {
      if (t.sparePartId && t.spareName) map.set(t.sparePartId, t.spareName);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [trunk, transfers]);

  useEffect(() => {
    void loadDaily();
  }, [loadDaily]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const refreshAll = async () => {
    await Promise.all([loadCore(), loadDaily(), loadHistory()]);
  };

  const totalHeldQty = useMemo(
    () => trunk.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [trunk],
  );

  const handleAssignPart = async () => {
    if (isActionInProgress || !canMutate) return;
    if (!selectedPart || !selectedPartSku || !staffMemberId) {
      toast.error("Please select a spare part from the catalog.");
      return;
    }

    const qtyToAssign = Math.trunc(Number(assignQty) || 0);
    if (qtyToAssign <= 0) {
      toast.error("Quantity must be greater than zero.");
      return;
    }

    const storeStock = Number(selectedPart.storeStock ?? selectedPart.stock ?? 0);
    const isNegativeAllowed = Boolean(selectedPart.negativeStockAllowed);
    const safeUom = extractSafeLabel(selectedPart.uom, "PCS");
    if (!isNegativeAllowed && qtyToAssign > storeStock) {
      toast.error(`Exceeds available store balance (${storeStock} ${safeUom})`);
      return;
    }

    setIsSubmittingAssign(true);
    try {
      const updated = await staffSparesService.assignSpareToStaff({
        staffMemberId,
        sparePartId: selectedPart.id,
        quantity: qtyToAssign,
        idempotencyKey: makeKey("issue"),
      });
      setTrunk(updated);
      setSelectedPart(null);
      setSelectedPartSku("");
      setAssignQty(1);
      toast.success(`Assigned ${qtyToAssign} ${safeUom} to ${staffInfo?.name || "technician"}.`);
      await Promise.all([loadDaily(), loadHistory()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to assign spare part");
    } finally {
      setIsSubmittingAssign(false);
    }
  };

  const handleReturnPart = async () => {
    if (isActionInProgress || !canMutate || !returningPart) return;
    const qty = Math.trunc(Number(returnQty) || 0);
    if (qty <= 0) {
      toast.error("Return quantity must be greater than zero.");
      return;
    }
    if (qty > returningPart.quantity) {
      toast.error(`Cannot return more than held qty (${returningPart.quantity}).`);
      return;
    }

    setIsSubmittingReturn(true);
    try {
      const updated = await staffSparesService.returnSpareFromStaff({
        staffMemberId,
        sparePartId: returningPart.sparePartId,
        quantity: qty,
        condition: returnCondition,
        notes: returnNotes.trim() || null,
        idempotencyKey: makeKey("return"),
      });
      setTrunk(updated);
      toast.success(`Returned ${qty} unit(s) as ${returnCondition}.`);
      setReturningPart(null);
      setReturnQty(1);
      setReturnCondition("Good");
      setReturnNotes("");
      await Promise.all([loadDaily(), loadHistory()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to return spare part");
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-2.5">
          <BackButton fallbackTo="/staff-spares" />
          <span className="truncate">
            Manage Parts{staffInfo?.name ? ` — ${staffInfo.name}` : ""}
          </span>
        </div>
      }
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refreshAll()}
          disabled={loading || isActionInProgress}
          className="gap-1.5 cursor-pointer"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <Card className="border-border/70">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-sm text-foreground">
                {staffInfo?.name || "Field Agent"}
              </div>
              <div className="text-muted-foreground font-mono">
                {staffInfo?.code || "—"} {staffInfo?.phone ? `· ${staffInfo.phone}` : ""}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={staffInfo?.isActive !== false ? "success" : "muted"}>
                {staffInfo?.isActive !== false ? "Active Field Agent" : "Inactive"}
              </StatusBadge>
              <StatusBadge tone="info">{trunk.length} SKUs</StatusBadge>
              <StatusBadge tone="primary">{totalHeldQty} Holding</StatusBadge>
            </div>
          </CardContent>
        </Card>

        <Tabs value={tab} onValueChange={setTab} className="space-y-4">
          <TabsList className="w-full justify-start overflow-x-auto flex-nowrap">
            <TabsTrigger value="spareparts" className="gap-1.5 text-xs">
              <Boxes className="h-3.5 w-3.5" /> Spare Parts
            </TabsTrigger>
            <TabsTrigger value="stockreport" className="gap-1.5 text-xs">
              <CalendarDays className="h-3.5 w-3.5" /> Stock Report
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-1.5 text-xs">
              <History className="h-3.5 w-3.5" /> Movement History
            </TabsTrigger>
          </TabsList>

          {/* 1. Spare Parts (exact same 2-column layout as StaffDetailPage) */}
          <TabsContent value="spareparts" className="grid gap-4 lg:grid-cols-[1fr_2fr]">
            {/* Left Card: Assign Spare Part */}
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] h-fit">
              <CardContent className="p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-foreground flex items-center gap-1.5">
                      <Wrench className="h-4 w-4 text-primary" />
                      Assign Spare Part
                    </h3>
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      Spares Only
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Allocate spare parts from store to this technician&apos;s handheld trunk.
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                    Select Spare Part
                  </Label>
                  <ProductSelectCombobox
                    value={selectedPartSku}
                    valueName={selectedPart?.name}
                    onlySpares={true}
                    type="spare_parts"
                    disableTaxFetch={true}
                    placeholder="Choose Catalog Part"
                    searchPlaceholder="Search spare parts by name, SKU, code..."
                    allowClear={true}
                    showPrice={true}
                    showCode={true}
                    showCategory={true}
                    className="h-10 text-xs"
                    onSelect={(item) => {
                      setSelectedPart(item);
                      setSelectedPartSku(item.sku || item.code || item.id);
                    }}
                    onClear={() => {
                      setSelectedPart(null);
                      setSelectedPartSku("");
                    }}
                  />
                </div>

                {selectedPart &&
                  (() => {
                    const safeUom = extractSafeLabel(selectedPart.uom, "PCS");
                    const safeName = extractSafeLabel(selectedPart.name, "Spare Part");
                    const safeSku = extractSafeLabel(selectedPart.sku || selectedPart.code, "SPARE");
                    const storeBalance = Number(selectedPart.storeStock ?? selectedPart.stock ?? 0);
                    return (
                      <div className="rounded-md border bg-muted/40 p-2.5 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{safeName}</span>
                          <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 bg-background">
                            {safeSku}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
                          <span>
                            Rate: ₹
                            {Number(
                              selectedPart.sellPrice || selectedPart.price || selectedPart.mrp || 0,
                            ).toLocaleString("en-IN")}
                          </span>
                          <span>
                            Store Stock:{" "}
                            <strong className={storeBalance > 0 ? "text-emerald-700" : "text-destructive"}>
                              {storeBalance} {safeUom}
                            </strong>
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                      Quantity to Assign
                    </Label>
                    {selectedPart && (
                      <span className="text-[10px] text-muted-foreground">
                        Store Stock: {Number(selectedPart.storeStock ?? selectedPart.stock ?? 0)}{" "}
                        {extractSafeLabel(selectedPart.uom, "PCS")}
                        {selectedPart.negativeStockAllowed && " (Backorder Allowed)"}
                      </span>
                    )}
                  </div>
                  <Input
                    type="number"
                    min={1}
                    max={
                      selectedPart && !selectedPart.negativeStockAllowed
                        ? Math.max(0, Number(selectedPart.storeStock ?? selectedPart.stock ?? 0))
                        : undefined
                    }
                    value={assignQty}
                    onChange={(e) => setAssignQty(Math.max(1, Number(e.target.value)))}
                    className="h-10 text-xs"
                    disabled={isActionInProgress || !canMutate}
                  />
                  {selectedPart &&
                    !selectedPart.negativeStockAllowed &&
                    assignQty > (Number(selectedPart.storeStock ?? selectedPart.stock) || 0) && (
                      <p className="text-[11px] text-destructive font-medium">
                        Exceeds available store balance (
                        {Number(selectedPart.storeStock ?? selectedPart.stock ?? 0)}{" "}
                        {extractSafeLabel(selectedPart.uom, "PCS")})
                      </p>
                    )}
                </div>

                <Button
                  onClick={() => void handleAssignPart()}
                  disabled={
                    !canMutate ||
                    isActionInProgress ||
                    !selectedPartSku ||
                    (!selectedPart?.negativeStockAllowed &&
                      assignQty > (Number(selectedPart?.storeStock ?? selectedPart?.stock) || 0))
                  }
                  className="w-full h-10 text-xs font-bold cursor-pointer gap-1.5"
                >
                  {isSubmittingAssign ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Assigning...
                    </>
                  ) : (
                    <>
                      <span className="text-sm font-medium">+</span> Assign Stock Part
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Right Card: Handheld Trunk Inventory */}
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-foreground">
                      Handheld Trunk Inventory
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Real-time stock currently held by {staffInfo?.name || "technician"}.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void loadCore()}
                    disabled={loading || isActionInProgress}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer gap-1"
                  >
                    <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
                    Refresh
                  </Button>
                </div>

                <div className="overflow-x-auto border rounded-md">
                  {loading ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-muted-foreground text-xs">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>Loading handheld trunk stock...</span>
                    </div>
                  ) : trunkError ? (
                    <div className="py-8 px-4 text-center space-y-2.5">
                      <AlertCircle className="h-6 w-6 text-destructive mx-auto" />
                      <div className="text-xs font-semibold text-destructive">
                        Failed to load handheld trunk inventory
                      </div>
                      <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                        {trunkError}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void loadCore()}
                        className="mt-2 text-xs gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" /> Retry Loading
                      </Button>
                    </div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                          <th className="px-4 py-3">Part Name</th>
                          <th className="px-4 py-3">SKU Code</th>
                          <th className="px-4 py-3 text-center">Qty Held</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trunk.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                              No spare parts currently assigned in handheld trunk.
                            </td>
                          </tr>
                        ) : (
                          trunk.map((item) => (
                            <tr
                              key={item.staffSparePartId || item.sparePartId}
                              className="border-b last:border-0 hover:bg-muted/20"
                            >
                              <td className="px-4 py-3.5 font-bold text-foreground">
                                <div>{item.name}</div>
                                {item.code && (
                                  <div className="text-[10px] text-muted-foreground font-mono">
                                    {item.code}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[10px] text-muted-foreground">
                                {item.sku}
                              </td>
                              <td className="px-4 py-3.5 text-center font-bold text-foreground text-xs">
                                {item.quantity} {extractSafeLabel(item.uom, "units")}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
                                  disabled={!canMutate || isActionInProgress}
                                  onClick={() => {
                                    setReturningPart(item);
                                    setReturnQty(1);
                                    setReturnCondition("Good");
                                    setReturnNotes("");
                                  }}
                                >
                                  <Upload className="h-3 w-3 rotate-180" />
                                  Return
                                </Button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 2. Stock Report (Day-wise Opening / Taken / Used / Returned / Holding) */}
          <TabsContent value="stockreport" className="space-y-3">
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Date:</Label>
              <Input
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                className="h-9 w-[160px] text-xs"
              />
            </div>

            <Card className="border-border/70 overflow-hidden">
              {!daily || daily.items.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No spare part balances or movements for {dailyDate}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-b text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5">Spare Part</th>
                        <th className="px-3 py-2.5 text-right">Opening</th>
                        <th className="px-3 py-2.5 text-right">Taken</th>
                        <th className="px-3 py-2.5 text-right">Used</th>
                        <th className="px-3 py-2.5 text-right">Returned</th>
                        <th className="px-4 py-2.5 text-right">Holding</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {daily.items.map((r) => (
                        <tr key={r.sparePartId} className="hover:bg-muted/20">
                          <td className="px-4 py-2.5">
                            <div className="font-semibold text-foreground">{r.name}</div>
                            <div className="text-[10px] font-mono text-muted-foreground">{r.sku}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{r.openingStock}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700 font-medium">
                            {r.issued}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground font-medium">
                            {r.used}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-amber-700 font-medium">
                            {r.returned}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-bold text-primary">
                            {r.closingStock}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-muted/40 border-t font-bold">
                      <tr>
                        <td className="px-4 py-2.5">Totals</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{daily.totals.openingStock}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
                          {daily.totals.issued}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{daily.totals.used}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-amber-700">
                          {daily.totals.returned}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-primary">
                          {daily.totals.closingStock}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* 3. Movement History (Audit Trail) */}
          <TabsContent value="history" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={historyType}
                onValueChange={(v) => setHistoryType(v as "ALL" | "ISSUE" | "CONSUME" | "RETURN")}
              >
                <SelectTrigger className="h-9 w-[140px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="ISSUE">Taken</SelectItem>
                  <SelectItem value="CONSUME">Used</SelectItem>
                  <SelectItem value="RETURN">Returned</SelectItem>
                </SelectContent>
              </Select>

              <Select value={historyPartId} onValueChange={setHistoryPartId}>
                <SelectTrigger className="h-9 w-[200px] text-xs">
                  <SelectValue placeholder="All Parts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Parts</SelectItem>
                  {partFilterOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Card className="border-border/70 overflow-hidden">
              {transfers.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No movement history found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-b text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5">Date &amp; Time</th>
                        <th className="px-3 py-2.5">Type</th>
                        <th className="px-3 py-2.5">Spare Part</th>
                        <th className="px-3 py-2.5 text-right">Qty</th>
                        <th className="px-3 py-2.5 text-right">Holding Bal</th>
                        <th className="px-3 py-2.5">Condition / Ref</th>
                        <th className="px-4 py-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {transfers.map((t) => {
                        const dt = formatDateTimeParts(t.transferDate);
                        const badge = transferBadge(t.transferType);
                        return (
                          <tr key={t.transferId} className="hover:bg-muted/20">
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <div className="font-medium">{dt.date}</div>
                              {dt.time && (
                                <div className="text-[10px] text-muted-foreground">{dt.time}</div>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-medium">{t.spareName || "—"}</div>
                              <div className="text-[10px] font-mono text-muted-foreground">
                                {t.spareSku || ""}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                              {t.quantity}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                              {t.targetBalance}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {t.condition ? (
                                <StatusBadge tone={t.condition === "Good" ? "success" : "destructive"}>
                                  {t.condition}
                                </StatusBadge>
                              ) : t.referenceCode ? (
                                <span className="font-mono font-semibold text-primary">
                                  {t.referenceCode}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-muted-foreground max-w-[260px] truncate">
                              {t.notes || "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Inline Return Modal */}
      <Dialog open={!!returningPart} onOpenChange={(o) => !o && !isSubmittingReturn && setReturningPart(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Return Spare Part</DialogTitle>
            <DialogDescription>
              {returningPart?.name} (Held: {returningPart?.quantity}{" "}
              {extractSafeLabel(returningPart?.uom, "units")})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">Quantity</Label>
                <Input
                  type="number"
                  min={1}
                  max={returningPart?.quantity}
                  value={returnQty}
                  onChange={(e) => setReturnQty(Math.max(1, Number(e.target.value)))}
                  className="h-9 text-xs"
                  disabled={isSubmittingReturn}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Condition</Label>
                <Select
                  value={returnCondition}
                  onValueChange={(v) => setReturnCondition(v as SpareReturnCondition)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Good">Good (Restocks Store)</SelectItem>
                    <SelectItem value="Damaged">Damaged</SelectItem>
                    <SelectItem value="Defective">Defective</SelectItem>
                    <SelectItem value="Scrap">Scrap</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Notes (Optional)</Label>
              <Textarea
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                rows={2}
                placeholder="Return remarks..."
                className="text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReturningPart(null)}
              disabled={isSubmittingReturn}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => void handleReturnPart()}
              disabled={isSubmittingReturn}
              className="gap-1.5"
            >
              {isSubmittingReturn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Return
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
