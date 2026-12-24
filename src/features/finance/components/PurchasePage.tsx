import { useRouter, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import {
  ShoppingBag,
  Truck,
  TrendingUp,
  Plus,
  Search,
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
import { FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, TableSortHeader, getSortChipLabel, compareSortValues, type TableSortOrder, type ActiveFilterChipItem } from "@/components/shared";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { checkAccess } from "@/lib/permissions";
import { purchaseService } from "@/features/finance/services/purchase.service";
import type { PurchaseOrderDto } from "@/types/purchase.types";
import { formatDisplayDate } from "@/lib/date-utils";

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

const statusTone = (s?: string): StatusTone => {
  if (!s) return "muted";
  const lower = s.toLowerCase();
  if (lower === "completed" || lower === "received" || lower === "paid") return "success";
  if (lower === "draft") return "info";
  if (lower === "placed" || lower === "pending" || lower.includes("part")) return "warning";
  if (lower === "cancelled" || lower === "overdue" || lower === "unpaid") return "destructive";
  return deliveryToneMap[s] ?? "muted";
};

export function PurchasePage() {
  const router = useRouter();

  // State
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderDto[]>([]);
  const [overview, setOverview] = useState<{
    pendingDelivery: number;
    totalSpent: number;
    totalCount: number;
    unpaidAmount: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [poView, setPoView] = useState<"table" | "card">("table");

  // Pagination
  const [poPage, setPoPage] = useState(1);
  const [poPageSize, setPoPageSize] = useState(10);
  const [serverTotal, setServerTotal] = useState<number | null>(null);

  // Active filter count
  const activeFilterCount =
    (supplierFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (paymentFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setSupplierFilter("all");
    setStatusFilter("all");
    setPaymentFilter("all");
    setSortOrder(null);
    setPoPage(1);
  };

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

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (supplierFilter !== "all") {
      const supplierLabel =
        suppliers.find((s) => s.id === supplierFilter)?.name ?? supplierFilter;
      chips.push({
        id: "supplierFilter",
        label: "Supplier",
        value: supplierLabel,
        onRemove: () => {
          setSupplierFilter("all");
          setPoPage(1);
        },
      });
    }
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Order Status",
        value: statusFilter,
        onRemove: () => {
          setStatusFilter("all");
          setPoPage(1);
        },
      });
    }
    if (paymentFilter !== "all") {
      chips.push({
        id: "paymentFilter",
        label: "Payment",
        value: paymentFilter,
        onRemove: () => {
          setPaymentFilter("all");
          setPoPage(1);
        },
      });
    }
    if (sortOrder) {
      chips.push({
        id: "sortOrder",
        label: "Date",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortOrder(null);
          setPoPage(1);
        },
      });
    }
    return chips;
  }, [supplierFilter, statusFilter, paymentFilter, sortOrder, suppliers]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  /**
   * Load data from GET /api/purchase-orders
   */
  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const [poRes, overviewRes] = await Promise.allSettled([
        purchaseService.list({
          page: poPage,
          limit: poPageSize,
          search: debouncedSearch || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          supplierId: supplierFilter !== "all" ? supplierFilter : undefined,
          sortBy: sortOrder ? "poDate" : undefined,
          sortOrder: sortOrder ?? undefined,
        }),
        purchaseService.getOverview(),
      ]);

      if (poRes.status === "fulfilled" && poRes.value && Array.isArray(poRes.value.data)) {
        setPurchaseOrders(poRes.value.data);
        if (poRes.value.totalElements !== undefined) {
          setServerTotal(poRes.value.totalElements);
        }
      }
      if (overviewRes.status === "fulfilled") {
        setOverview(overviewRes.value);
      }
    } catch (err) {
      console.warn("[PurchasePage] Failed to fetch purchase orders:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [poPage, poPageSize, debouncedSearch, statusFilter, supplierFilter, sortOrder]);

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

    if (overview) return overview;
    return { totalCount, pendingDelivery, totalSpent, unpaidAmount };
  }, [overview, purchaseOrders]);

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
  const hasClientOnlyFilter = paymentFilter !== "all";
  const poTotalItems =
    !hasClientOnlyFilter && serverTotal !== null && serverTotal > filteredPOs.length
      ? serverTotal
      : filteredPOs.length;
  const poTotalPages = Math.ceil(poTotalItems / poPageSize) || 1;
  const poActivePage = Math.min(poPage, poTotalPages);
  const poStartIndex = (poActivePage - 1) * poPageSize;
  const poEndIndex = Math.min(poStartIndex + poPageSize, poTotalItems);
  const poPaginated = filteredPOs.length > poPageSize ? filteredPOs.slice(poStartIndex, poEndIndex) : filteredPOs;
  const sortedPoPaginated = useMemo(() => {
    if (!sortOrder) return poPaginated;
    return [...poPaginated].sort((a, b) =>
      compareSortValues(a.orderDate, b.orderDate, sortOrder, "date"),
    );
  }, [poPaginated, sortOrder]);

  return (
    <AppShell
      title="Purchase & Procurement"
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
              if (checkAccess("purchase:manage", "raise purchase orders")) {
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Orders"
          value={String(kpis.pendingDelivery)}
          hint="Purchase orders in transit"
          icon={Truck}
          tone="warning"
        />
        <StatCard
          label="Procurement Volume"
          value={`₹${(kpis.totalSpent / 100000).toFixed(1)}L`}
          hint="Total value of received stock"
          icon={ShoppingBag}
          tone="success"
        />
        <StatCard
          label="Total Orders Raised"
          value={String(kpis.totalCount)}
          hint="Cumulative procurement entries"
          icon={TrendingUp}
          tone="primary"
        />
        <StatCard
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
        <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs shrink-0">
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
            onReset={handleResetFilters}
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

        <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

        {/* Table Card */}
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          {poView === "table" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">SL.No.</th>
                    <th className="px-4 py-3 font-semibold">PO #</th>
                    <th className="px-4 py-3 font-semibold">Supplier</th>
                    <th className="px-4 py-3 font-semibold">
                      <TableSortHeader
                        label="Date"
                        sortKey="orderDate"
                        activeSortBy={sortOrder ? "orderDate" : null}
                        activeSortOrder={sortOrder}
                        onSort={(_k, order) => {
                          setSortOrder(order);
                          setPoPage(1);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 text-right font-semibold">Paid</th>
                    <th className="px-4 py-3 text-right font-semibold">Balance</th>
                    <th className="px-4 py-3 font-semibold">Due Date</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={10} className="p-12 text-center text-muted-foreground">
                        <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                        <span className="text-xs">Loading live purchase orders from server...</span>
                      </td>
                    </tr>
                  ) : poPaginated.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-12 text-center text-muted-foreground text-xs italic">
                        No purchase orders found matching current query or filters.
                      </td>
                    </tr>
                  ) : (
                    sortedPoPaginated.map((o, idx) => {
                      const serialNo = String((poActivePage - 1) * poPageSize + idx + 1).padStart(2, "0");
                      const dateDisplay = o.orderDate ? formatDisplayDate(o.orderDate) : "—";
                      const paidAmount = o.totalPaid ?? o.amountPaid ?? 0;
                      const balance = o.balanceDue ?? o.duePayment ?? Math.max(0, (o.grandTotal || 0) - paidAmount);
                      return (
                        <tr
                          key={o.id}
                          className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                          <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">
                            <Link
                              to="/purchase/$id"
                              params={{ id: o.orderNo || o.code || o.id }}
                              onClick={() => purchaseService.saveToLocalCache(o)}
                              className="hover:underline cursor-pointer"
                            >
                              {o.orderNo || o.code || o.id}
                            </Link>
                          </td>
                          <td className="px-4 py-4">
                            <div className="font-semibold text-foreground">{o.supplierName}</div>
                            {o.supplierPhone && (
                              <div className="text-xs text-primary/90 font-medium font-mono mt-0.5">
                                {o.supplierPhone}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                            {dateDisplay}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="font-semibold text-foreground">
                              ₹{(o.grandTotal || 0).toLocaleString("en-IN")}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              ₹{paidAmount.toLocaleString("en-IN")}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div
                              className={cn(
                                "text-xs font-medium",
                                balance > 0 ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-muted-foreground"
                              )}
                            >
                              ₹{balance.toLocaleString("en-IN")}
                            </div>
                          </td>
                          <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                            {balance > 0 ? `Due: ₹${balance.toLocaleString("en-IN")}` : "Settled"}
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge tone={statusTone(o.deliveryStatus || o.paymentStatus)}>
                              {o.deliveryStatus || "Completed"}
                            </StatusBadge>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                asChild
                                className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
                              >
                                <Link
                                  to="/purchase/$id"
                                  params={{ id: o.orderNo || o.code || o.id }}
                                  onClick={() => purchaseService.saveToLocalCache(o)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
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
                      purchaseService.saveToLocalCache(o);
                      router.navigate({ to: "/purchase/$id", params: { id: o.orderNo || o.code || o.id } });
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
    </AppShell>
  );
}
