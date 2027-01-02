import { useCallback, useEffect, useRef, useState } from "react";
import { getActiveUser } from "@/lib/permissions";
import { serviceWorkQueueService } from "../services/service-work-queue.service";
import {
  DEFAULT_WORK_QUEUE_FILTERS,
  WORK_QUEUE_TABS,
  getAllowedViewsForTab,
  sanitizeFiltersForTab,
} from "../utils/work-queue";
import type {
  WorkQueueFilters,
  WorkQueueItemDto,
  WorkQueueSortBy,
  WorkQueueSummaryDto,
  WorkQueueTab,
  WorkQueueViewMode,
} from "@/types/service-work-queue.types";

const VALID_TABS = new Set<string>(WORK_QUEUE_TABS.map((t) => t.key));

function readInitialUrlTab(): WorkQueueTab | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("tab");
  return raw && VALID_TABS.has(raw) ? (raw as WorkQueueTab) : null;
}

function readInitialUrlFilters(): WorkQueueFilters {
  if (typeof window === "undefined") return DEFAULT_WORK_QUEUE_FILTERS;
  const sp = new URLSearchParams(window.location.search);
  const split = (key: string) =>
    (sp.get(key) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  return {
    ...DEFAULT_WORK_QUEUE_FILTERS,
    search: sp.get("search") ?? "",
    priority: split("priority"),
    technicianId: split("technicianId"),
    serviceType: split("serviceType"),
    productCategoryId: split("productCategoryId"),
    warrantyType: split("warrantyType"),
    datePreset: (sp.get("datePreset") as WorkQueueFilters["datePreset"]) || "all",
    fromDate: sp.get("fromDate") ?? "",
    toDate: sp.get("toDate") ?? "",
    area: sp.get("area") ?? "",
    dueWindow: (sp.get("dueWindow") as WorkQueueFilters["dueWindow"]) || "all",
    overdueAgeBucket:
      (sp.get("overdueAgeBucket") as WorkQueueFilters["overdueAgeBucket"]) || "all",
    paymentSubStatus:
      (sp.get("paymentSubStatus") as WorkQueueFilters["paymentSubStatus"]) || "all",
    paymentMode: sp.get("paymentMode") || "all",
    settlementDelayOverLimit: sp.get("settlementDelayOverLimit") === "true",
    settledFrom: sp.get("settledFrom") ?? "",
    settledTo: sp.get("settledTo") ?? "",
    receivedBy: sp.get("receivedBy") ?? "",
    cancelReason: sp.get("cancelReason") ?? "",
    cancelledBy: sp.get("cancelledBy") ?? "",
  };
}

export function useServiceWorkQueue() {
  const user = getActiveUser();
  const userKey = user?.id || user?.email || "default";
  const tabStorageKey = `service_wq_last_tab_${userKey}`;
  const viewsStorageKey = `service_wq_views_${userKey}`;

  const [tab, setTabState] = useState<WorkQueueTab>(() => {
    const urlTab = readInitialUrlTab();
    if (urlTab) return urlTab;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(tabStorageKey);
      if (saved && VALID_TABS.has(saved)) return saved as WorkQueueTab;
    }
    return "assigned";
  });

  const hasExplicitTabRef = useRef<boolean>(
    Boolean(
      readInitialUrlTab() ||
        (typeof window !== "undefined" && localStorage.getItem(tabStorageKey)),
    ),
  );

  const [viewByTab, setViewByTab] = useState<Partial<Record<WorkQueueTab, WorkQueueViewMode>>>(
    () => {
      if (typeof window === "undefined") return {};
      try {
        const raw = localStorage.getItem(viewsStorageKey);
        return raw ? (JSON.parse(raw) as Partial<Record<WorkQueueTab, WorkQueueViewMode>>) : {};
      } catch {
        return {};
      }
    },
  );

  const [filters, setFilters] = useState<WorkQueueFilters>(readInitialUrlFilters);
  const [debouncedFilters, setDebouncedFilters] = useState<WorkQueueFilters>(filters);
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(25);
  const [sortBy, setSortBy] = useState<WorkQueueSortBy>("default");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupByTechnician, setGroupByTechnician] = useState(false);

  const [summary, setSummary] = useState<WorkQueueSummaryDto | null>(null);
  const [items, setItems] = useState<WorkQueueItemDto[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowedViews = getAllowedViewsForTab(tab);
  const rawView = viewByTab[tab] ?? "list";
  const viewMode: WorkQueueViewMode = allowedViews.includes(rawView) ? rawView : "list";

  // Debounce text inputs (search, area, receivedBy, cancelReason, cancelledBy)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedFilters(filters);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [filters]);

  // Sync tab & filters to URL query params for shareable links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams();
    sp.set("tab", tab);
    if (filters.search.trim()) sp.set("search", filters.search.trim());
    if (filters.priority.length) sp.set("priority", filters.priority.join(","));
    if (filters.technicianId.length) sp.set("technicianId", filters.technicianId.join(","));
    if (filters.serviceType.length) sp.set("serviceType", filters.serviceType.join(","));
    if (filters.productCategoryId.length) sp.set("productCategoryId", filters.productCategoryId.join(","));
    if (filters.warrantyType.length) sp.set("warrantyType", filters.warrantyType.join(","));
    if (filters.datePreset !== "all") sp.set("datePreset", filters.datePreset);
    if (filters.fromDate) sp.set("fromDate", filters.fromDate);
    if (filters.toDate) sp.set("toDate", filters.toDate);
    if (filters.area.trim()) sp.set("area", filters.area.trim());
    if (filters.dueWindow !== "all") sp.set("dueWindow", filters.dueWindow);
    if (filters.overdueAgeBucket !== "all") sp.set("overdueAgeBucket", filters.overdueAgeBucket);
    if (filters.paymentSubStatus !== "all") sp.set("paymentSubStatus", filters.paymentSubStatus);
    if (filters.paymentMode !== "all") sp.set("paymentMode", filters.paymentMode);
    if (filters.settlementDelayOverLimit) sp.set("settlementDelayOverLimit", "true");
    if (filters.settledFrom) sp.set("settledFrom", filters.settledFrom);
    if (filters.settledTo) sp.set("settledTo", filters.settledTo);
    if (filters.receivedBy.trim()) sp.set("receivedBy", filters.receivedBy.trim());
    if (filters.cancelReason.trim()) sp.set("cancelReason", filters.cancelReason.trim());
    if (filters.cancelledBy.trim()) sp.set("cancelledBy", filters.cancelledBy.trim());

    const nextUrl = `${window.location.pathname}?${sp.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }, [tab, filters]);

  const setTab = useCallback(
    (nextTab: WorkQueueTab) => {
      hasExplicitTabRef.current = true;
      if (typeof window !== "undefined") {
        localStorage.setItem(tabStorageKey, nextTab);
      }
      setTabState(nextTab);
      setFilters((prev) => sanitizeFiltersForTab(prev, nextTab));
      setPage(1);
      setSortBy("default");
      setSelectedIds([]);
      if (nextTab !== "pending_payment") {
        setGroupByTechnician(false);
      }
    },
    [tabStorageKey],
  );

  const setViewMode = useCallback(
    (mode: WorkQueueViewMode) => {
      if (!getAllowedViewsForTab(tab).includes(mode)) return;
      setViewByTab((prev) => {
        const next = { ...prev, [tab]: mode };
        if (typeof window !== "undefined") {
          localStorage.setItem(viewsStorageKey, JSON.stringify(next));
        }
        return next;
      });
    },
    [tab, viewsStorageKey],
  );

  const loadSummary = useCallback(async () => {
    try {
      const sum = await serviceWorkQueueService.getSummary(2);
      setSummary(sum);
      if (!hasExplicitTabRef.current) {
        hasExplicitTabRef.current = true;
        const smartDefault: WorkQueueTab = sum.tabs.pendingList > 0 ? "pending_list" : "assigned";
        setTabState(smartDefault);
      }
    } catch {
      // List loader reports error state cleanly
    }
  }, []);

  const setLimit = useCallback((nextLimit: number) => {
    setLimitState(nextLimit);
    setPage(1);
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await serviceWorkQueueService.list({
        tab,
        page,
        limit,
        sortBy,
        sortOrder: sortBy === "default" ? undefined : sortOrder,
        filters: debouncedFilters,
      });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load service work queue";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [tab, page, limit, sortBy, sortOrder, debouncedFilters]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadSummary(), loadList()]);
  }, [loadSummary, loadList]);

  const toggleSort = useCallback(
    (col: WorkQueueSortBy) => {
      if (sortBy === col) {
        setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortBy(col);
        setSortOrder("asc");
      }
    },
    [sortBy],
  );

  const setSort = useCallback((col: WorkQueueSortBy, order: "asc" | "desc") => {
    setSortBy(col);
    setSortOrder(order);
    setPage(1);
  }, []);

  return {
    tab,
    setTab,
    viewMode,
    setViewMode,
    allowedViews,
    filters,
    setFilters,
    page,
    setPage,
    limit,
    setLimit,
    sortBy,
    sortOrder,
    toggleSort,
    setSort,
    selectedIds,
    setSelectedIds,
    groupByTechnician,
    setGroupByTechnician,
    summary,
    items,
    total,
    totalPages,
    loading,
    error,
    refreshAll,
  };
}
