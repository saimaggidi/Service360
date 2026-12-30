import { useState, useEffect, useCallback, useRef } from "react";
import { leadService } from "../services/lead.service";
import { mastersService } from "@/features/masters/services/masters.service";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import type { MasterOptionItem } from "@/types/masters.types";
import type {
  LeadApiItem,
  LeadStatsApiResponse,
  CreateLeadInput,
  LeadQueryParams,
} from "@/types/lead.types";
import { toast } from "sonner";

export interface MasterLookupItem {
  id: string;
  name: string;
  code?: string;
  color?: string;
  price?: number;
  mrp?: number;
  stock?: number;
  negativeStockAllowed?: boolean;
  isDefault?: boolean;
}

export function useLeads(initialParams?: LeadQueryParams) {
  const [leads, setLeads] = useState<LeadApiItem[]>([]);
  const [overview, setOverview] = useState<{
    totalLeads: number;
    quotationShared: number;
    missedFollowUps: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [page, setPage] = useState(
    initialParams?.page ?? (initialParams?.pageOffset !== undefined ? initialParams.pageOffset + 1 : 1)
  );
  const [pageSize, setPageSize] = useState(
    initialParams?.limit ?? initialParams?.pageSize ?? 10
  );
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Filter states
  const [search, setSearch] = useState(initialParams?.search ?? "");
  const [statusFilter, setStatusFilter] = useState(initialParams?.statusId ?? "all");
  const [sourceFilter, setSourceFilter] = useState(initialParams?.sourceId ?? "all");
  const [productFilter, setProductFilter] = useState(initialParams?.productId ?? "all");
  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState<string | null>(initialParams?.sortBy ?? null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(initialParams?.sortOrder ?? null);

  // Master Lookup Options (Sources, Statuses, Products) - Lazy loaded on demand
  const [sources, setSources] = useState<MasterLookupItem[]>([]);
  const [statuses, setStatuses] = useState<MasterLookupItem[]>([]);
  const [products, setProducts] = useState<MasterLookupItem[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const mastersLoadedRef = useRef(false);

  // In-flight abort controller
  const abortControllerRef = useRef<AbortController | null>(null);

  const extractOptionRecords = (
    res: MasterOptionItem[] | { data?: MasterOptionItem[] } | unknown
  ): MasterOptionItem[] => {
    if (Array.isArray(res)) return res as MasterOptionItem[];
    if (res && typeof res === "object" && "data" in res && Array.isArray((res as { data?: unknown }).data)) {
      return (res as { data: MasterOptionItem[] }).data;
    }
    return [];
  };

  const mapStatusRecords = (records: MasterOptionItem[]): MasterLookupItem[] => {
    return records.map((r) => ({
      id: String(r.leadStatusId || r.id || r._id || r.code || r.name || ""),
      name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
      code: typeof r.code === "string" ? r.code : undefined,
      color:
        typeof r.color === "string"
          ? r.color
          : r.code === "CONV"
            ? "#10B981"
            : r.code === "LOST"
              ? "#EF4444"
              : "#3B82F6",
      isDefault: Boolean(r.isDefault),
    }));
  };

  const statusesLoadedRef = useRef(false);
  const filterOptionsLoadedRef = useRef(false);
  const [loadingFilterOptions, setLoadingFilterOptions] = useState(false);

  // Fetch Lead Statuses on demand via GET /api/masters/lead-statuses/options
  const loadLeadStatuses = useCallback(async (force = false) => {
    if (statusesLoadedRef.current && !force) return;
    try {
      const res = await mastersService.getOptions("lead-statuses");
      const raw = extractOptionRecords(res);
      const mapped = mapStatusRecords(raw);
      if (mapped.length > 0) {
        setStatuses(mapped);
        statusesLoadedRef.current = true;
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("[useLeads] Failed to load lead-statuses options:", message);
    }
  }, []);

  // 1. Fetch ONLY lead-statuses options when clicking on leads menu (on mount)
  // Lightweight options API for pipeline stages and status badges
  useEffect(() => {
    loadLeadStatuses();
  }, [loadLeadStatuses]);

  // Fetch filter options on demand via GET /api/masters/{resource}/options
  // Only called when the user opens the filter panel (fetches lead-sources options)
  const loadFilterOptions = useCallback(async (force = false) => {
    if (filterOptionsLoadedRef.current && !force) return;
    try {
      setLoadingFilterOptions(true);
      const promises: [Promise<MasterOptionItem[]>, Promise<MasterOptionItem[]>, Promise<MasterOptionItem[]>?] = [
        mastersService.getOptions("lead-sources"),
        mastersService.getOptions("products"),
        !statusesLoadedRef.current ? mastersService.getOptions("lead-statuses") : undefined,
      ];

      const [sourcesRes, productsRes, statusesRes] = await Promise.allSettled(
        promises.filter(Boolean) as Promise<MasterOptionItem[]>[]
      );

      if (sourcesRes && sourcesRes.status === "fulfilled") {
        const raw = extractOptionRecords(sourcesRes.value);
        const mapped: MasterLookupItem[] = raw.map((r) => ({
          id: String(r.leadSourceId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          color: typeof r.color === "string" ? r.color : undefined,
          isDefault: Boolean(r.isDefault),
        }));
        if (mapped.length > 0) {
          setSources(mapped);
        }
      }

      if (productsRes && productsRes.status === "fulfilled") {
        const raw = extractOptionRecords(productsRes.value);
        const mapped: MasterLookupItem[] = raw.map((r) => ({
          id: String(r.productId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || r.productName || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : (typeof r.sku === "string" ? r.sku : undefined),
          mrp: Number(r.mrp || r.price || r.sellPrice || r.rate || 0),
          price: Number(r.sellPrice || r.price || r.mrp || r.rate || 0),
          stock: r.stock !== undefined && r.stock !== null && !Number.isNaN(Number(r.stock)) ? Number(r.stock) : undefined,
          negativeStockAllowed: Boolean((r as { negativeStockAllowed?: boolean }).negativeStockAllowed),
        }));
        if (mapped.length > 0) {
          setProducts(mapped);
        }
      }

      if (statusesRes && statusesRes.status === "fulfilled") {
        const raw = extractOptionRecords(statusesRes.value);
        const mapped = mapStatusRecords(raw);
        if (mapped.length > 0) {
          setStatuses(mapped);
          statusesLoadedRef.current = true;
        }
      }

      filterOptionsLoadedRef.current = true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("[useLeads] Failed to load filter options on demand:", message);
    } finally {
      setLoadingFilterOptions(false);
    }
  }, []);

  // 2. Fetch all Masters on demand (lead-sources & products are only fetched when clicking "Add Lead", opening Filters, or Bulk Upload)
  const loadMasters = useCallback(async (force = false) => {
    if (mastersLoadedRef.current && !force) return;
    try {
      setLoadingMasters(true);
      const promises: [Promise<MasterOptionItem[]>, Promise<MasterOptionItem[]>, Promise<MasterOptionItem[]>?] = [
        mastersService.getOptions("lead-sources"),
        mastersService.getOptions("products"),
        !statusesLoadedRef.current
          ? mastersService.getOptions("lead-statuses")
          : undefined,
      ];

      const [sourcesRes, productsRes, statusesRes] = await Promise.allSettled(
        promises.filter(Boolean) as Promise<MasterOptionItem[]>[]
      );

      if (sourcesRes && sourcesRes.status === "fulfilled") {
        const raw = extractOptionRecords(sourcesRes.value as MasterOptionItem[]);
        const mapped = raw.map((r) => ({
          id: String(r.leadSourceId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          color: typeof r.color === "string" ? r.color : undefined,
          isDefault: Boolean(r.isDefault),
        }));
        if (mapped.length > 0) setSources(mapped);
      }

      if (productsRes && productsRes.status === "fulfilled") {
        const raw = extractOptionRecords(productsRes.value as MasterOptionItem[]);
        const mapped = raw.map((r) => ({
          id: String(r.productId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || r.productName || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code || ""),
          code: typeof r.code === "string" ? r.code : (typeof r.sku === "string" ? r.sku : undefined),
          mrp: Number(r.mrp || r.price || r.sellPrice || r.rate || 0),
          price: Number(r.sellPrice || r.price || r.mrp || r.rate || 0),
          stock: r.stock !== undefined && r.stock !== null && !Number.isNaN(Number(r.stock)) ? Number(r.stock) : undefined,
          negativeStockAllowed: Boolean((r as { negativeStockAllowed?: boolean }).negativeStockAllowed),
        }));
        if (mapped.length > 0) setProducts(mapped);
      }

      if (statusesRes && statusesRes.status === "fulfilled") {
        const raw = extractOptionRecords(statusesRes.value as MasterOptionItem[]);
        const mapped = mapStatusRecords(raw);
        if (mapped.length > 0) {
          setStatuses(mapped);
          statusesLoadedRef.current = true;
        }
      }
      mastersLoadedRef.current = true;
      filterOptionsLoadedRef.current = true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("[useLeads] Failed to load masters on demand:", message);
    } finally {
      setLoadingMasters(false);
    }
  }, []);

  // 2. Fetch Leads from GET /api/leads
  const fetchLeads = useCallback(
    async (isManualRefresh = false) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      // Convert date filters to Unix seconds (backend expects followUpFrom <= ts < followUpTo)
      let followUpFrom: number | undefined;
      let followUpTo: number | undefined;

      if (datePreset === "today") {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        followUpFrom = Math.floor(start.getTime() / 1000);
        followUpTo = Math.floor(end.getTime() / 1000);
      } else if (datePreset === "yesterday") {
        const start = new Date();
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        followUpFrom = Math.floor(start.getTime() / 1000);
        followUpTo = Math.floor(end.getTime() / 1000);
      } else if (datePreset === "last_7") {
        const start = new Date();
        start.setDate(start.getDate() - 7);
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(0, 0, 0, 0);
        end.setDate(end.getDate() + 1);
        followUpFrom = Math.floor(start.getTime() / 1000);
        followUpTo = Math.floor(end.getTime() / 1000);
      } else if (datePreset === "custom") {
        const parseLocalDateStart = (dateStr: string): Date => {
          const [y, m, d] = dateStr.split("-").map(Number);
          return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
        };
        if (startDate) {
          followUpFrom = Math.floor(parseLocalDateStart(startDate).getTime() / 1000);
        }
        if (endDate) {
          const e = parseLocalDateStart(endDate);
          e.setDate(e.getDate() + 1);
          followUpTo = Math.floor(e.getTime() / 1000);
        }
      }

      try {
        const [leadsRes, statsRes] = await Promise.allSettled([
          leadService.getLeads(
            {
              page,
              limit: pageSize,
              search: search.trim() || undefined,
              statusId: statusFilter !== "all" ? statusFilter : undefined,
              sourceId: sourceFilter !== "all" ? sourceFilter : undefined,
              productId: productFilter !== "all" ? productFilter : undefined,
              followUpFrom,
              followUpTo,
              sortBy: sortBy ?? undefined,
              sortOrder: sortOrder ?? undefined,
            },
            { signal: controller.signal }
          ),
          leadService.getOverview({ signal: controller.signal }),
        ]);

        if (leadsRes.status === "fulfilled") {
          const res = leadsRes.value;
          setLeads(res.data || []);
          setTotalElements(res.totalElements ?? (res.data ? res.data.length : 0));
          setTotalPages(Math.max(1, res.totalPages ?? Math.ceil(((res.totalElements || res.data.length) / pageSize))));
        } else if (leadsRes.reason?.name !== "AbortError") {
          const message = leadsRes.reason?.message || "Failed to load leads from server";
          setError(message);
          console.error("[useLeads] Error fetching leads:", leadsRes.reason);
        }

        if (statsRes.status === "fulfilled") {
          setOverview(statsRes.value);
        } else if (statsRes.reason?.name !== "AbortError") {
          console.warn("[useLeads] Error fetching lead overview:", statsRes.reason);
        }
      } catch (err: unknown) {
        const errorObj = err instanceof Error ? err : new Error(String(err));
        if (errorObj.name !== "AbortError") {
          const message = errorObj.message || "Failed to load leads from server";
          setError(message);
          console.error("[useLeads] Error fetching leads:", err);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, pageSize, search, statusFilter, sourceFilter, productFilter, datePreset, startDate, endDate, sortBy, sortOrder]
  );

  // Debounce search/filter query
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads();
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchLeads]);


  // 3. Create Lead via POST /api/leads
  const handleCreateLead = async (input: CreateLeadInput): Promise<LeadApiItem> => {
    try {
      const created = await leadService.createLead(input);
      toast.success("Lead created successfully!");
      // Refetch page
      fetchLeads(true);
      return created;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create lead";
      toast.error(message);
      throw err;
    }
  };

  // 4. Delete Lead
  const handleDeleteLead = async (id: string) => {
    try {
      await leadService.deleteLead(id);
      toast.success("Lead removed successfully");
      fetchLeads(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete lead";
      toast.error(message);
      throw err;
    }
  };

  // 5. Update Lead Status (optimistic for Drag & Drop Funnel and fast interactions)
  const handleUpdateLeadStatus = async (
    leadId: string,
    newStatus: MasterLookupItem
  ): Promise<boolean> => {
    // 1. Optimistic state update
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
            ...l,
            leadStatusId: newStatus.id,
            status: {
              id: newStatus.id,
              name: newStatus.name,
              code: newStatus.code,
              color: newStatus.color,
            },
          }
          : l
      )
    );

    // 2. Sync local caches without blocking
    try {
      const cachedLeadsKey = getOrgScopedStorageKey("cached_leads");
      const saved = cachedLeadsKey ? localStorage.getItem(cachedLeadsKey) : null;
      if (saved && cachedLeadsKey) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const updated = (parsed as LeadApiItem[]).map((item) => {
            if (item && item.id === leadId) {
              return {
                ...item,
                leadStatusId: newStatus.id,
                status: {
                  id: newStatus.id,
                  name: newStatus.name,
                  code: newStatus.code,
                  color: newStatus.color,
                },
              };
            }
            return item;
          });
          localStorage.setItem(cachedLeadsKey, JSON.stringify(updated));
        }
      }

      const leadsListKey = getOrgScopedStorageKey("leads_list");
      const leadsList = leadsListKey ? localStorage.getItem(leadsListKey) : null;
      if (leadsList && leadsListKey) {
        const parsed = JSON.parse(leadsList);
        if (Array.isArray(parsed)) {
          const updated = (parsed as LeadApiItem[]).map((item) => {
            if (item && item.id === leadId) {
              return {
                ...item,
                leadStatusId: newStatus.id,
                status: {
                  id: newStatus.id,
                  name: newStatus.name,
                  code: newStatus.code,
                  color: newStatus.color,
                },
              };
            }
            return item;
          });
          localStorage.setItem(leadsListKey, JSON.stringify(updated));
        }
      }
    } catch {
      // ignore local cache error
    }

    // 3. Dispatch backend status change
    try {
      await leadService.changeStatus(leadId, newStatus.id);
      return true;
    } catch (err: unknown) {
      console.warn("[useLeads] Backend status change sync notice:", err);
      // Rollback to server state
      fetchLeads(true);
      const message = err instanceof Error ? err.message : "Failed to sync status change with server";
      toast.error(message);
      return false;
    }
  };

  return {
    leads,
    setLeads,
    overview,
    loading,
    refreshing,
    error,
    page,
    setPage,
    pageSize,
    setPageSize,
    limit: pageSize,
    setLimit: setPageSize,
    totalPages,
    totalElements,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    sourceFilter,
    setSourceFilter,
    productFilter,
    setProductFilter,
    datePreset,
    setDatePreset,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    sources,
    statuses,
    products,
    defaultSource: sources.find((s) => s.isDefault) || sources[0] || null,
    defaultStatus: statuses.find((st) => st.isDefault) || statuses[0] || null,
    loadingMasters,
    loadingFilterOptions,
    loadLeadStatuses,
    loadFilterOptions,
    loadMasters,
    refetch: () => fetchLeads(true),
    createLead: handleCreateLead,
    deleteLead: handleDeleteLead,
    updateLeadStatus: handleUpdateLeadStatus,
  };
}
