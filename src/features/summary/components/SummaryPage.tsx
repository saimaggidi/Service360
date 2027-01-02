import { Fragment, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PaginationBar, StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GstPeriodPreset } from "@/features/reports/utils/gst-period";
import { formatInrCurrency } from "@/features/sales/utils/sales-analytics";
import { cn } from "@/lib/utils";
import type {
  SummaryCellValue,
  SummaryTabKey,
  SummaryTableColumnDto,
} from "@/types/summary.types";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Coins,
  Loader2,
  Package,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Target,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useSummary } from "../hooks/useSummary";

const TAB_ICON_MAP: Record<SummaryTabKey, LucideIcon> = {
  customers: Users,
  amc: ShieldCheck,
  warranty: ShieldAlert,
  sales: Coins,
  service: Wrench,
  inventory: Package,
  crm: Target,
};

const PERIOD_OPTIONS: Array<{ value: GstPeriodPreset; label: string }> = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_fy", label: "This FY (Apr–Mar)" },
  { value: "last_fy", label: "Last FY" },
  { value: "custom", label: "Custom Date" },
];

function getSummaryStatusTone(raw: string): StatusTone {
  const s = raw.toLowerCase();
  if (
    s.includes("renewed") ||
    s.includes("converted") ||
    s === "active" ||
    s === "active amc" ||
    s === "active warranty" ||
    s === "b2b" ||
    s === "amc" ||
    s === "paid service" ||
    s.includes("complet") ||
    s.includes("won")
  ) {
    return "success";
  }
  if (
    s.includes("not converted") ||
    s.includes("not renewed") ||
    s.includes("expired") ||
    s.includes("no service in 1+ year") ||
    s.includes("never serviced") ||
    s.includes("cancel") ||
    s.includes("lost")
  ) {
    return "destructive";
  }
  if (
    s.includes("expiring") ||
    s.includes("pending") ||
    s.includes("due follow-up") ||
    s.includes("technician") ||
    s.includes("existing product")
  ) {
    return "warning";
  }
  return "info";
}

function renderSummaryCell(col: SummaryTableColumnDto, val: SummaryCellValue) {
  if (val === null || val === undefined || val === "") {
    return <span className="text-muted-foreground">—</span>;
  }
  if (col.format === "currency") {
    return (
      <span className="font-semibold tabular-nums">
        {formatInrCurrency(Number(val))}
      </span>
    );
  }
  if (col.format === "number") {
    return (
      <span className="font-mono text-xs font-medium tabular-nums">
        {Number(val).toLocaleString("en-IN")}
      </span>
    );
  }
  if (col.format === "status") {
    const str = String(val);
    return <StatusBadge tone={getSummaryStatusTone(str)}>{str}</StatusBadge>;
  }
  return <span className="text-xs">{String(val)}</span>;
}

export function SummaryPage() {
  const navigate = useNavigate();
  const {
    activeTab,
    setActiveTab,
    preset,
    setPreset,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    search,
    setSearch,
    overview,
    loadingOverview,
    tabData,
    loadingTab,
    loadingSectionIds,
    fetchSectionPage,
    error,
    refresh,
  } = useSummary();

  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [childPagingMap, setChildPagingMap] = useState<Record<string, { page: number; size: number }>>({});

  const toggleRow = (key: string) => {
    setExpandedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openReport = () => {
    void navigate({ to: "/reports" });
  };

  return (
    <AppShell
      title="Executive Summary"
      actions={
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Select
            value={preset}
            onValueChange={(v) => setPreset(v as GstPeriodPreset)}
          >
            <SelectTrigger className="h-8 w-40 bg-background text-xs">
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {preset === "custom" && (
            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 w-36 bg-background text-xs"
                aria-label="From date"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 w-36 bg-background text-xs"
                aria-label="To date"
              />
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={loadingOverview || loadingTab}
            className="h-8 cursor-pointer text-xs"
          >
            <RefreshCw
              className={cn(
                "mr-1.5 h-3.5 w-3.5",
                (loadingOverview || loadingTab) && "animate-spin",
              )}
            />
            Refresh
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="h-8 cursor-pointer text-xs"
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Print
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* 7 Category Selector Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 print:hidden">
          {overview.map((card) => {
            const Icon = TAB_ICON_MAP[card.tabKey];
            const isActive = activeTab === card.tabKey;
            return (
              <Card
                key={card.tabKey}
                onClick={() => setActiveTab(card.tabKey)}
                className={cn(
                  "cursor-pointer rounded-xl border transition-all hover:shadow-xs",
                  isActive
                    ? "border-primary bg-primary/5 shadow-xs"
                    : "border-border/70 bg-card hover:bg-muted/30",
                )}
              >
                <CardContent className="space-y-1.5 p-3.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {card.label}
                    </span>
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                  </div>
                  <div className="text-sm font-bold text-foreground">{card.metric}</div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {card.subMetric}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Search Bar + Active Tab Title */}
        <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {tabData?.title ?? "Loading summary…"}
            </h2>
            {tabData?.subtitle && (
              <p className="text-xs text-muted-foreground">{tabData.subtitle}</p>
            )}
          </div>

          <div className="relative w-full sm:max-w-xs shrink-0 print:hidden">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter current summary…"
              className="h-10 rounded-full border-border/70 bg-background pl-9 text-xs"
            />
          </div>
        </div>

        {error && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="flex items-center gap-2 p-4 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </CardContent>
          </Card>
        )}

        {/* Tab KPIs */}
        {tabData && tabData.kpis.length > 0 && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tabData.kpis.map((kpi) => (
              <StatCard
                key={kpi.label}
                label={kpi.label}
                value={
                  kpi.format === "currency"
                    ? formatInrCurrency(Number(kpi.value))
                    : kpi.format === "number"
                      ? Number(kpi.value).toLocaleString("en-IN")
                      : kpi.format === "percent"
                        ? `${Number(kpi.value).toFixed(1)}%`
                        : String(kpi.value)
                }
                hint={kpi.hint}
              />
            ))}
          </div>
        )}

        {/* Loading State */}
        {loadingTab && !tabData ? (
          <div className="flex items-center justify-center rounded-xl border border-border/70 bg-card py-16 text-xs text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
            Loading live summary…
          </div>
        ) : (
          /* Table-wise Sections */
          <div className="grid gap-4 lg:grid-cols-2">
            {(tabData?.sections ?? []).map((sec) => (
              <Card
                key={sec.id}
                className={cn(
                  "overflow-hidden border-border/70",
                  sec.columns.length >= 6 && sec.id !== "guest-customers" && "lg:col-span-2",
                )}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b bg-muted/20 px-4 py-3">
                  <div>
                    <CardTitle className="text-sm font-semibold">{sec.title}</CardTitle>
                    {sec.description && (
                      <p className="text-xs text-muted-foreground">{sec.description}</p>
                    )}
                  </div>
                  {sec.reportKey && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={openReport}
                      className="h-7 shrink-0 cursor-pointer text-xs text-primary"
                    >
                      Full Report
                      <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="p-0">
                  {sec.rows.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      No records found for this section.
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 z-10 bg-muted">
                          <tr className="border-b text-[11px] uppercase tracking-wide text-muted-foreground">
                            <th className="px-3.5 py-2.5 font-semibold">#</th>
                            {sec.columns.map((col) => (
                              <th
                                key={col.key}
                                className={cn(
                                  "whitespace-nowrap px-3.5 py-2.5 font-semibold",
                                  col.align === "right" && "text-right",
                                )}
                              >
                                {col.label}
                              </th>
                            ))}
                            {sec.childColumns && sec.childColumns.length > 0 && (
                              <th className="w-9 px-3 py-2.5 text-right font-semibold" />
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.rows.map((row, idx) => {
                            const children = row.children ?? [];
                            const hasChildren =
                              Boolean(sec.childColumns && sec.childColumns.length > 0) &&
                              children.length > 0;
                            const expandKey = `${sec.id}::${sec.page ?? 1}::${idx}`;
                            const isExpanded = Boolean(expandedMap[expandKey]);
                            const childPaging = childPagingMap[expandKey] ?? { page: 1, size: 10 };
                            const pagedChildren = children.slice(
                              (childPaging.page - 1) * childPaging.size,
                              childPaging.page * childPaging.size,
                            );
                            const serialNo = ((sec.page ?? 1) - 1) * (sec.limit ?? 10) + idx + 1;
                            const totalColSpan =
                              sec.columns.length +
                              1 +
                              (sec.childColumns && sec.childColumns.length > 0 ? 1 : 0);

                            return (
                              <Fragment key={expandKey}>
                                <tr
                                  onClick={hasChildren ? () => toggleRow(expandKey) : undefined}
                                  className={cn(
                                    "border-b last:border-0 transition-colors hover:bg-muted/20",
                                    hasChildren && "cursor-pointer",
                                    isExpanded && "bg-muted/30",
                                  )}
                                >
                                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground">
                                    {String(serialNo).padStart(2, "0")}
                                  </td>
                                  {sec.columns.map((col) => {
                                    const rawVal = row[col.key];
                                    const cellVal: SummaryCellValue = Array.isArray(rawVal)
                                      ? null
                                      : (rawVal ?? null);
                                    return (
                                      <td
                                        key={col.key}
                                        className={cn(
                                          "whitespace-nowrap px-3.5 py-2.5",
                                          col.align === "right" && "text-right",
                                        )}
                                      >
                                        {renderSummaryCell(col, cellVal)}
                                      </td>
                                    );
                                  })}
                                  {sec.childColumns && sec.childColumns.length > 0 && (
                                    <td className="px-3 py-2.5 text-right text-muted-foreground">
                                      {hasChildren ? (
                                        isExpanded ? (
                                          <ChevronDown className="ml-auto h-4 w-4 text-primary" />
                                        ) : (
                                          <ChevronRight className="ml-auto h-4 w-4" />
                                        )
                                      ) : null}
                                    </td>
                                  )}
                                </tr>
                                {isExpanded && sec.childColumns && children.length > 0 && (
                                  <tr className="border-b bg-muted/10">
                                    <td colSpan={totalColSpan} className="p-0">
                                      <div className="max-h-72 overflow-auto border-t border-border/50 bg-background/60 px-4 py-2">
                                        <table className="w-full text-left text-[11px]">
                                          <thead>
                                            <tr className="border-b text-[10px] uppercase tracking-wide text-muted-foreground">
                                              <th className="px-2.5 py-1.5 font-semibold">#</th>
                                              {sec.childColumns.map((childCol) => (
                                                <th
                                                  key={childCol.key}
                                                  className={cn(
                                                    "whitespace-nowrap px-2.5 py-1.5 font-semibold",
                                                    childCol.align === "right" && "text-right",
                                                  )}
                                                >
                                                  {childCol.label}
                                                </th>
                                              ))}
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {pagedChildren.map((child, childIdx) => (
                                              <tr
                                                key={childIdx}
                                                className="border-b last:border-0 hover:bg-muted/20"
                                              >
                                                <td className="px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground">
                                                  {String(
                                                    (childPaging.page - 1) * childPaging.size + childIdx + 1,
                                                  ).padStart(2, "0")}
                                                </td>
                                                {sec.childColumns?.map((childCol) => (
                                                  <td
                                                    key={childCol.key}
                                                    className={cn(
                                                      "whitespace-nowrap px-2.5 py-1.5",
                                                      childCol.align === "right" && "text-right",
                                                    )}
                                                  >
                                                    {renderSummaryCell(
                                                      childCol,
                                                      child[childCol.key] ?? null,
                                                    )}
                                                  </td>
                                                ))}
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                        {children.length > 10 && (
                                          <PaginationBar
                                            compact
                                            currentPage={childPaging.page}
                                            pageSize={childPaging.size}
                                            totalItems={children.length}
                                            pageSizeOptions={[10, 25, 50, 100]}
                                            onPageChange={(nextPage) =>
                                              setChildPagingMap((prev) => ({
                                                ...prev,
                                                [expandKey]: { ...childPaging, page: nextPage },
                                              }))
                                            }
                                            onPageSizeChange={(nextSize) =>
                                              setChildPagingMap((prev) => ({
                                                ...prev,
                                                [expandKey]: { page: 1, size: nextSize },
                                              }))
                                            }
                                          />
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {(sec.totalElements ?? sec.rows.length) > 0 && (
                    <PaginationBar
                      compact
                      currentPage={sec.page ?? 1}
                      pageSize={sec.limit ?? 10}
                      totalItems={sec.totalElements ?? sec.rows.length}
                      disabled={loadingTab || Boolean(loadingSectionIds[sec.id])}
                      pageSizeOptions={[10, 25, 50, 100]}
                      onPageChange={(nextPage) =>
                        void fetchSectionPage(sec.id, nextPage, sec.limit ?? 10)
                      }
                      onPageSizeChange={(nextLimit) =>
                        void fetchSectionPage(sec.id, 1, nextLimit)
                      }
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
