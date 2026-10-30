import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import {
  ShoppingBag,
  Truck,
  TrendingUp,
  CheckCircle2,
  Plus,
  Search,
  Calendar,
  Eye,
  Coins,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  LayoutGrid,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { checkAccess } from "@/lib/permissions";
import { purchaseService } from "@/features/finance/services/purchase.service";
import type { PurchaseOrderDto } from "@/types/purchase.types";

interface StatBlockProps {
  label: string;
  value: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "primary" | "success" | "info" | "warning" | "destructive";
}

function StatBlock({ label, value, hint, icon: Icon, tone }: StatBlockProps) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning-foreground",
    destructive: "bg-destructive/10 text-destructive",
  };
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Delivery and payment status tone maps
const deliveryToneMap: Record<string, StatusTone> = {
  Draft: "info",
  draft: "info",
  Placed: "warning",
  placed: "warning",
  Pending: "warning",
  pending: "warning",
  Completed: "success",
  completed: "success",
  Received: "success",
  received: "success",
  Cancelled: "destructive",
  cancelled: "destructive",
};

const paymentToneMap: Record<string, StatusTone> = {
  Draft: "info",
  draft: "info",
  Unpaid: "destructive",
  unpaid: "destructive",
  "Partially Paid": "warning",
  "partially paid": "warning",
  Paid: "success",
  paid: "success",
};

export function PurchasePage() {
  const router = useRouter();

  // State
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [poView, setPoView] = useState<"table" | "card">("table");

  // Pagination
  const [poPage, setPoPage] = useState(1);
  const [poPageSize, setPoPageSize] = useState(10);
  const [serverTotal, setServerTotal] = useState<number | null>(null);

  // View PO Sheet
  const [selectedPO, setSelectedPO] = useState<PurchaseOrderDto | null>(null);
  const [isViewingPO, setIsViewingPO] = useState(false);

  // Active filter count
  const activeFilterCount =
    (supplierFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (paymentFilter !== "all" ? 1 : 0);

  // Unique suppliers derived from current purchase orders (no extra options API call on listing)
  const suppliers = useMemo(() => {
    const map = new Map<string, string>();
    purchaseOrders.forEach((o) => {
      if (o.supplierName) {
        const id = o.supplierId || o.supplierName;
        map.set(id, o.supplierName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [purchaseOrders]);

  /**
   * Load data from GET /api/purchase-orders
   */
  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const poRes = await purchaseService.list({
        page: poPage,
        limit: poPageSize,
        search: searchQuery.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        supplierId: supplierFilter !== "all" ? supplierFilter : undefined,
      });

      if (poRes && Array.isArray(poRes.data)) {
        setPurchaseOrders(poRes.data);
        if (poRes.totalElements !== undefined) {
          setServerTotal(poRes.totalElements);
        }
      }
    } catch (err) {
      console.warn("[PurchasePage] Failed to fetch purchase orders:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [poPage, poPageSize, searchQuery, statusFilter, supplierFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Dynamic KPIs calculated from purchase orders
  const kpis = useMemo(() => {
    const totalCount = purchaseOrders.length;
    const pendingDelivery = purchaseOrders.filter(
      (o) => o.deliveryStatus?.toLowerCase() === "placed" || o.deliveryStatus?.toLowerCase() === "pending"
    ).length;
    const totalSpent = purchaseOrders
      .filter((o) => o.deliveryStatus?.toLowerCase() === "received")
      .reduce((sum, o) => sum + (o.grandTotal || 0), 0);
    const unpaidAmount = purchaseOrders
      .filter(
        (o) =>
          o.paymentStatus?.toLowerCase() !== "paid" &&
          o.paymentStatus?.toLowerCase() !== "draft" &&
          o.deliveryStatus?.toLowerCase() !== "draft" &&
          o.deliveryStatus?.toLowerCase() !== "cancelled"
      )
      .reduce((sum, o) => {
        if (o.duePayment !== undefined && o.duePayment > 0) return sum + o.duePayment;
        if (o.paymentStatus?.toLowerCase() === "unpaid") return sum + (o.grandTotal || 0);
        if (o.paymentStatus?.toLowerCase() === "partially paid") {
          return sum + Math.max(0, (o.grandTotal || 0) - (o.totalPaid || 0));
        }
        return sum;
      }, 0);

    return { totalCount, pendingDelivery, totalSpent, unpaidAmount };
  }, [purchaseOrders]);

  // Client-side filtering
  const filteredPOs = useMemo(() => {
    return purchaseOrders.filter((o) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        (o.orderNo && o.orderNo.toLowerCase().includes(q)) ||
        o.supplierName.toLowerCase().includes(q);

      const matchSupplier = supplierFilter === "all" || o.supplierId === supplierFilter;
      const matchStatus =
        statusFilter === "all" ||
        o.deliveryStatus?.toLowerCase() === statusFilter.toLowerCase();
      const matchPayment =
        paymentFilter === "all" ||
        o.paymentStatus?.toLowerCase() === paymentFilter.toLowerCase();

      return matchQuery && matchSupplier && matchStatus && matchPayment;
    });
  }, [purchaseOrders, searchQuery, supplierFilter, statusFilter, paymentFilter]);

  // Pagination calculations
  const poTotalItems = serverTotal !== null && serverTotal > filteredPOs.length ? serverTotal : filteredPOs.length;
  const poTotalPages = Math.ceil(poTotalItems / poPageSize) || 1;
  const poActivePage = Math.min(poPage, poTotalPages);
  const poStartIndex = (poActivePage - 1) * poPageSize;
  const poEndIndex = Math.min(poStartIndex + poPageSize, poTotalItems);
  const poPaginated = filteredPOs.length > poPageSize ? filteredPOs.slice(poStartIndex, poEndIndex) : filteredPOs;

  // Status handlers
  const handleReceivePO = async (po: PurchaseOrderDto) => {
    if (!checkAccess("edit_stock", "receive inventory goods")) return;
    try {
      await purchaseService.updateStatus(po.id, "Received", "Paid");
      toast.success(`Consignment for ${po.orderNo || po.id} marked as Received! Stock updated.`);
      loadData(true);
      if (selectedPO?.id === po.id) {
        setSelectedPO({ ...selectedPO, deliveryStatus: "Received", paymentStatus: "Paid" });
      }
    } catch {
      toast.error("Failed to update purchase order status.");
    }
  };

  const handleCancelPO = async (po: PurchaseOrderDto) => {
    if (!checkAccess("edit_stock", "cancel orders")) return;
    try {
      await purchaseService.updateStatus(po.id, "Cancelled");
      toast.info(`Purchase Order ${po.orderNo || po.id} has been cancelled.`);
      loadData(true);
      if (selectedPO?.id === po.id) {
        setSelectedPO({ ...selectedPO, deliveryStatus: "Cancelled" });
      }
    } catch {
      toast.error("Failed to cancel purchase order.");
    }
  };

  return (
    <AppShell
      title="Purchase & Procurement"
      subtitle="Manage item procurements, live PO invoice status, and stock loading allocations."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="h-9 text-xs border-border/70 cursor-pointer bg-background"
          >
            <RefreshCw className={cn("h-3.5 w-3.5 mr-1.5", isRefreshing && "animate-spin")} />
            Refresh
          </Button>
          <Button
            size="sm"
            className="cursor-pointer"
            onClick={() => {
              if (checkAccess("edit_stock", "raise purchase orders")) {
                router.navigate({ to: "/purchase/new" });
              }
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Raise Purchase Order
          </Button>
        </div>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock
          label="Active Orders"
          value={String(kpis.pendingDelivery)}
          hint="Purchase orders in transit"
          icon={Truck}
          tone="warning"
        />
        <StatBlock
          label="Procurement Volume"
          value={`₹${(kpis.totalSpent / 100000).toFixed(1)}L`}
          hint="Total value of received stock"
          icon={ShoppingBag}
          tone="success"
        />
        <StatBlock
          label="Total Orders Raised"
          value={String(kpis.totalCount)}
          hint="Cumulative procurement entries"
          icon={TrendingUp}
          tone="primary"
        />
        <StatBlock
          label="Accounts Payable"
          value={`₹${(kpis.unpaidAmount / 100000).toFixed(1)}L`}
          hint="Due supplier invoice balances"
          icon={Coins}
          tone="destructive"
        />
      </div>

      {/* Listing Section */}
      <div className="space-y-0">
        {/* Filter Section */}
        <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPoPage(1);
                }}
                placeholder="Search PO# or supplier..."
                className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-end">
              <FilterToggleButton
                isOpen={showFilters}
                onToggle={() => setShowFilters(!showFilters)}
                activeCount={activeFilterCount}
              />

              <Button
                variant="outline"
                onClick={() => window.print()}
                className="h-9 text-xs border-border/70 cursor-pointer flex items-center gap-1.5 px-3 bg-background"
              >
                <Download className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Export</span>
              </Button>

              <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPoView("table")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                    poView === "table"
                      ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPoView("card")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                    poView === "card"
                      ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Cards</span>
                </button>
              </div>
            </div>
          </div>

          <FilterExpandablePanel
            isOpen={showFilters}
            activeCount={activeFilterCount}
            onReset={() => {
              setSupplierFilter("all");
              setStatusFilter("all");
              setPaymentFilter("all");
              setPoPage(1);
            }}
            cols={3}
          >
            <FilterField label="Supplier / Vendor">
              <Select
                value={supplierFilter}
                onValueChange={(v) => {
                  setSupplierFilter(v);
                  setPoPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                  <SelectValue placeholder="All Suppliers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Suppliers</SelectItem>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Order Status">
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v);
                  setPoPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                  <SelectValue placeholder="Order Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Payment Status">
              <Select
                value={paymentFilter}
                onValueChange={(v) => {
                  setPaymentFilter(v);
                  setPoPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                  <SelectValue placeholder="Payment Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Payments</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Paid">Paid</SelectItem>
                  <SelectItem value="Partially Paid">Partially Paid</SelectItem>
                  <SelectItem value="Unpaid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>
          </FilterExpandablePanel>
        </div>

        {/* Table Card */}
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          {poView === "table" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 w-[15%]">PO Number</th>
                    <th className="px-4 py-3 w-[27%]">Supplier / Vendor</th>
                    <th className="px-4 py-3 w-[16%]">Order Date</th>
                    <th className="px-4 py-3 w-[16%]">Total Cost</th>
                    <th className="px-4 py-3 w-[16%]">Payment</th>
                    <th className="px-4 py-3 w-[10%] text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span className="text-xs font-medium">Loading purchase orders from server...</span>
                        </div>
                      </td>
                    </tr>
                  ) : poPaginated.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center text-muted-foreground italic text-xs">
                        No matching purchase orders found.
                      </td>
                    </tr>
                  ) : (
                    poPaginated.map((o) => (
                      <tr
                        key={o.id}
                        className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPO(o);
                              setIsViewingPO(true);
                            }}
                            className="hover:underline cursor-pointer"
                          >
                            {o.orderNo || o.id}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-foreground text-xs">{o.supplierName}</div>
                          {o.supplierPhone && (
                            <div className="text-xs text-primary/90 font-medium font-mono mt-0.5">
                              {o.supplierPhone}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                          {o.orderDate}
                        </td>
                        <td className="px-4 py-4 font-extrabold text-foreground text-xs tabular-nums">
                          ₹{(o.grandTotal || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge tone={paymentToneMap[o.paymentStatus] ?? "muted"}>
                              {o.paymentStatus}
                            </StatusBadge>
                            {o.paymentStatus === "Partially Paid" && (o.duePayment ?? o.balanceDue ?? 0) > 0 && (
                              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                                Due: ₹{(o.duePayment ?? o.balanceDue ?? 0).toLocaleString("en-IN")}
                              </span>
                            )}
                            {o.paymentStatus === "Unpaid" && (
                              <span className="text-[10px] font-medium text-destructive tabular-nums">
                                Due: ₹{(o.duePayment ?? o.balanceDue ?? o.grandTotal ?? 0).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedPO(o);
                              setIsViewingPO(true);
                            }}
                            className="h-8 text-xs font-semibold gap-1 cursor-pointer ml-auto hover:bg-primary hover:text-primary-foreground"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 bg-muted/10 border-b">
              {isLoading ? (
                <div className="col-span-full py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs font-medium">Loading purchase orders...</span>
                </div>
              ) : poPaginated.length === 0 ? (
                <div className="col-span-full py-12 text-center text-muted-foreground italic bg-card rounded-lg border text-xs">
                  No matching purchase orders found.
                </div>
              ) : (
                poPaginated.map((o) => (
                  <Card
                    key={o.id}
                    className="overflow-hidden border border-border/60 hover:border-primary/30 transition shadow-sm hover:shadow-md cursor-pointer bg-card flex flex-col justify-between"
                    onClick={() => {
                      setSelectedPO(o);
                      setIsViewingPO(true);
                    }}
                  >
                    <CardHeader className="bg-muted/40 p-4 border-b border-border/50">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-sm font-mono font-bold text-primary">
                            {o.orderNo || o.id}
                          </CardTitle>
                          <CardDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
                            {o.supplierName}
                          </CardDescription>
                        </div>
                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                          <StatusBadge tone={paymentToneMap[o.paymentStatus] ?? "muted"}>
                            {o.paymentStatus}
                          </StatusBadge>
                          {o.paymentStatus === "Partially Paid" && (o.duePayment ?? o.balanceDue ?? 0) > 0 && (
                            <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                              Due: ₹{(o.duePayment ?? o.balanceDue ?? 0).toLocaleString("en-IN")}
                            </span>
                          )}
                          {o.paymentStatus === "Unpaid" && (
                            <span className="text-[9px] font-medium text-destructive tabular-nums">
                              Due: ₹{(o.duePayment ?? o.balanceDue ?? o.grandTotal ?? 0).toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                          Order Date
                        </span>
                        <span className="font-semibold text-foreground/80">{o.orderDate}</span>
                      </div>
                      <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground font-semibold">Total Cost:</span>
                        <span className="text-base font-extrabold text-foreground">
                          ₹{(o.grandTotal || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
            <div className="flex items-center gap-2">
              <span>Show</span>
              <Select
                value={String(poPageSize)}
                onValueChange={(val) => {
                  setPoPageSize(Number(val));
                  setPoPage(1);
                }}
              >
                <SelectTrigger className="h-7 w-[70px] bg-background border-border text-xs">
                  <SelectValue placeholder={String(poPageSize)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>

            <span>
              Showing {poTotalItems === 0 ? 0 : poStartIndex + 1} to {poEndIndex} of {poTotalItems} entries
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPoPage((p) => Math.max(1, p - 1))}
                disabled={poActivePage === 1}
                className="h-8 px-2 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>

              {Array.from({ length: poTotalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === poActivePage ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setPoPage(p)}
                  className={cn(
                    "h-8 w-8 p-0 cursor-pointer",
                    p === poActivePage && "bg-primary text-primary-foreground font-bold"
                  )}
                >
                  {p}
                </Button>
              ))}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPoPage((p) => Math.min(poTotalPages, p + 1))}
                disabled={poActivePage === poTotalPages}
                className="h-8 px-2 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* View Purchase Order Sheet */}
      <Sheet open={isViewingPO} onOpenChange={setIsViewingPO}>
        <SheetContent className="sm:max-w-2xl overflow-y-auto">
          {selectedPO && (
            <div className="space-y-6">
              <SheetHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <SheetTitle className="text-lg font-bold flex items-center gap-2">
                      <ShoppingBag className="h-5 w-5 text-primary" />
                      {selectedPO.orderNo || selectedPO.id}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                      Issued to {selectedPO.supplierName} on {selectedPO.orderDate}
                    </SheetDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge tone={deliveryToneMap[selectedPO.deliveryStatus] ?? "muted"}>
                      {selectedPO.deliveryStatus}
                    </StatusBadge>
                    <StatusBadge tone={paymentToneMap[selectedPO.paymentStatus] ?? "muted"}>
                      {selectedPO.paymentStatus}
                    </StatusBadge>
                  </div>
                </div>
              </SheetHeader>

              {/* Status details card */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/40 rounded-lg border border-border/60 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">
                    Supplier Vendor
                  </span>
                  <span className="font-semibold text-foreground/80">{selectedPO.supplierName}</span>
                  {selectedPO.supplierPhone && (
                    <div className="text-[11px] text-primary font-mono mt-0.5">{selectedPO.supplierPhone}</div>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">
                    Order Date
                  </span>
                  <span className="font-semibold text-foreground/80 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    {selectedPO.orderDate}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">
                    Expected Delivery
                  </span>
                  <span className="font-semibold text-foreground/80 flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                    {selectedPO.expectedDeliveryDate || "Not specified"}
                  </span>
                </div>
              </div>

              {/* Purchase items list */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-foreground/80 uppercase tracking-wider pb-1.5 border-b border-border/40">
                  Procured Line Items
                </h3>
                <div className="overflow-hidden border border-border/60 rounded-lg bg-background">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border/50 text-[10px] font-bold text-muted-foreground uppercase">
                        <th className="p-3">Item Description</th>
                        <th className="p-3 text-center">SKU Code</th>
                        <th className="p-3 text-right">Cost Price (₹)</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-center">Tax %</th>
                        <th className="p-3 text-right">Line Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {selectedPO.items && selectedPO.items.length > 0 ? (
                        selectedPO.items.map((item, idx) => {
                          const cost = item.unitCost || item.cost || 0;
                          const tax = item.gstRate || item.tax || 0;
                          const total = item.lineTotal || item.total || (item.quantity * cost * (1 + tax / 100));
                          return (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="p-3 font-semibold text-foreground/80">
                                {item.productName || item.name}
                              </td>
                              <td className="p-3 text-center text-muted-foreground font-mono">
                                {item.sku || "—"}
                              </td>
                              <td className="p-3 text-right">₹{cost.toLocaleString("en-IN")}</td>
                              <td className="p-3 text-center font-semibold">{item.quantity || item.qty || 1}</td>
                              <td className="p-3 text-center text-muted-foreground">{tax}%</td>
                              <td className="p-3 text-right font-bold">₹{total.toLocaleString("en-IN")}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-muted-foreground italic">
                            No item breakdown recorded for this order.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial summary splits */}
              <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4 border-t border-border/50 text-xs">
                <div className="max-w-xs space-y-1.5">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                    Notes & Terms
                  </span>
                  <p className="text-muted-foreground leading-relaxed italic bg-muted/30 p-2.5 rounded border border-border/30">
                    {selectedPO.notes || "No custom conditions added to this Purchase Order record."}
                  </p>
                </div>
                <div className="w-[240px] space-y-2 text-right">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal:</span>
                    <span>₹{(selectedPO.subtotal || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tax (GST):</span>
                    <span>₹{(selectedPO.taxAmount || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Freight / Other Charges:</span>
                    <span>₹{(selectedPO.otherCharges || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="border-t border-border/60 pt-2 flex justify-between font-bold text-sm text-foreground">
                    <span>Grand Total:</span>
                    <span>₹{(selectedPO.grandTotal || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-xs pt-1">
                    <span className="text-muted-foreground">Amount Paid:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      ₹{(selectedPO.totalPaid ?? selectedPO.amountPaid ?? 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Balance Due:</span>
                    <span
                      className={cn(
                        "font-bold",
                        (selectedPO.duePayment ?? selectedPO.balanceDue ?? 0) > 0
                          ? "text-destructive"
                          : "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      ₹{(selectedPO.duePayment ?? selectedPO.balanceDue ?? 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions row in Sheet details */}
              {(selectedPO.deliveryStatus?.toLowerCase() === "placed" ||
                selectedPO.deliveryStatus?.toLowerCase() === "draft") && (
                <div className="pt-6 border-t border-border/50 flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    className="h-9 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                    onClick={() => {
                      handleCancelPO(selectedPO);
                      setIsViewingPO(false);
                    }}
                  >
                    Cancel Purchase Order
                  </Button>
                  <Button
                    className="h-9 text-xs font-semibold gap-1.5 cursor-pointer"
                    onClick={() => {
                      handleReceivePO(selectedPO);
                      setIsViewingPO(false);
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Receive Items & Load Stock
                  </Button>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
