import { useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Download,
  Loader2,
  Pin,
  RefreshCw,
  Table2,
} from "lucide-react";
import { useReports } from "../hooks/useReports";
import type { ReportKey } from "@/types/reports.types";
import { ReportsCatalogView } from "./ReportsCatalogView";
import { ReportViewer } from "./ReportViewer";
import { GstFilingView } from "./GstFilingView";

/**
 * Zoho-style ERP Reports Center backed by live /api/reports endpoints.
 */
export function ReportsPage({ initialReportKey }: { initialReportKey?: ReportKey } = {}) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"table" | "chart">("table");
  const {
    catalog,
    loadingCatalog,
    catalogError,
    activeMeta,
    pinnedKeys,
    preset,
    setPreset,
    selectedMonth,
    setSelectedMonth,
    customFromDate,
    setCustomFromDate,
    customToDate,
    setCustomToDate,
    bounds,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    granularity,
    setGranularity,
    segmentFilter,
    setSegmentFilter,
    itemNameFilter,
    setItemNameFilter,
    customerTypeFilter,
    setCustomerTypeFilter,
    paidToFilter,
    setPaidToFilter,
    page,
    setPage,
    limit,
    setLimit,
    refresh,
    reportData,
    loadingReport,
    reportError,
    exportingCsv,
    openReport,
    closeReport,
    togglePin,
    handleExportCsv,
  } = useReports(initialReportKey ?? null);

  const isPinned = activeMeta ? pinnedKeys.includes(activeMeta.key) : false;

  // Support deep links from TodayBreakdownModal: /reports?report=<key>&fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
  const appliedDeepLinkRef = useRef(false);
  useEffect(() => {
    if (appliedDeepLinkRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const repParam = params.get("report") as ReportKey | null;
    const fromParam = params.get("fromDate");
    const toParam = params.get("toDate");
    if (repParam) {
      appliedDeepLinkRef.current = true;
      openReport(repParam);
      if (fromParam) {
        setCustomFromDate(fromParam);
        setCustomToDate(toParam && toParam >= fromParam ? toParam : fromParam);
        setPreset("custom");
      }
    }
  }, [openReport, setCustomFromDate, setCustomToDate, setPreset]);

  return (
    <AppShell
      title={
        activeMeta ? (
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 cursor-pointer rounded-full border border-border/70 hover:bg-muted"
              onClick={() => {
                setViewMode("table");
                if (initialReportKey) {
                  if (typeof window !== "undefined" && window.history.length > 1) {
                    router.history.back();
                  } else {
                    void router.navigate({ to: "/dashboard" });
                  }
                  return;
                }
                closeReport();
              }}
              title={initialReportKey ? "Back" : "Back to Reports Catalog"}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-bold tracking-tight">{activeMeta.title}</span>
          </div>
        ) : (
          "Reports Center"
        )
      }
      actions={
        activeMeta && activeMeta.key !== "gst-filing" ? (
          <div className="flex flex-wrap items-center gap-2">
            {activeMeta.supportsChart && (
              <div className="flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    viewMode === "table"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("chart")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    viewMode === "chart"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Chart
                </button>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => togglePin(activeMeta.key)}
              className="h-8 cursor-pointer text-xs"
            >
              <Pin className={cn("mr-1.5 h-3.5 w-3.5", isPinned && "fill-primary text-primary")} />
              {isPinned ? "Pinned" : "Pin"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={loadingReport}
              className="h-8 cursor-pointer text-xs"
            >
              <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", loadingReport && "animate-spin")} />
              Refresh
            </Button>
            {hasPermission("reports:export") && (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleExportCsv()}
                disabled={exportingCsv || loadingReport}
                className="h-8 cursor-pointer text-xs"
              >
                {exportingCsv ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                )}
                Export CSV
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      {loadingCatalog ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border/70 bg-card py-16 text-muted-foreground">
          <Loader2 className="mb-2 h-6 w-6 animate-spin text-primary" />
          <span className="text-xs">Loading reports catalog…</span>
        </div>
      ) : catalogError ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{catalogError}</span>
            </div>
            <Button size="sm" variant="outline" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </CardContent>
        </Card>
      ) : activeMeta?.key === "gst-filing" ? (
        <GstFilingView />
      ) : activeMeta ? (
        <ReportViewer
          meta={activeMeta}
          data={reportData}
          loading={loadingReport}
          error={reportError}
          viewMode={viewMode}
          preset={preset}
          selectedMonth={selectedMonth}
          customFromDate={customFromDate}
          customToDate={customToDate}
          search={search}
          statusFilter={statusFilter}
          granularity={granularity}
          segmentFilter={segmentFilter}
          itemNameFilter={itemNameFilter}
          customerTypeFilter={customerTypeFilter}
          paidToFilter={paidToFilter}
          page={page}
          limit={limit}
          onPresetChange={setPreset}
          onSelectedMonthChange={setSelectedMonth}
          onCustomFromDateChange={setCustomFromDate}
          onCustomToDateChange={setCustomToDate}
          onSearchChange={setSearch}
          onStatusChange={setStatusFilter}
          onGranularityChange={setGranularity}
          onSegmentChange={setSegmentFilter}
          onItemNameChange={setItemNameFilter}
          onCustomerTypeChange={setCustomerTypeFilter}
          onPaidToChange={setPaidToFilter}
          onPageChange={setPage}
          onLimitChange={setLimit}
          onRefresh={refresh}
        />
      ) : (
        <ReportsCatalogView
          catalog={catalog}
          pinnedKeys={pinnedKeys}
          onOpenReport={(key) => {
            setViewMode("table");
            openReport(key);
          }}
          onTogglePin={togglePin}
        />
      )}
    </AppShell>
  );
}
