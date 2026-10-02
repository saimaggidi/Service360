import { useState, useEffect, useCallback, useRef } from "react";
import { leadService } from "../services/lead.service";
import { mastersService } from "@/features/masters/services/masters.service";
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
  isDefault?: boolean;
}

export function useLeads(initialParams?: LeadQueryParams) {
  const [leads, setLeads] = useState<LeadApiItem[]>([]);
  const [stats, setStats] = useState<LeadStatsApiResponse | null>(null);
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

  // Master Lookup Options (Sources, Statuses, Products) - Lazy loaded on demand
  const [sources, setSources] = useState<MasterLookupItem[]>([]);
  const [statuses, setStatuses] = useState<MasterLookupItem[]>([]);
  const [products, setProducts] = useState<MasterLookupItem[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const mastersLoadedRef = useRef(false);

  // In-flight abort controller
  const abortControllerRef = useRef<AbortController | null>(null);

  // 1. Fetch Masters on demand (when Add Lead button or filters are opened)
  const loadMasters = useCallback(async (force = false) => {
    if (mastersLoadedRef.current && !force) return;
    try {
      setLoadingMasters(true);
      const [sourcesRes, statusesRes, productsRes] = await Promise.allSettled([
        mastersService.list("lead-sources", { limit: 100, isActive: true }),
        mastersService.list("lead-statuses", { limit: 100, isActive: true }),
        mastersService.list("products", { limit: 100, isActive: true }),
      ]);

      const parseMasterRecords = (value: unknown): Array<Record<string, unknown>> => {
        if (Array.isArray(value)) return value as Array<Record<string, unknown>>;
        if (value && typeof value === "object" && "data" in value && Array.isArray((value as { data: unknown[] }).data)) {
          return (value as { data: Array<Record<string, unknown>> }).data;
        }
        return [];
      };

      if (sourcesRes.status === "fulfilled") {
        const raw = parseMasterRecords(sourcesRes.value);
        const mapped = raw.map((r) => ({
          id: String(r.leadSourceId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || r.sourceName || r.leadSourceName || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          color: typeof r.color === "string" ? r.color : undefined,
          isDefault: Boolean(
            r.isDefault === true ||
            r.isDefault === "true" ||
            r.isDefault === 1 ||
            r.is_default === true ||
            r.is_default === "true" ||
            r.is_default === 1 ||
            r.default === true ||
            r.default === "true" ||
            r.default === 1
          ),
        }));
        if (mapped.length > 0) setSources(mapped);
      }

      if (statusesRes.status === "fulfilled") {
        const raw = parseMasterRecords(statusesRes.value);
        const mapped = raw.map((r) => ({
          id: String(r.leadStatusId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || r.statusName || r.leadStatusName || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          color:
            typeof r.color === "string"
              ? r.color
              : r.code === "CONV"
              ? "#10B981"
              : r.code === "LOST"
              ? "#EF4444"
              : "#3B82F6",
          isDefault: Boolean(
            r.isDefault === true ||
            r.isDefault === "true" ||
            r.isDefault === 1 ||
            r.is_default === true ||
            r.is_default === "true" ||
            r.is_default === 1 ||
            r.default === true ||
            r.default === "true" ||
            r.default === 1
          ),
        }));
        if (mapped.length > 0) setStatuses(mapped);
      }

      if (productsRes.status === "fulfilled") {
        const raw = parseMasterRecords(productsRes.value);
        const mapped = raw.map((r) => ({
          id: String(r.productId || r.id || r._id || r.code || r.name || ""),
          name: String(r.name || r.productName || r.code || ""),
          code: typeof r.code === "string" ? r.code : undefined,
          mrp: Number(r.mrp || r.price || r.sellPrice || 24000),
          price: Number(r.sellPrice || r.price || 24000),
        }));
        if (mapped.length > 0) setProducts(mapped);
      }
      mastersLoadedRef.current = true;
    } catch (err: unknown) {
      console.warn("[useLeads] Failed to load masters on demand:", err);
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

      // Convert date filters to timestamps
      let fromFollowUpDate: number | undefined;
      let toFollowUpDate: number | undefined;

      if (datePreset === "today") {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        fromFollowUpDate = start.getTime();
        toFollowUpDate = end.getTime();
      } else if (datePreset === "yesterday") {
        const start = new Date();
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setDate(end.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        fromFollowUpDate = start.getTime();
        toFollowUpDate = end.getTime();
      } else if (datePreset === "last_7") {
        const start = new Date();
        start.setDate(start.getDate() - 7);
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        fromFollowUpDate = start.getTime();
        toFollowUpDate = end.getTime();
      } else if (datePreset === "custom") {
        if (startDate) {
          fromFollowUpDate = new Date(startDate).setHours(0, 0, 0, 0);
        }
        if (endDate) {
          toFollowUpDate = new Date(endDate).setHours(23, 59, 59, 999);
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
              fromFollowUpDate,
              toFollowUpDate,
            },
            { signal: controller.signal }
          ),
          leadService.getStats({ signal: controller.signal }),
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
          setStats(statsRes.value);
        } else if (statsRes.reason?.name !== "AbortError") {
          console.warn("[useLeads] Error fetching lead stats:", statsRes.reason);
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
    [page, pageSize, search, statusFilter, sourceFilter, productFilter, datePreset, startDate, endDate]
  );

  // Debounce search/filter query
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads();
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchLeads]);

  // Preload masters on hook initialization for filters, drawers, and funnel
  useEffect(() => {
    loadMasters();
  }, [loadMasters]);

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
      const saved = localStorage.getItem("service360_cached_leads");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const updated = parsed.map((item: unknown) => {
            if (item && typeof item === "object" && "id" in item && (item as { id: string }).id === leadId) {
              return {
                ...(item as Record<string, unknown>),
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
          localStorage.setItem("service360_cached_leads", JSON.stringify(updated));
        }
      }

      const leadsList = localStorage.getItem("leads_list");
      if (leadsList) {
        const parsed: unknown = JSON.parse(leadsList);
        if (Array.isArray(parsed)) {
          const updated = parsed.map((item: unknown) => {
            if (item && typeof item === "object" && "id" in item && (item as { id: string }).id === leadId) {
              return {
                ...(item as Record<string, unknown>),
                leadStatusId: newStatus.id,
                status: newStatus.name,
              };
            }
            return item;
          });
          localStorage.setItem("leads_list", JSON.stringify(updated));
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
    stats,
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
    sources,
    statuses,
    products,
    defaultSource: sources.find((s) => s.isDefault) || sources[0] || null,
    defaultStatus: statuses.find((st) => st.isDefault) || statuses[0] || null,
    loadingMasters,
    loadMasters,
    refetch: () => fetchLeads(true),
    createLead: handleCreateLead,
    deleteLead: handleDeleteLead,
    updateLeadStatus: handleUpdateLeadStatus,
  };
}
