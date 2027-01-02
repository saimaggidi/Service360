import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  resolveSalesPeriodBounds,
  type SalesPeriodPreset,
} from "@/features/sales/utils/sales-analytics";
import type {
  ReportCatalogItemDto,
  ReportGranularity,
  ReportKey,
  ReportResultDto,
} from "@/types/reports.types";
import { reportsService } from "../services/reports.service";

export type ReportPeriodPreset =
  | SalesPeriodPreset
  | "yesterday"
  | "last_month"
  | "month_pick"
  | "custom"
  | "all";

const PINNED_STORAGE_KEY = "service360_pinned_reports";

function getCurrentIstMonth(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

function getCurrentIstDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function resolveReportPeriodBounds(
  preset: ReportPeriodPreset,
  selectedMonth: string,
  customFromDate: string,
  customToDate: string,
) {
  if (preset === "all") {
    return {
      label: "All",
      fromSec: 0,
      toSec: Math.floor(new Date("2099-12-31T23:59:59+05:30").getTime() / 1000),
    };
  }
  if (preset === "yesterday") {
    const todayIso = getCurrentIstDate();
    const [y, m, d] = todayIso.split("-").map(Number);
    const prev = new Date(Date.UTC(y, m - 1, d - 1));
    const yIso = `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}-${String(prev.getUTCDate()).padStart(2, "0")}`;
    return {
      label: "Yesterday",
      fromSec: Math.floor(new Date(`${yIso}T00:00:00+05:30`).getTime() / 1000),
      toSec: Math.floor(new Date(`${yIso}T23:59:59+05:30`).getTime() / 1000),
    };
  }
  if (preset === "last_month") {
    const [yStr, mStr] = getCurrentIstMonth().split("-");
    const prevMonthEnd = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 0));
    const year = prevMonthEnd.getUTCFullYear();
    const month = prevMonthEnd.getUTCMonth() + 1;
    const lastDay = prevMonthEnd.getUTCDate();
    const startIso = `${year}-${String(month).padStart(2, "0")}-01`;
    const endIso = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return {
      label: "Last Month",
      fromSec: Math.floor(new Date(`${startIso}T00:00:00+05:30`).getTime() / 1000),
      toSec: Math.floor(new Date(`${endIso}T23:59:59+05:30`).getTime() / 1000),
    };
  }
  if (preset === "month_pick") {
    const [yStr, mStr] = (selectedMonth || getCurrentIstMonth()).split("-");
    const year = Number(yStr);
    const month = Number(mStr);
    if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const startIso = `${year}-${String(month).padStart(2, "0")}-01`;
      const endIso = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      return {
        label: startIso.slice(0, 7),
        fromSec: Math.floor(new Date(`${startIso}T00:00:00+05:30`).getTime() / 1000),
        toSec: Math.floor(new Date(`${endIso}T23:59:59+05:30`).getTime() / 1000),
      };
    }
    return resolveSalesPeriodBounds("month");
  }
  if (preset === "custom") {
    const fromIso = customFromDate || getCurrentIstDate();
    const toIso = customToDate && customToDate >= fromIso ? customToDate : fromIso;
    return {
      label: `${fromIso} → ${toIso}`,
      fromSec: Math.floor(new Date(`${fromIso}T00:00:00+05:30`).getTime() / 1000),
      toSec: Math.floor(new Date(`${toIso}T23:59:59+05:30`).getTime() / 1000),
    };
  }
  return resolveSalesPeriodBounds(preset);
}

function readPinnedKeys(): ReportKey[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReportKey[]) : [];
  } catch {
    return [];
  }
}

export function useReports(initialReportKey: ReportKey | null = null) {
  const [catalog, setCatalog] = useState<ReportCatalogItemDto[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [activeKey, setActiveKey] = useState<ReportKey | null>(initialReportKey);
  const [pinnedKeys, setPinnedKeys] = useState<ReportKey[]>(() => readPinnedKeys());

  const [preset, setPreset] = useState<ReportPeriodPreset>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentIstMonth());
  const [customFromDate, setCustomFromDate] = useState<string>(() => getCurrentIstDate());
  const [customToDate, setCustomToDate] = useState<string>(() => getCurrentIstDate());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [granularity, setGranularity] = useState<ReportGranularity>("detail");
  const [segmentFilter, setSegmentFilter] = useState("all");
  const [itemNameFilter, setItemNameFilter] = useState("all");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("all");
  const [paidToFilter, setPaidToFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [refreshTick, setRefreshTick] = useState(0);

  const [reportData, setReportData] = useState<ReportResultDto | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  const bounds = useMemo(
    () => resolveReportPeriodBounds(preset, selectedMonth, customFromDate, customToDate),
    [preset, selectedMonth, customFromDate, customToDate],
  );

  useEffect(() => {
    let isCancelled = false;
    const fetchCatalog = async () => {
      setLoadingCatalog(true);
      setCatalogError(null);
      try {
        const list = await reportsService.getCatalog();
        if (!isCancelled) {
          setCatalog(list);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setCatalogError(err instanceof Error ? err.message : "Failed to load reports catalog");
        }
      } finally {
        if (!isCancelled) setLoadingCatalog(false);
      }
    };
    void fetchCatalog();
    return () => {
      isCancelled = true;
    };
  }, []);

  const activeMeta = useMemo(
    () => catalog.find((c) => c.key === activeKey) ?? null,
    [catalog, activeKey],
  );

  useEffect(() => {
    if (!activeKey) {
      setReportData(null);
      return;
    }
    let isCancelled = false;
    const fetchReport = async () => {
      setLoadingReport(true);
      setReportError(null);
      try {
        const res = await reportsService.runReport(activeKey, {
          fromDate: activeMeta?.supportsDateRange === false ? undefined : bounds.fromSec,
          toDate: activeMeta?.supportsDateRange === false ? undefined : bounds.toSec,
          search: search.trim() || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          granularity: activeMeta?.supportsGranularity ? granularity : undefined,
          segment:
            activeMeta?.supportsSegmentFilter && segmentFilter !== "all"
              ? segmentFilter
              : undefined,
          itemName:
            activeMeta?.supportsItemFilter && itemNameFilter !== "all"
              ? itemNameFilter
              : undefined,
          customerType:
            activeMeta?.supportsCustomerTypeFilter && customerTypeFilter !== "all"
              ? customerTypeFilter
              : undefined,
          paidTo:
            activeMeta?.supportsPaidToFilter && paidToFilter !== "all"
              ? paidToFilter
              : undefined,
          page,
          limit,
        });
        if (!isCancelled) {
          setReportData(res);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setReportError(err instanceof Error ? err.message : "Failed to load report data");
        }
      } finally {
        if (!isCancelled) setLoadingReport(false);
      }
    };
    void fetchReport();
    return () => {
      isCancelled = true;
    };
  }, [
    activeKey,
    activeMeta?.supportsDateRange,
    activeMeta?.supportsGranularity,
    activeMeta?.supportsSegmentFilter,
    activeMeta?.supportsItemFilter,
    activeMeta?.supportsCustomerTypeFilter,
    activeMeta?.supportsPaidToFilter,
    bounds.fromSec,
    bounds.toSec,
    search,
    statusFilter,
    granularity,
    segmentFilter,
    itemNameFilter,
    customerTypeFilter,
    paidToFilter,
    page,
    limit,
    refreshTick,
  ]);

  const openReport = useCallback(
    (key: ReportKey) => {
      const targetMeta = catalog.find((c) => c.key === key);
      setActiveKey(key);
      setSearch("");
      setStatusFilter("all");
      setGranularity(targetMeta?.defaultGranularity ?? "detail");
      setSegmentFilter("all");
      setItemNameFilter("all");
      setCustomerTypeFilter("all");
      setPaidToFilter("all");
      setPage(1);
    },
    [catalog],
  );

  const closeReport = useCallback(() => {
    setActiveKey(null);
    setReportError(null);
  }, []);

  const togglePin = useCallback((key: ReportKey) => {
    setPinnedKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [key, ...prev];
      if (typeof window !== "undefined") {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const handleExportCsv = useCallback(async () => {
    if (!activeKey) return;
    setExportingCsv(true);
    try {
      await reportsService.downloadCsv(activeKey, {
        fromDate: activeMeta?.supportsDateRange === false ? undefined : bounds.fromSec,
        toDate: activeMeta?.supportsDateRange === false ? undefined : bounds.toSec,
        search: search.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        granularity: activeMeta?.supportsGranularity ? granularity : undefined,
        segment:
          activeMeta?.supportsSegmentFilter && segmentFilter !== "all"
            ? segmentFilter
            : undefined,
        itemName:
          activeMeta?.supportsItemFilter && itemNameFilter !== "all"
            ? itemNameFilter
            : undefined,
        customerType:
          activeMeta?.supportsCustomerTypeFilter && customerTypeFilter !== "all"
            ? customerTypeFilter
            : undefined,
        paidTo:
          activeMeta?.supportsPaidToFilter && paidToFilter !== "all"
            ? paidToFilter
            : undefined,
      });
      toast.success("Report CSV exported");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to export CSV");
    } finally {
      setExportingCsv(false);
    }
  }, [
    activeKey,
    activeMeta?.supportsDateRange,
    activeMeta?.supportsGranularity,
    activeMeta?.supportsSegmentFilter,
    activeMeta?.supportsItemFilter,
    activeMeta?.supportsCustomerTypeFilter,
    activeMeta?.supportsPaidToFilter,
    bounds.fromSec,
    bounds.toSec,
    search,
    statusFilter,
    granularity,
    segmentFilter,
    itemNameFilter,
    customerTypeFilter,
    paidToFilter,
  ]);

  return {
    catalog,
    loadingCatalog,
    catalogError,
    activeKey,
    activeMeta,
    pinnedKeys,
    preset,
    setPreset: (next: ReportPeriodPreset) => {
      setPreset(next);
      setPage(1);
    },
    selectedMonth,
    setSelectedMonth: (val: string) => {
      setSelectedMonth(val);
      setPage(1);
    },
    customFromDate,
    setCustomFromDate: (val: string) => {
      setCustomFromDate(val);
      setPage(1);
    },
    customToDate,
    setCustomToDate: (val: string) => {
      setCustomToDate(val);
      setPage(1);
    },
    bounds,
    search,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    statusFilter,
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    granularity,
    setGranularity: (val: ReportGranularity) => {
      setGranularity(val);
      setPage(1);
    },
    segmentFilter,
    setSegmentFilter: (val: string) => {
      setSegmentFilter(val);
      setItemNameFilter("all");
      setPaidToFilter("all");
      setPage(1);
    },
    itemNameFilter,
    setItemNameFilter: (val: string) => {
      setItemNameFilter(val);
      setPage(1);
    },
    customerTypeFilter,
    setCustomerTypeFilter: (val: string) => {
      setCustomerTypeFilter(val);
      setPage(1);
    },
    paidToFilter,
    setPaidToFilter: (val: string) => {
      setPaidToFilter(val);
      setPage(1);
    },
    page,
    setPage,
    limit,
    setLimit: (val: number) => {
      setLimit(val);
      setPage(1);
    },
    refresh: () => setRefreshTick((n) => n + 1),
    reportData,
    loadingReport,
    reportError,
    exportingCsv,
    openReport,
    closeReport,
    togglePin,
    handleExportCsv,
  };
}
