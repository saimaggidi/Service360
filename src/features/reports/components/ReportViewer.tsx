import { Fragment, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
  ActiveFilterChips,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { formatInrCurrency } from "@/features/sales/utils/sales-analytics";
import type { ReportPeriodPreset } from "../hooks/useReports";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type {
  ReportCatalogItemDto,
  ReportCellValue,
  ReportColumnDef,
  ReportGranularity,
  ReportResultDto,
} from "@/types/reports.types";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
} from "lucide-react";

const PERIOD_OPTIONS: Array<{ value: ReportPeriodPreset; label: string }> = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "90d", label: "Last 90 Days" },
  { value: "month_pick", label: "Specific Month" },
  { value: "custom", label: "Custom Date" },
];

function getGranularityLabel(reportKey: string, opt: ReportGranularity): string {
  if (opt === "day") return "Day-wise";
  if (opt === "month") return "Month-wise";
  if (reportKey === "sales-register") return "All Invoices";
  if (reportKey === "quotation-pipeline") return "All Quotations";
  if (reportKey === "lead-enquiry") return "All Leads";
  if (reportKey === "referral-source-customers") return "By Source / Referral";
  if (reportKey === "customer-master-directory") return "Customer List";
  if (reportKey === "stock-valuation") return "Current Stock";
  if (reportKey === "purchase-register") return "All Purchase Orders";
  if (reportKey === "stock-damages") return "All Adjustments";
  if (reportKey === "service-calls") return "All Service Calls";
  if (reportKey === "expense-summary") return "All Outflows";
  if (reportKey === "payments-collection") return "All Payments";
  if (reportKey === "payment-mode-ledger") return "All Transactions";
  if (reportKey === "service-billing-coverage") return "All Service Invoices";
  if (reportKey === "sales-segment-category-report") return "All Sales Invoices";
  if (reportKey === "credit-note-advance-ledger") return "All Advance Entries";
  if (reportKey === "receivables-aging") return "All Due Invoices";
  if (reportKey === "credit-notes-returns") return "All Returns";
  if (reportKey === "amc-renewal-pipeline") return "All Contracts";
  if (reportKey === "warranty-conversion") return "All Warranties";
  return "Detailed List";
}

interface ReportViewerProps {
  meta: ReportCatalogItemDto;
  data: ReportResultDto | null;
  loading: boolean;
  error: string | null;
  viewMode: "table" | "chart";
  preset: ReportPeriodPreset;
  selectedMonth: string;
  customFromDate: string;
  customToDate: string;
  search: string;
  statusFilter: string;
  granularity: ReportGranularity;
  segmentFilter: string;
  itemNameFilter: string;
  customerTypeFilter: string;
  paidToFilter: string;
  page: number;
  limit: number;
  onPresetChange: (next: ReportPeriodPreset) => void;
  onSelectedMonthChange: (val: string) => void;
  onCustomFromDateChange: (val: string) => void;
  onCustomToDateChange: (val: string) => void;
  onSearchChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onGranularityChange: (next: ReportGranularity) => void;
  onSegmentChange: (val: string) => void;
  onItemNameChange: (val: string) => void;
  onCustomerTypeChange: (val: string) => void;
  onPaidToChange: (val: string) => void;
  onPageChange: (next: number) => void;
  onLimitChange: (next: number) => void;
  onRefresh: () => void;
}

function getStatusTone(raw: string): StatusTone {
  const s = raw.toLowerCase();
  if (
    s.includes("reject") ||
    s.includes("cancel") ||
    s.includes("expired") ||
    s.includes("not converted") ||
    s.includes("out of stock") ||
    s.includes("absent") ||
    s.includes("90+") ||
    s.includes("missed") ||
    s.includes("revers") ||
    s.includes("damag") ||
    s.includes("missing") ||
    s === "unpaid"
  ) {
    return "destructive";
  }
  if (
    s.includes("low") ||
    s.includes("pending") ||
    s.includes("late") ||
    s.includes("61-90") ||
    s === "due" ||
    s.includes("partial")
  ) {
    return "warning";
  }
  if (
    s.includes("complet") ||
    s.includes("paid") ||
    s.includes("accept") ||
    s.includes("active") ||
    s.includes("present") ||
    s.includes("in stock") ||
    s.includes("0-30") ||
    s === "b2b" ||
    s === "amc" ||
    s.includes("renewed") ||
    s.includes("converted to amc") ||
    s === "paid service"
  ) {
    return "success";
  }
  if (s.includes("draft") || s.includes("inactive") || s === "existing") {
    return "muted";
  }
  return "info";
}

function isCodeColumn(key: string): boolean {
  const k = key.toLowerCase();
  return (
    k === "code" ||
    k.endsWith("code") ||
    k.endsWith("number") ||
    k === "sku" ||
    k === "month" ||
    k === "period" ||
    k === "workdate"
  );
}

function renderCell(col: ReportColumnDef, val: ReportCellValue, colIndex: number) {
  if (val === null || val === undefined || val === "") {
    return <span className="text-muted-foreground">—</span>;
  }
  if (col.format === "currency") {
    return (
      <span className="font-semibold tabular-nums text-foreground">
        {formatInrCurrency(Number(val))}
      </span>
    );
  }
  if (col.format === "percent") {
    return <span className="font-mono text-xs font-semibold tabular-nums">{Number(val).toFixed(1)}%</span>;
  }
  if (col.format === "number") {
    return (
      <span className="font-mono text-xs font-medium tabular-nums">
        {Number(val).toLocaleString("en-IN")}
      </span>
    );
  }
  if (col.format === "date") {
    const n = Number(val);
    return (
      <span className="tabular-nums text-xs text-muted-foreground">
        {Number.isFinite(n) && n > 0 ? formatDisplayDate(n * 1000) : String(val)}
      </span>
    );
  }
  if (col.format === "status") {
    const str = String(val);
    return <StatusBadge tone={getStatusTone(str)}>{str}</StatusBadge>;
  }
  if (isCodeColumn(col.key)) {
    return <span className="font-mono text-xs font-semibold text-primary">{String(val)}</span>;
  }
  if (colIndex === 0 || col.key.toLowerCase().includes("name")) {
    return <span className="font-semibold text-foreground">{String(val)}</span>;
  }
  return <span className="text-foreground/90">{String(val)}</span>;
}

/**
 * Report Viewer aligned with Service360's existing Back bar, table typography,
 * collapsible sub-tables, and numbered pagination bar.
 */
export function ReportViewer({
  meta,
  data,
  loading,
  error,
  viewMode,
  preset,
  selectedMonth,
  customFromDate,
  customToDate,
  search,
  statusFilter,
  granularity,
  segmentFilter,
  itemNameFilter,
  customerTypeFilter,
  paidToFilter,
  page,
  limit,
  onPresetChange,
  onSelectedMonthChange,
  onCustomFromDateChange,
  onCustomToDateChange,
  onSearchChange,
  onStatusChange,
  onGranularityChange,
  onSegmentChange,
  onItemNameChange,
  onCustomerTypeChange,
  onPaidToChange,
  onPageChange,
  onLimitChange,
  onRefresh,
}: ReportViewerProps) {
  const [expandedRows, setExpandedRows] = useState<Set<number>>(() => new Set());
  const [showFilters, setShowFilters] = useState(false);
  const columns = data?.columns ?? meta.columns;
  const childColumns = data?.childColumns;
  const rows = data?.rows ?? [];
  const hasCollapsibleRows = Boolean(childColumns && childColumns.length > 0);
  const totalElements = data?.totalElements ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  useEffect(() => {
    setExpandedRows(new Set());
  }, [meta.key, page, granularity, segmentFilter, itemNameFilter, customerTypeFilter, paidToFilter]);

  const toggleRow = (idx: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const toggleExpandAll = () => {
    if (expandedRows.size >= rows.length) {
      setExpandedRows(new Set());
    } else {
      setExpandedRows(new Set(rows.map((_, i) => i)));
    }
  };

  const chartConfig = useMemo(() => {
    if (!meta.supportsChart || rows.length === 0) return null;
    const xCol = columns[0];
    const yCols = columns.filter((c) => c.format === "currency" || c.format === "number").slice(0, 2);
    if (!xCol || yCols.length === 0) return null;
    return { xCol, yCols };
  }, [meta.supportsChart, columns, rows.length]);

  const startEntry = totalElements === 0 ? 0 : (page - 1) * limit + 1;
  const endEntry = Math.min(page * limit, totalElements);

  const hasAnyFilter =
    meta.supportsDateRange ||
    (meta.supportsSegmentFilter && Boolean(meta.segmentOptions?.length)) ||
    Boolean(meta.supportsItemFilter) ||
    Boolean(meta.supportsCustomerTypeFilter) ||
    Boolean(meta.supportsPaidToFilter) ||
    (meta.supportsStatusFilter && meta.statusOptions.length > 0);

  const activeFilterCount =
    (meta.supportsDateRange && preset !== "30d" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (segmentFilter !== "all" ? 1 : 0) +
    (itemNameFilter !== "all" ? 1 : 0) +
    (customerTypeFilter !== "all" ? 1 : 0) +
    (paidToFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    onPresetChange("30d");
    onStatusChange("all");
    onSegmentChange("all");
    onItemNameChange("all");
    onCustomerTypeChange("all");
    onPaidToChange("all");
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (meta.supportsDateRange && preset !== "30d") {
      chips.push({
        id: "preset",
        label: "Period",
        value: preset,
        onRemove: () => onPresetChange("30d"),
      });
    }
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => onStatusChange("all"),
      });
    }
    if (segmentFilter !== "all") {
      chips.push({
        id: "segmentFilter",
        label: "Segment",
        value: segmentFilter,
        onRemove: () => onSegmentChange("all"),
      });
    }
    if (itemNameFilter !== "all") {
      chips.push({
        id: "itemNameFilter",
        label: "Item",
        value: itemNameFilter,
        onRemove: () => onItemNameChange("all"),
      });
    }
    if (customerTypeFilter !== "all") {
      chips.push({
        id: "customerTypeFilter",
        label: "Customer Type",
        value: customerTypeFilter,
        onRemove: () => onCustomerTypeChange("all"),
      });
    }
    if (paidToFilter !== "all") {
      chips.push({
        id: "paidToFilter",
        label: "Paid To",
        value: paidToFilter,
        onRemove: () => onPaidToChange("all"),
      });
    }
    return chips;
  }, [
    meta.supportsDateRange,
    preset,
    statusFilter,
    segmentFilter,
    itemNameFilter,
    customerTypeFilter,
    paidToFilter,
    onPresetChange,
    onStatusChange,
    onSegmentChange,
    onItemNameChange,
    onCustomerTypeChange,
    onPaidToChange,
  ]);

  return (
    <div className="space-y-4">
      {/* Granularity Tabs (matching Staff / Sales / Billing tab style) */}
      {meta.supportsGranularity && meta.granularityOptions && meta.granularityOptions.length > 0 && (
        <Tabs
          value={granularity}
          onValueChange={(val) => onGranularityChange(val as ReportGranularity)}
        >
          <TabsList>
            {meta.granularityOptions.map((opt) => (
              <TabsTrigger key={opt} value={opt} className="cursor-pointer">
                {getGranularityLabel(meta.key, opt)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {/* Existing Billing/Quotations-style Search & Expandable Filter Card */}
      <div className="rounded-xl border border-border/70 bg-card p-3 shadow-[var(--shadow-elegant)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full shrink-0 md:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search rows…"
              className="h-10 rounded-full border-border/70 bg-background pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {hasCollapsibleRows && rows.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleExpandAll}
                className="h-9 cursor-pointer text-xs"
              >
                {expandedRows.size >= rows.length ? "Collapse All" : "Expand All"}
              </Button>
            )}

            {hasAnyFilter && (
              <FilterToggleButton
                isOpen={showFilters}
                onToggle={() => setShowFilters((s) => !s)}
                activeCount={activeFilterCount}
              />
            )}
          </div>
        </div>

        {hasAnyFilter && (
          <FilterExpandablePanel
            isOpen={showFilters}
            activeCount={activeFilterCount}
            cols={3}
            onReset={handleResetFilters}
            customDateRange={
              (preset === "month_pick" || preset === "custom") && (
                <>
                  {preset === "month_pick" && (
                    <div className="min-w-[180px] flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                        Select Month
                      </label>
                      <Input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => onSelectedMonthChange(e.target.value)}
                        className="h-9 w-full bg-background text-xs"
                      />
                    </div>
                  )}
                  {preset === "custom" && (
                    <>
                      <div className="min-w-[140px] flex-1">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          Start Date
                        </label>
                        <Input
                          type="date"
                          value={customFromDate}
                          onChange={(e) => onCustomFromDateChange(e.target.value)}
                          className="h-9 w-full bg-background text-xs"
                        />
                      </div>
                      <span className="self-end pb-2 text-xs font-semibold text-muted-foreground">
                        to
                      </span>
                      <div className="min-w-[140px] flex-1">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          End Date
                        </label>
                        <Input
                          type="date"
                          value={customToDate}
                          min={customFromDate}
                          onChange={(e) => onCustomToDateChange(e.target.value)}
                          className="h-9 w-full bg-background text-xs"
                        />
                      </div>
                    </>
                  )}
                </>
              )
            }
          >
            {meta.supportsDateRange && (
              <FilterField label="Date Period">
                <Select
                  value={preset}
                  onValueChange={(val) => onPresetChange(val as ReportPeriodPreset)}
                >
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="Date Period" />
                  </SelectTrigger>
                  <SelectContent>
                    {PERIOD_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
            )}

            {meta.supportsSegmentFilter && meta.segmentOptions && meta.segmentOptions.length > 0 && (
              <FilterField
                label={
                  meta.key === "item-sales"
                    ? "Item Type"
                    : meta.key === "customer-master-directory"
                      ? "AMC / Warranty"
                      : meta.key === "expense-summary"
                        ? "Expense For"
                        : "Segment"
                }
              >
                <Select value={segmentFilter} onValueChange={onSegmentChange}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue
                      placeholder={
                        meta.key === "item-sales"
                          ? "All Types"
                          : meta.key === "customer-master-directory"
                            ? "All (AMC & Warranty)"
                            : meta.key === "expense-summary"
                              ? "All (Office & Technician)"
                              : "All Segments"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      {meta.key === "item-sales"
                        ? "All Types"
                        : meta.key === "customer-master-directory"
                          ? "All (AMC & Warranty)"
                          : meta.key === "expense-summary"
                            ? "All (Office & Technician)"
                            : "All Segments"}
                    </SelectItem>
                    {meta.segmentOptions.map((opt) => (
                      <SelectItem key={opt} value={opt} className="text-xs">
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
            )}

            {meta.supportsCustomerTypeFilter && (
              <FilterField label="Customer Type">
                <Select value={customerTypeFilter} onValueChange={onCustomerTypeChange}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="All (B2B & B2C)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      All (B2B & B2C)
                    </SelectItem>
                    <SelectItem value="B2B" className="text-xs">
                      B2B
                    </SelectItem>
                    <SelectItem value="B2C" className="text-xs">
                      B2C
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            )}

            {meta.supportsItemFilter && (
              <FilterField
                label={meta.key === "expense-summary" ? "Expense Category" : "Product / Item Name"}
              >
                <Select value={itemNameFilter} onValueChange={onItemNameChange}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue
                      placeholder={
                        meta.key === "expense-summary" ? "All Categories" : "All Products / Items"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      {meta.key === "expense-summary" ? "All Categories" : "All Products / Items"}
                    </SelectItem>
                    {(data?.filterOptions?.itemNames ?? []).map((name) => (
                      <SelectItem key={name} value={name} className="text-xs">
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
            )}

            {meta.supportsStatusFilter && meta.statusOptions.length > 0 && (
              <FilterField
                label={
                  meta.key === "product-customer-list"
                    ? "Customer Type"
                    : meta.key === "stock-damages"
                      ? "Reason Type"
                      : "Status"
                }
              >
                <Select value={statusFilter} onValueChange={onStatusChange}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue
                      placeholder={
                        meta.key === "product-customer-list"
                          ? "All Customers"
                          : meta.key === "stock-damages"
                            ? "All Types"
                            : "All Statuses"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      {meta.key === "product-customer-list"
                        ? "All Customers"
                        : meta.key === "stock-damages"
                          ? "All Types"
                          : "All Statuses"}
                    </SelectItem>
                    {meta.statusOptions.map((opt) => (
                      <SelectItem key={opt} value={opt} className="text-xs">
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
            )}
            {meta.supportsPaidToFilter && (
              <FilterField label="Paid To">
                <Select value={paidToFilter} onValueChange={onPaidToChange}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="All Payees" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      All Payees
                    </SelectItem>
                    {(data?.filterOptions?.paidToOptions ?? []).map((payee) => (
                      <SelectItem key={payee} value={payee} className="text-xs">
                        {payee}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
            )}
          </FilterExpandablePanel>
        )}
      </div>

      {hasAnyFilter && (
        <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />
      )}

      {data && data.summary.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {data.summary.map((card) => (
            <StatCard
              key={card.label}
              label={card.label}
              value={
                card.format === "currency"
                  ? formatInrCurrency(Number(card.value))
                  : card.format === "number"
                    ? Number(card.value).toLocaleString("en-IN")
                    : String(card.value)
              }
            />
          ))}
        </div>
      )}

      {error && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button size="sm" variant="outline" onClick={onRefresh}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {viewMode === "chart" && chartConfig ? (
        <Card className="border-border/70 p-4 shadow-[var(--shadow-elegant)]">
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...rows].reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey={chartConfig.xCol.key}
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                {chartConfig.yCols.map((yc, idx) => (
                  <Bar
                    key={yc.key}
                    dataKey={yc.key}
                    name={yc.label}
                    fill={idx === 0 ? "var(--chart-1)" : "var(--chart-2)"}
                    radius={[4, 4, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">SL.No.</th>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={cn(
                        "whitespace-nowrap px-4 py-3 font-semibold",
                        col.align === "right" && "text-right",
                      )}
                    >
                      {col.label}
                    </th>
                  ))}
                  {hasCollapsibleRows && <th className="w-10 px-3 py-3 text-right font-semibold" />}
                </tr>
              </thead>
              <tbody>
                {loading && !data ? (
                  <tr>
                    <td
                      colSpan={columns.length + (hasCollapsibleRows ? 2 : 1)}
                      className="p-12 text-center text-muted-foreground"
                    >
                      <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs">Generating live report…</span>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length + (hasCollapsibleRows ? 2 : 1)}
                      className="p-12 text-center text-xs italic text-muted-foreground"
                    >
                      No records found matching current period or filters.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => {
                    const serialNo = String((page - 1) * limit + idx + 1).padStart(2, "0");
                    const children = Array.isArray(row.children) ? row.children : [];
                    const canExpand = hasCollapsibleRows && children.length > 0;
                    const isExpanded = expandedRows.has(idx);
                    return (
                      <Fragment key={idx}>
                        <tr
                          onClick={canExpand ? () => toggleRow(idx) : undefined}
                          className={cn(
                            "border-b last:border-0 align-middle transition-colors hover:bg-muted/30",
                            canExpand && "cursor-pointer",
                            isExpanded && "bg-muted/25",
                          )}
                        >
                          <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                            {serialNo}
                          </td>
                          {columns.map((col, colIndex) => (
                            <td
                              key={col.key}
                              className={cn(
                                "whitespace-nowrap px-4 py-3.5 text-sm",
                                col.align === "right" && "text-right",
                              )}
                            >
                              {renderCell(
                                col,
                                (Array.isArray(row[col.key]) ? null : row[col.key] ?? null) as ReportCellValue,
                                colIndex,
                              )}
                            </td>
                          ))}
                          {hasCollapsibleRows && (
                            <td className="px-3 py-3.5 text-right text-muted-foreground">
                              {canExpand &&
                                (isExpanded ? (
                                  <ChevronDown className="ml-auto h-4 w-4 text-primary" />
                                ) : (
                                  <ChevronRight className="ml-auto h-4 w-4" />
                                ))}
                            </td>
                          )}
                        </tr>
                        {canExpand && isExpanded && childColumns && (
                          <tr className="border-b bg-muted/15">
                            <td
                              colSpan={columns.length + (hasCollapsibleRows ? 2 : 1)}
                              className="px-6 py-3"
                            >
                              <div className="overflow-x-auto rounded-lg border border-border/70 border-l-2 border-l-primary/70 bg-background shadow-xs">
                                <table className="w-full text-left text-[13px]">
                                  <thead>
                                    <tr className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                                      <th className="px-3.5 py-2.5 font-semibold">#</th>
                                      {childColumns.map((cc) => (
                                        <th
                                          key={cc.key}
                                          className={cn(
                                            "whitespace-nowrap px-3.5 py-2.5 font-semibold",
                                            cc.align === "right" && "text-right",
                                          )}
                                        >
                                          {cc.label}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {children.map((child, cIdx) => (
                                      <tr
                                        key={cIdx}
                                        className="border-b last:border-0 transition-colors hover:bg-muted/20"
                                      >
                                        <td className="px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
                                          {String(cIdx + 1).padStart(2, "0")}
                                        </td>
                                        {childColumns.map((cc, ccIdx) => (
                                          <td
                                            key={cc.key}
                                            className={cn(
                                              "whitespace-nowrap px-3.5 py-2.5",
                                              cc.align === "right" && "text-right",
                                            )}
                                          >
                                            {renderCell(cc, child[cc.key] ?? null, ccIdx)}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Billing / Quotations-style Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-b-lg border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Show</span>
              <Select
                value={String(limit)}
                onValueChange={(val) => {
                  onLimitChange(Number(val));
                  onPageChange(1);
                }}
              >
                <SelectTrigger className="h-7 w-[70px] border-border bg-background">
                  <SelectValue placeholder={String(limit)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>

            <span>
              Showing {startEntry} to {endEntry} of {totalElements} entries
            </span>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onPageChange(Math.max(1, page - 1))}
                disabled={page <= 1 || loading}
                className="h-8 px-2 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
                let pageNum = idx + 1;
                if (totalPages > 5 && page > 3) {
                  pageNum = Math.min(page - 2 + idx, totalPages - 4 + idx);
                }
                return (
                  <Button
                    key={pageNum}
                    type="button"
                    variant={page === pageNum ? "default" : "ghost"}
                    size="sm"
                    onClick={() => onPageChange(pageNum)}
                    disabled={loading}
                    className="h-8 w-8 p-0 text-xs cursor-pointer"
                  >
                    {pageNum}
                  </Button>
                );
              })}

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages || loading}
                className="h-8 px-2 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
