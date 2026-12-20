import { Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, StatCard } from "@/components/data-primitives";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { quotationService } from "../services/quotation.service";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import type {
  QuotationListDto,
  QuotationQueryParams,
  QuotationStats,
} from "@/types/quotation.types";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterOptionItem } from "@/types/masters.types";
import { formatDisplayDate, toSafeDate } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  CheckCircle,
  IndianRupee,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutGrid,
  List,
  Download,
  Loader2,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  ActiveFilterChips,
  formatFilterDateLabel,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { cn } from "@/lib/utils";
import { usePersistedViewState } from "@/lib/navigation-history";

function getStatusTone(statusName?: string): "success" | "destructive" | "warning" | "muted" | "info" {
  if (!statusName) return "info";
  const s = statusName.toLowerCase();
  if (s.includes("accept") || s.includes("approv") || s.includes("convert")) return "success";
  if (s.includes("reject") || s.includes("cancel") || s.includes("lost")) return "destructive";
  if (s.includes("quotation") || s.includes("shared") || s.includes("sent")) return "warning";
  if (s.includes("draft")) return "muted";
  return "info";
}

export function QuotationsPage() {
  const router = useRouter();

  // Quotation table rows loaded from live GET /api/quotations API
  const [quotationsList, setQuotationsList] = useState<QuotationListDto[]>([]);
  const [sortBy, setSortBy] = useState<"quoteNumber" | "quoteDate" | "validUntil" | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [overview, setOverview] = useState<{
    totalCount: number;
    totalQuotedValue: number;
    acceptedValue: number;
    newThisMonth: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = usePersistedViewState("quotations:page", 1);
  const [pageSize, setPageSize] = useState(10);

  // Filters and search state
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [statusFilter, setStatusFilter] = usePersistedViewState("quotations:status", "all");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Status and Product master options loaded lazily on demand when filter panel is toggled
  const [statusOptions, setStatusOptions] = useState<MasterOptionItem[]>([]);
  const [productOptions, setProductOptions] = useState<MasterOptionItem[]>([]);
  const [productFilter, setProductFilter] = useState("all");
  const [loadingFilterOptions, setLoadingFilterOptions] = useState(false);
  const filterOptionsLoadedRef = useRef(false);

  const loadFilterOptions = useCallback(async (force = false) => {
    if (filterOptionsLoadedRef.current && !force) return;
    try {
      setLoadingFilterOptions(true);
      const [statusesRes, productsRes] = await Promise.allSettled([
        mastersService.getOptions("quotation-statuses"),
        mastersService.getOptions("products"),
      ]);

      const extractOptionRecords = (
        res: MasterOptionItem[] | { data?: MasterOptionItem[] } | null | undefined
      ): MasterOptionItem[] => {
        if (!res) return [];
        if (Array.isArray(res)) return res;
        if ("data" in res && Array.isArray(res.data)) {
          return res.data;
        }
        return [];
      };

      if (statusesRes.status === "fulfilled") {
        setStatusOptions(extractOptionRecords(statusesRes.value));
      }
      if (productsRes.status === "fulfilled") {
        setProductOptions(extractOptionRecords(productsRes.value));
      }
      filterOptionsLoadedRef.current = true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[QuotationsPage] Failed to load quotation filter options:", msg);
    } finally {
      setLoadingFilterOptions(false);
    }
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (productFilter !== "all" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setProductFilter("all");
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
    setSortBy(null);
    setSortOrder(null);
    setCurrentPage(1);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (datePreset !== "all") {
      chips.push({
        id: "datePreset",
        label: "Quote Date",
        value: formatFilterDateLabel(datePreset, startDate, endDate),
        onRemove: () => {
          setDatePreset("all");
          setStartDate("");
          setEndDate("");
          setCurrentPage(1);
        },
      });
    }
    if (statusFilter !== "all") {
      const st = statusOptions.find((s) => (s.id || s._id) === statusFilter);
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: st ? String(st.name || st.code || statusFilter) : statusFilter,
        onRemove: () => {
          setStatusFilter("all");
          setCurrentPage(1);
        },
      });
    }
    if (productFilter !== "all") {
      const prod = productOptions.find(
        (p) => String(p.id || p._id || p.productId) === productFilter
      );
      chips.push({
        id: "productFilter",
        label: "Product",
        value: prod
          ? String(prod.name || prod.productName || prod.label || prod.code || productFilter)
          : productFilter,
        onRemove: () => {
          setProductFilter("all");
          setCurrentPage(1);
        },
      });
    }
    if (sortBy && sortOrder) {
      chips.push({
        id: "sortOrder",
        label:
          sortBy === "quoteNumber"
            ? "Quote #"
            : sortBy === "quoteDate"
            ? "Quote Date"
            : "Validity",
        value:
          sortBy === "quoteNumber"
            ? sortOrder === "asc"
              ? "Low → High"
              : "High → Low"
            : getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [
    datePreset,
    startDate,
    endDate,
    statusFilter,
    productFilter,
    sortBy,
    sortOrder,
    statusOptions,
    productOptions,
    setDatePreset,
    setStartDate,
    setEndDate,
    setStatusFilter,
    setProductFilter,
    setCurrentPage,
  ]);

  const sortedQuotations = useMemo(() => {
    if (!sortBy || !sortOrder) return quotationsList;
    return [...quotationsList].sort((a, b) => {
      if (sortBy === "quoteNumber") {
        const cmp = (a.code || "").localeCompare(b.code || "", undefined, { numeric: true });
        return sortOrder === "asc" ? cmp : -cmp;
      }
      return compareSortValues(a[sortBy], b[sortBy], sortOrder, "date");
    });
  }, [quotationsList, sortBy, sortOrder]);

  // Fetch live quotations from GET /api/quotations
  const apiSortBy: QuotationQueryParams["sortBy"] =
    sortBy === "quoteDate" ? "quoteDate" : sortBy === "quoteNumber" ? "code" : "createdAt";
  const apiSortOrder: QuotationQueryParams["sortOrder"] =
    (sortBy === "quoteDate" || sortBy === "quoteNumber") && sortOrder ? sortOrder : "desc";

  const fetchQuotations = useCallback(async () => {
    try {
      setLoading(true);

      let quoteDateFrom: number | undefined;
      let quoteDateTo: number | undefined;

      if (datePreset === "today") {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        quoteDateFrom = Math.floor(d.getTime() / 1000);
        const d2 = new Date();
        d2.setHours(23, 59, 59, 999);
        quoteDateTo = Math.floor(d2.getTime() / 1000);
      } else if (datePreset === "yesterday") {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        d.setHours(0, 0, 0, 0);
        quoteDateFrom = Math.floor(d.getTime() / 1000);
        const d2 = new Date();
        d2.setDate(d2.getDate() - 1);
        d2.setHours(23, 59, 59, 999);
        quoteDateTo = Math.floor(d2.getTime() / 1000);
      } else if (datePreset === "last_7") {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        d.setHours(0, 0, 0, 0);
        quoteDateFrom = Math.floor(d.getTime() / 1000);
        const d2 = new Date();
        d2.setHours(23, 59, 59, 999);
        quoteDateTo = Math.floor(d2.getTime() / 1000);
      } else if (datePreset === "custom") {
        if (startDate) {
          const s = toSafeDate(startDate);
          if (s) {
            s.setHours(0, 0, 0, 0);
            quoteDateFrom = Math.floor(s.getTime() / 1000);
          }
        }
        if (endDate) {
          const e = toSafeDate(endDate);
          if (e) {
            e.setHours(23, 59, 59, 999);
            quoteDateTo = Math.floor(e.getTime() / 1000);
          }
        }
      }

      const params: QuotationQueryParams = {
        page: currentPage,
        limit: pageSize,
        search: debouncedQ.trim() || undefined,
        statusId: statusFilter !== "all" ? statusFilter : undefined,
        productId: productFilter !== "all" ? productFilter : undefined,
        quoteDateFrom,
        quoteDateTo,
        sortBy: apiSortBy,
        sortOrder: apiSortOrder,
      };

      const [listResult, overviewResult] = await Promise.allSettled([
        quotationService.listQuotations(params),
        quotationService.getOverview(),
      ]);

      if (listResult.status === "fulfilled") {
        const res = listResult.value;
        const items = Array.isArray(res.data) ? res.data : [];
        setQuotationsList(items);
        setTotalElements(res.totalElements ?? items.length);
        setTotalPages(res.totalPages && res.totalPages > 0 ? res.totalPages : 1);
        if (typeof window !== "undefined") {
          try {
            const key = getOrgScopedStorageKey("quotations_list");
            if (key) localStorage.setItem(key, JSON.stringify(items));
          } catch {
            // ignore storage errors
          }
        }
      } else {
        console.warn("[QuotationsPage] listQuotations error:", listResult.reason);
      }

      if (overviewResult.status === "fulfilled") {
        setOverview(overviewResult.value);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to load quotations: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, debouncedQ, statusFilter, productFilter, datePreset, startDate, endDate, apiSortBy, apiSortOrder]);

  useEffect(() => {
    fetchQuotations();
  }, [fetchQuotations]);

  // Aggregate overview values
  const totalCount = overview?.totalCount ?? totalElements;
  const totalQuotedValue =
    overview?.totalQuotedValue ?? quotationsList.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
  const acceptedValue = overview?.acceptedValue ?? 0;
  const newThisMonth = overview?.newThisMonth ?? totalElements;

  const handleExportCSV = () => {
    if (quotationsList.length === 0) {
      toast.warning("No quotations to export");
      return;
    }
    const headers = [
      "SL.No",
      "Quote Number",
      "Customer Name",
      "Customer Phone",
      "Quote Date",
      "Validity Date",
      "Items Count",
      "Grand Total (INR)",
      "Status",
    ];
    const csvRows = [
      headers.join(","),
      ...quotationsList.map((r, idx) => [
        `"${idx + 1}"`,
        `"${r.code || r.id}"`,
        `"${(r.customerName || "").replace(/"/g, '""')}"`,
        `"${r.customerPhone || ""}"`,
        `"${r.quoteDate ? formatDisplayDate(r.quoteDate) : ""}"`,
        `"${r.validUntil ? formatDisplayDate(r.validUntil) : ""}"`,
        `"${r.itemsCount ?? 0}"`,
        `"${r.grandTotal ?? 0}"`,
        `"${r.status?.name || ""}"`,
      ].join(",")),
    ];

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `quotations_export_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Quotations exported successfully as CSV!");
  };

  return (
    <AppShell
      title="Quotations"
      subtitle="Create, send and track customer sales quotations"
      actions={
        <Button size="sm" asChild>
          <Link to="/quotations/new">
            <Plus className="h-4 w-4" />
            New Quotation
          </Link>
        </Button>
      }
    >
      {/* Stat Cards Row */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Quotes"
          value={String(totalCount)}
          hint="Organization total"
          icon={FileText}
          tone="primary"
        />
        <StatCard
          label="Total Quoted"
          value={`₹${totalQuotedValue >= 100000 ? (totalQuotedValue / 100000).toFixed(2) + " L" : totalQuotedValue.toLocaleString("en-IN")}`}
          hint="Total proposal value"
          icon={IndianRupee}
          tone="warning"
        />
        <StatCard
          label="Accepted Value"
          value={`₹${acceptedValue >= 100000 ? (acceptedValue / 100000).toFixed(2) + " L" : acceptedValue.toLocaleString("en-IN")}`}
          hint="Converted value"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          label="New (30 Days)"
          value={String(newThisMonth)}
          hint="Recent proposals"
          icon={TrendingUp}
          tone="info"
        />
      </div>

      {/* Search + Preset Date & Status Filters + View mode toggler */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, quote #..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchQuotations()}
              disabled={loading}
              className="h-10 bg-background flex items-center gap-1.5 cursor-pointer text-xs shrink-0 font-bold"
              title="Refresh quotations list"
            >
              <RefreshCw className={cn("h-4 w-4 text-muted-foreground", loading && "animate-spin")} />
              <span>Refresh</span>
            </Button>

            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => {
                const next = !showFilters;
                setShowFilters(next);
                if (next) {
                  void loadFilterOptions();
                }
              }}
              activeCount={activeFilterCount}
            />

            {/* Export Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="h-10 bg-background flex items-center gap-1.5 cursor-pointer text-xs shrink-0 font-bold"
              title="Export quotations to CSV"
            >
              <Download className="h-4 w-4 text-muted-foreground" />
              <span>Export</span>
            </Button>

            {/* Grid & Table View Switcher */}
            <div className="flex items-center gap-0.5 rounded-lg border bg-muted/45 p-0.5 shrink-0">
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 cursor-pointer p-0"
                onClick={() => setViewMode("table")}
                title="Table View"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 cursor-pointer p-0"
                onClick={() => setViewMode("grid")}
                title="Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={3}
          onReset={handleResetFilters}
          customDateRange={
            datePreset === "custom" && (
              <>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Start Date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold self-end pb-2">to</span>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">End Date</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Quote Date">
            <Select
              value={datePreset}
              onValueChange={(val) => {
                setDatePreset(val);
                setCurrentPage(1);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Quote Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last_7">Last 7 Days (Week)</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Quotation Status">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {loadingFilterOptions && statusOptions.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Loading statuses...
                  </div>
                ) : statusOptions.length === 0 ? (
                  <div className="p-2 text-center text-xs text-muted-foreground">
                    No statuses found
                  </div>
                ) : (
                  statusOptions
                    .filter((st): st is MasterOptionItem & { id: string } => Boolean(st.id || st._id))
                    .map((st) => {
                      const optId = (st.id || st._id) as string;
                      return (
                        <SelectItem key={optId} value={optId}>
                          {st.name || st.code || optId}
                        </SelectItem>
                      );
                    })
                )}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Product">
            <Select
              value={productFilter}
              onValueChange={(val) => {
                setProductFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Products" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {loadingFilterOptions && productOptions.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Loading products...
                  </div>
                ) : productOptions.length === 0 ? (
                  <div className="p-2 text-center text-xs text-muted-foreground">
                    No products found
                  </div>
                ) : (
                  productOptions
                    .filter((prod) => Boolean(prod.id || prod._id || prod.productId))
                    .map((prod) => {
                      const prodId = String(prod.id || prod._id || prod.productId);
                      const label = String(prod.name || prod.productName || prod.label || prod.code || prodId);
                      return (
                        <SelectItem key={prodId} value={prodId}>
                          {label}
                        </SelectItem>
                      );
                    })
                )}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* List Container (Table or Grid) */}
      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">SL.No</th>
                  <th className="px-4 py-3">
                    <TableSortHeader
                      label="Quote #"
                      sortKey="quoteNumber"
                      activeSortBy={sortBy}
                      activeSortOrder={sortOrder}
                      ascLabel="Low to High (Top to Bottom)"
                      descLabel="High to Low (Bottom to Top)"
                      onSort={(key, order) => {
                        setSortBy(key as "quoteNumber" | "quoteDate" | "validUntil");
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  </th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">
                    <TableSortHeader
                      label="Quote Date"
                      sortKey="quoteDate"
                      activeSortBy={sortBy}
                      activeSortOrder={sortOrder}
                      onSort={(key, order) => {
                        setSortBy(key as "quoteDate" | "validUntil");
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  </th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-right">Grand Total</th>
                  <th className="px-4 py-3">
                    <TableSortHeader
                      label="Validity"
                      sortKey="validUntil"
                      activeSortBy={sortBy}
                      activeSortOrder={sortOrder}
                      onSort={(key, order) => {
                        setSortBy(key as "quoteDate" | "validUntil");
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs">Loading quotations from API...</span>
                      </div>
                    </td>
                  </tr>
                ) : quotationsList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-muted-foreground">
                      <p className="text-sm font-semibold">No quotations found</p>
                      <p className="text-xs mt-1">Try adjusting your filters or create a new quotation.</p>
                    </td>
                  </tr>
                ) : (
                  sortedQuotations.map((r, idx) => {
                    const quoteNumber = r.code || r.id;
                    const quoteDateStr = r.quoteDate ? formatDisplayDate(r.quoteDate) : "—";
                    const validityStr = r.validUntil ? formatDisplayDate(r.validUntil) : "—";
                    const statusName = r.status?.name || "Draft";
                    const statusTone = getStatusTone(statusName);

                    return (
                      <tr key={r.id} className="border-b last:border-0 align-middle hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3.5 text-muted-foreground tabular-nums">
                          {String((currentPage - 1) * pageSize + idx + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-primary">
                          <Link to="/quotations/$id" params={{ id: quoteNumber }} className="hover:underline flex items-center gap-1.5">
                            <span>{quoteNumber}</span>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-foreground">{r.customerName}</div>
                          {r.customerPhone && (
                            <div className="text-[11px] text-muted-foreground font-mono mt-0.5">{r.customerPhone}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground text-xs">{quoteDateStr}</td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-xs font-medium">{r.itemsCount ?? 0}</td>
                        <td className="px-4 py-3.5 text-right font-bold text-foreground tabular-nums">
                          ₹{(r.grandTotal || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground text-xs">{validityStr}</td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone={statusTone}>{statusName}</StatusBadge>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Button variant="outline" size="sm" asChild className="h-8 text-xs font-semibold">
                            <Link to="/quotations/$id" params={{ id: quoteNumber }} className="flex items-center gap-1.5">
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>View</span>
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 bg-muted/5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {loading ? (
                <div className="col-span-full py-16 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-xs">Loading quotations from API...</span>
                  </div>
                </div>
              ) : quotationsList.length === 0 ? (
                <div className="col-span-full py-16 text-center text-muted-foreground">
                  <p className="text-sm font-semibold">No quotations found</p>
                  <p className="text-xs mt-1">Try adjusting your filters or create a new quotation.</p>
                </div>
              ) : (
                quotationsList.map((r) => {
                  const quoteNumber = r.code || r.id;
                  const quoteDateStr = r.quoteDate ? formatDisplayDate(r.quoteDate) : "—";
                  const validityStr = r.validUntil ? formatDisplayDate(r.validUntil) : "—";
                  const statusName = r.status?.name || "Draft";
                  const statusTone = getStatusTone(statusName);

                  return (
                    <Card key={r.id} className="border border-border/70 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between h-full bg-card">
                      <div className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2 border-b pb-2 border-border/50">
                          <div>
                            <span className="text-[10px] font-mono text-muted-foreground">Quote #{quoteNumber}</span>
                            <h4 className="font-bold text-sm text-foreground mt-0.5">{r.customerName}</h4>
                            {r.customerPhone && (
                              <span className="text-[11px] text-muted-foreground font-mono block">{r.customerPhone}</span>
                            )}
                          </div>
                          <StatusBadge tone={statusTone}>{statusName}</StatusBadge>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Quote Date</span>
                            <span className="font-medium text-foreground">{quoteDateStr}</span>
                          </div>
                          <div>
                            <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Validity Period</span>
                            <span className="font-medium text-foreground">{validityStr}</span>
                          </div>
                          <div>
                            <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Items Included</span>
                            <span className="font-medium text-foreground">{r.itemsCount ?? 0} items</span>
                          </div>
                          <div>
                            <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Grand Total</span>
                            <span className="font-bold text-primary">₹{(r.grandTotal || 0).toLocaleString("en-IN")}</span>
                          </div>
                        </div>
                      </div>

                      <div className="px-4 py-3 bg-muted/20 border-t flex justify-end">
                        <Button variant="outline" size="sm" className="w-full sm:w-auto hover:bg-primary/10 hover:text-primary cursor-pointer text-xs" asChild>
                          <Link to="/quotations/$id" params={{ id: quoteNumber }} className="flex items-center justify-center gap-1.5">
                            <Eye className="h-3.5 w-3.5" />
                            <span>View Details</span>
                          </Link>
                        </Button>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => {
                setPageSize(Number(val));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                <SelectValue placeholder={String(pageSize)} />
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
            Showing {totalElements === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
            {Math.min(currentPage * pageSize, totalElements)} of {totalElements} entries
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || loading}
              className="h-8 px-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>

            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let p = i + 1;
              if (totalPages > 5) {
                if (currentPage > 3) {
                  p = currentPage - 2 + i;
                  if (p > totalPages) p = totalPages - (4 - i);
                }
              }
              return (
                <Button
                  key={p}
                  variant={p === currentPage ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(p)}
                  disabled={loading}
                  className={cn(
                    "h-8 w-8 p-0",
                    p === currentPage && "bg-primary text-primary-foreground",
                  )}
                >
                  {p}
                </Button>
              );
            })}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || loading}
              className="h-8 px-2"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
