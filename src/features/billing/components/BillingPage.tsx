import { useRouter, useRouterState, Link } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { salesService } from "@/features/sales/services/sales.service";
import { mastersService } from "@/features/masters/services/masters.service";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { HistoricalInvoiceBulkImportDialog } from "./HistoricalInvoiceBulkImportDialog";
import {
  HistoricalInvoicePreviewDialog,
  extractOriginalInvoiceNumber,
  type HistoricalInvoiceRecord,
} from "./HistoricalInvoicePreviewDialog";
import type { SalesOrderListDto } from "@/types/sales.types";
import { formatDateTimeParts, formatDisplayDate } from "@/lib/date-utils";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect } from "react";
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

import {
  Receipt,
  IndianRupee,
  AlertCircle,
  CheckCircle,
  Plus,
  Eye,
  Search,
  Upload,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const TONE_MAP: Record<string, StatusTone> = {
  Completed: "success",
  Paid: "success",
  Draft: "info",
  Partial: "warning",
  Overdue: "destructive",
  Cancelled: "destructive",
};
const tone = (s: string): StatusTone => TONE_MAP[s] ?? "muted";

export function BillingPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<SalesOrderListDto[]>([]);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [overview, setOverview] = useState<{
    totalOrders: number;
    totalInvoiced: number;
    totalCollected: number;
    totalOutstanding: number;
    completedOrders: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<"all" | "paid" | "due">("all");
  const [customerSegmentFilter, setCustomerSegmentFilter] = useState<"all" | "B2B" | "B2C">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [categoryOptions, setCategoryOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [dateFilter, setDateFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [searchQuery, setSearchQuery] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("search") ?? "" : "",
  );
  useEffect(() => {
    const s = new URLSearchParams(routerSearchStr).get("search");
    if (s !== null) {
      setSearchQuery(s);
      setCurrentPage(1);
    }
  }, [routerSearchStr]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [billingTab, setBillingTab] = useState<"orders" | "archive">("orders");
  const [archiveInvoices, setArchiveInvoices] = useState<HistoricalInvoiceRecord[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archiveSearch, setArchiveSearch] = useState("");
  const [archiveDebouncedSearch, setArchiveDebouncedSearch] = useState("");
  const [archivePage, setArchivePage] = useState(1);
  const [archivePageSize, setArchivePageSize] = useState(20);
  const [archiveTotal, setArchiveTotal] = useState(0);
  const [archiveTotalPages, setArchiveTotalPages] = useState(1);
  const [selectedArchiveInvoice, setSelectedArchiveInvoice] = useState<HistoricalInvoiceRecord | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = archiveSearch.trim();
      setArchiveDebouncedSearch(next);
      setArchivePage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [archiveSearch]);

  useEffect(() => {
    if (billingTab !== "archive") return;
    let active = true;
    setArchiveLoading(true);
    setArchiveError(null);
    const params = new URLSearchParams({
      category: "Historical Invoice",
      page: String(archivePage),
      limit: String(archivePageSize),
    });
    if (archiveDebouncedSearch) {
      params.set("search", archiveDebouncedSearch);
    }
    apiClient
      .get<
        | {
            data?: typeof archiveInvoices;
            total?: number;
            totalElements?: number;
            totalPages?: number;
          }
        | typeof archiveInvoices
      >(`/api/invoices?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const data = unwrapApiData<typeof archiveInvoices>(res);
        const rows = Array.isArray(data) ? data : [];
        const total =
          res && !Array.isArray(res)
            ? Number(res.totalElements ?? res.total ?? rows.length)
            : rows.length;
        const pages =
          res && !Array.isArray(res) && Number(res.totalPages) >= 1
            ? Number(res.totalPages)
            : Math.max(1, Math.ceil(total / archivePageSize));
        setArchiveInvoices(rows);
        setArchiveTotal(Number.isFinite(total) ? total : rows.length);
        setArchiveTotalPages(Number.isFinite(pages) ? pages : 1);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setArchiveInvoices([]);
        setArchiveTotal(0);
        setArchiveTotalPages(1);
        setArchiveError(
          err instanceof Error ? err.message : "Failed to load historical invoices.",
        );
      })
      .finally(() => {
        if (active) setArchiveLoading(false);
      });
    return () => {
      active = false;
    };
  }, [billingTab, archiveDebouncedSearch, archivePage, archivePageSize, reloadKey]);

  // Load Product Category master options for filtering
  useEffect(() => {
    let active = true;
    mastersService
      .getOptions("product-categories")
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        setCategoryOptions(
          rows
            .filter((r) => r.id && r.name)
            .map((r) => ({ id: String(r.id), name: String(r.name) })),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Fetch live sales orders from GET /api/sales-orders
  useEffect(() => {
    let isCancelled = false;
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const fromSec = dateFilter === "custom" && startDate ? Math.floor(new Date(startDate).getTime() / 1000) : undefined;
        const toSec = dateFilter === "custom" && endDate ? Math.floor(new Date(endDate).getTime() / 1000) : undefined;

        const [res, overviewRes] = await Promise.allSettled([
          salesService.getOrders({
            page: currentPage,
            limit: pageSize,
            search: searchQuery.trim() || undefined,
            status: statusFilter === "all" ? undefined : statusFilter,
            paymentStatus: paymentStatusFilter === "all" ? undefined : paymentStatusFilter,
            customerSegment: customerSegmentFilter === "all" ? undefined : customerSegmentFilter,
            categoryId: categoryFilter === "all" ? undefined : categoryFilter,
            orderDateFrom: fromSec,
            orderDateTo: toSec,
            sortBy: sortOrder ? "orderDate" : undefined,
            sortOrder: sortOrder ?? undefined,
          }),
          salesService.getOverview(),
        ]);

        if (!isCancelled) {
          if (res.status === "fulfilled") {
            setOrders(res.value.data || []);
            setTotalPages(Math.max(1, res.value.totalPages || 1));
            setTotalElements(res.value.totalElements || 0);
          } else {
            const msg = res.reason instanceof Error ? res.reason.message : String(res.reason);
            console.warn("Failed to load sales orders:", msg);
          }
          if (overviewRes.status === "fulfilled") {
            setOverview(overviewRes.value);
          }
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("Failed to load sales orders:", msg);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    fetchOrders();
    return () => {
      isCancelled = true;
    };
  }, [currentPage, pageSize, searchQuery, statusFilter, paymentStatusFilter, customerSegmentFilter, categoryFilter, dateFilter, startDate, endDate, sortOrder, reloadKey]);

  // Reset to page 1 whenever search query or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, paymentStatusFilter, customerSegmentFilter, categoryFilter, dateFilter, startDate, endDate]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (paymentStatusFilter !== "all" ? 1 : 0) +
    (customerSegmentFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (dateFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setPaymentStatusFilter("all");
    setCustomerSegmentFilter("all");
    setCategoryFilter("all");
    setDateFilter("all");
    setStartDate("");
    setEndDate("");
    setSortOrder(null);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("all"),
      });
    }
    if (paymentStatusFilter !== "all") {
      chips.push({
        id: "paymentStatusFilter",
        label: "Payment Status",
        value: paymentStatusFilter === "paid" ? "Completed / Paid" : "Due Payments",
        onRemove: () => setPaymentStatusFilter("all"),
      });
    }
    if (customerSegmentFilter !== "all") {
      chips.push({
        id: "customerSegmentFilter",
        label: "Customer Type",
        value: customerSegmentFilter,
        onRemove: () => setCustomerSegmentFilter("all"),
      });
    }
    if (categoryFilter !== "all") {
      const catName =
        categoryOptions.find((c) => c.id === categoryFilter)?.name ?? categoryFilter;
      chips.push({
        id: "categoryFilter",
        label: "Product Category",
        value: catName,
        onRemove: () => setCategoryFilter("all"),
      });
    }
    if (dateFilter !== "all") {
      chips.push({
        id: "dateFilter",
        label: "Date Period",
        value: formatFilterDateLabel(dateFilter, startDate, endDate),
        onRemove: () => {
          setDateFilter("all");
          setStartDate("");
          setEndDate("");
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
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [statusFilter, paymentStatusFilter, customerSegmentFilter, categoryFilter, categoryOptions, dateFilter, startDate, endDate, sortOrder]);

  const sortedOrders = useMemo(() => {
    if (!sortOrder) return orders;
    return [...orders].sort((a, b) =>
      compareSortValues(
        a.orderDate ? a.orderDate * 1000 : 0,
        b.orderDate ? b.orderDate * 1000 : 0,
        sortOrder,
        "date"
      )
    );
  }, [orders, sortOrder]);

  // Stats from GET /api/sales-orders/overview with fallback to current result
  const totalInvoiced = overview?.totalInvoiced ?? orders.reduce((s, r) => s + (r.grandTotal || 0), 0);
  const totalCollected = overview?.totalCollected ?? orders.reduce((s, r) => s + (r.amountPaid || 0), 0);
  const totalOutstanding = overview?.totalOutstanding ?? orders.reduce((s, r) => s + (r.balanceDue || 0), 0);
  const totalOrdersCount = overview?.totalOrders ?? totalElements;
  const completedOrdersCount = overview?.completedOrders ?? orders.filter((o) => o.status === "Completed").length;

  return (
    <AppShell
      title="Billing & Invoices"
      actions={
        hasPermission("billing:create") ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportOpen(true)}
              className="cursor-pointer"
            >
              <Upload className="h-4 w-4 mr-1" />
              Import Historical Invoices
            </Button>
            <Button size="sm" onClick={() => router.navigate({ to: "/billing/new" })} className="cursor-pointer">
              <Plus className="h-4 w-4" />
              New Invoice
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Invoiced"
          value={`₹${totalInvoiced.toLocaleString("en-IN")}`}
          hint={`${totalOrdersCount} sales orders`}
          icon={Receipt}
          tone="primary"
        />
        <StatCard
          label="Collected"
          value={`₹${totalCollected.toLocaleString("en-IN")}`}
          hint="From live payments"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          label="Outstanding"
          value={`₹${totalOutstanding.toLocaleString("en-IN")}`}
          hint="Balance due"
          icon={IndianRupee}
          tone="warning"
        />
        <StatCard
          label="Completed Orders"
          value={String(completedOrdersCount)}
          hint="Fulfilled orders"
          icon={AlertCircle}
          tone="info"
        />
      </div>

      {/* View Switcher: Live Sales Orders vs Imported Historical Archive */}
      <div className="mt-4 inline-flex items-center rounded-lg border bg-muted/40 p-1 gap-1">
        <button
          type="button"
          onClick={() => setBillingTab("orders")}
          className={cn(
            "px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer",
            billingTab === "orders"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Sales Orders ({totalOrdersCount})
        </button>
        <button
          type="button"
          onClick={() => setBillingTab("archive")}
          className={cn(
            "px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer",
            billingTab === "archive"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Historical Archive
          {archiveTotal > 0 ? ` (${archiveTotal.toLocaleString("en-IN")})` : ""}
        </button>
      </div>

      {billingTab === "archive" && (
        <Card className="mt-3 overflow-hidden border-border/70">
          <div className="p-3 border-b flex items-center justify-between gap-3">
            <div className="relative w-full md:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={archiveSearch}
                onChange={(e) => setArchiveSearch(e.target.value)}
                placeholder="Search archive invoice #, customer, or phone…"
                className="h-9 rounded-full border-border/70 pl-9 text-xs bg-background"
              />
            </div>
            <span className="text-xs text-muted-foreground shrink-0">
              Read-only imported invoices
            </span>
          </div>
          {archiveLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading historical archive…
            </div>
          ) : archiveError ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-destructive">{archiveError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReloadKey((k) => k + 1)}
                className="cursor-pointer"
              >
                Retry
              </Button>
            </div>
          ) : archiveInvoices.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No imported historical invoices found. Use <strong>Import Historical Invoices</strong> to upload an archive CSV.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2.5 px-4 text-left font-medium">Invoice #</th>
                      <th className="py-2.5 px-4 text-left font-medium">Date</th>
                      <th className="py-2.5 px-4 text-left font-medium">Customer</th>
                      <th className="py-2.5 px-4 text-right font-medium">Subtotal</th>
                      <th className="py-2.5 px-4 text-right font-medium">Tax</th>
                      <th className="py-2.5 px-4 text-right font-medium">Grand Total</th>
                      <th className="py-2.5 px-4 text-left font-medium">Items / Notes</th>
                      <th className="py-2.5 px-4 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {archiveInvoices.map((inv) => (
                      <tr
                        key={inv.invoiceId}
                        onClick={() => setSelectedArchiveInvoice(inv)}
                        className="hover:bg-muted/30 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono text-xs font-medium text-primary">
                          {extractOriginalInvoiceNumber(inv)}
                        </td>
                        <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                          {inv.invoiceDate ? formatDisplayDate(inv.invoiceDate * 1000) : "—"}
                        </td>
                        <td className="py-2.5 px-4 text-xs">
                          <div className="font-medium">{inv.customerName}</div>
                          {inv.customerPhone && (
                            <div className="text-muted-foreground">{inv.customerPhone}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs">
                          ₹{Number(inv.subtotal || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs">
                          ₹{Number(inv.taxAmount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs font-semibold">
                          ₹{Number(inv.grandTotal || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-muted-foreground max-w-xs truncate" title={inv.notes || ""}>
                          {inv.notes || "—"}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedArchiveInvoice(inv);
                            }}
                            className="h-7 px-2.5 text-xs cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span>Show</span>
                  <Select
                    value={String(archivePageSize)}
                    onValueChange={(v) => {
                      setArchivePageSize(Number(v));
                      setArchivePage(1);
                    }}
                  >
                    <SelectTrigger className="h-7 w-[72px] bg-background border-border">
                      <SelectValue placeholder={String(archivePageSize)} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                  <span>entries</span>
                </div>

                <span>
                  Showing {archiveTotal === 0 ? 0 : (archivePage - 1) * archivePageSize + 1} to{" "}
                  {Math.min(archivePage * archivePageSize, archiveTotal)} of{" "}
                  {archiveTotal.toLocaleString("en-IN")} entries
                </span>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setArchivePage((p) => Math.max(1, p - 1))}
                    disabled={archivePage <= 1 || archiveLoading}
                    className="h-8 px-2 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </Button>

                  {(() => {
                    const maxButtons = Math.min(5, archiveTotalPages);
                    let start = Math.max(1, archivePage - Math.floor(maxButtons / 2));
                    if (start + maxButtons - 1 > archiveTotalPages) {
                      start = Math.max(1, archiveTotalPages - maxButtons + 1);
                    }
                    return Array.from({ length: maxButtons }, (_, idx) => {
                      const pageNum = start + idx;
                      return (
                        <Button
                          key={pageNum}
                          variant={archivePage === pageNum ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setArchivePage(pageNum)}
                          disabled={archiveLoading}
                          className="h-8 min-w-[2rem] px-2 cursor-pointer text-xs"
                        >
                          {pageNum}
                        </Button>
                      );
                    });
                  })()}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setArchivePage((p) => Math.min(archiveTotalPages, p + 1))}
                    disabled={archivePage >= archiveTotalPages || archiveLoading}
                    className="h-8 px-2 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      <div className={billingTab === "orders" ? "" : "hidden"}>
      {/* Dynamic Date and Status Filters */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, invoice # or phone…"
              className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={2}
          onReset={handleResetFilters}
          customDateRange={
            dateFilter === "custom" && (
              <>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Start Date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold self-end pb-2">to</span>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">End Date</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Invoice Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Payment Status">
            <Select
              value={paymentStatusFilter}
              onValueChange={(val) => setPaymentStatusFilter(val as "all" | "paid" | "due")}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Payments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="paid">Completed / Paid Payments</SelectItem>
                <SelectItem value="due">Due Payments</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Customer Type">
            <Select
              value={customerSegmentFilter}
              onValueChange={(val) => setCustomerSegmentFilter(val as "all" | "B2B" | "B2C")}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types (B2B &amp; B2C)</SelectItem>
                <SelectItem value="B2B">B2B</SelectItem>
                <SelectItem value="B2C">B2C</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Product Category">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categoryOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Date Period">
            <Select
              value={dateFilter}
              onValueChange={(val) => {
                setDateFilter(val);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Date Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="before_yesterday">Before Yesterday</SelectItem>
                <SelectItem value="this_week">This Week</SelectItem>
                <SelectItem value="custom">Custom Date</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* Invoices Table & Pagination matching Leads and All Customer List Table */}
      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-semibold">SL.No.</th>
                <th className="px-4 py-3 font-semibold">Invoice #</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">
                  <TableSortHeader
                    label="Date"
                    sortKey="orderDate"
                    activeSortBy={sortOrder ? "orderDate" : null}
                    activeSortOrder={sortOrder}
                    onSort={(_key, order) => {
                      setSortOrder(order);
                      setCurrentPage(1);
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
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                    <span className="text-xs">Loading live sales orders from backend...</span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-muted-foreground text-xs italic">
                    No sales orders found matching current query or filters.
                  </td>
                </tr>
              ) : (
                sortedOrders.map((r, idx) => {
                  const serialNo = String((currentPage - 1) * pageSize + idx + 1).padStart(2, "0");
                  const dateDisplay = r.orderDate ? formatDisplayDate(r.orderDate * 1000) : "—";
                  const timeDisplay = r.createdAt
                    ? formatDateTimeParts(r.createdAt).time
                    : r.orderDate
                    ? formatDateTimeParts(r.orderDate).time
                    : null;
                  return (
                    <tr
                      key={r.id || idx}
                      className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                      <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">
                        <Link
                          to="/billing/$id"
                          params={{ id: r.code || r.id }}
                          className="hover:underline cursor-pointer"
                        >
                          {r.code || r.id}
                        </Link>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-foreground">{r.customerName}</span>
                          {r.customerSegment === "B2B" && (
                            <span className="inline-flex items-center rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0 text-[10px] font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                              B2B
                            </span>
                          )}
                        </div>
                        {r.customerPhone && (
                          <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                            {r.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground whitespace-nowrap">
                        <div>{dateDisplay}</div>
                        {timeDisplay && (
                          <div className="text-[11px] text-muted-foreground/80 mt-0.5">
                            {timeDisplay}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="font-semibold text-foreground">₹{r.grandTotal.toLocaleString("en-IN")}</div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          ₹{r.amountPaid.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div
                          className={cn(
                            "text-xs font-medium",
                            r.balanceDue > 0 ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-muted-foreground"
                          )}
                        >
                          ₹{r.balanceDue.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                        {r.balanceDue > 0 ? `Due: ₹${r.balanceDue.toLocaleString("en-IN")}` : "Settled"}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
                          >
                            <Link to="/billing/$id" params={{ id: r.code || r.id }}>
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
            Showing {totalElements === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalElements)} of {totalElements} entries
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="h-8 px-2 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
              let pageNum = idx + 1;
              if (totalPages > 5 && currentPage > 3) {
                pageNum = Math.min(currentPage - 2 + idx, totalPages - 4 + idx);
              }
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className="h-8 w-8 p-0 cursor-pointer text-xs"
                >
                  {pageNum}
                </Button>
              );
            })}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="h-8 px-2 cursor-pointer"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
      </div>
      <HistoricalInvoiceBulkImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={() => {
          setArchivePage(1);
          setReloadKey((k) => k + 1);
        }}
      />
      <HistoricalInvoicePreviewDialog
        invoice={selectedArchiveInvoice}
        open={Boolean(selectedArchiveInvoice)}
        onOpenChange={(open) => {
          if (!open) setSelectedArchiveInvoice(null);
        }}
      />
    </AppShell>
  );
}
