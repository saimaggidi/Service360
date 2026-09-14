import { useState, useEffect, useCallback, useRef } from "react";
import {
  mastersService,
  masterRecordToRow,
  masterRowToApiInput,
  MASTER_KEY_TO_RESOURCE,
  type MasterRow,
} from "../services/masters.service";
import type { MasterAuditRecord, MasterCounts, MasterResourceKey } from "@/types/masters.types";
import { toast } from "sonner";

interface UseMastersOptions {
  page?: number;
  limit?: number;
  initialFallbackRows?: MasterRow[];
}

function cloneRows(rows?: MasterRow[]): MasterRow[] {
  if (!rows) return [];
  return rows.map((r) => ({
    ...r,
    meta: r.meta ? { ...r.meta } : undefined,
    mainAreas: r.mainAreas ? [...r.mainAreas] : undefined,
    images: r.images ? [...r.images] : undefined,
  }));
}

export function useMasters(activeMasterKey: string, options: UseMastersOptions = {}) {
  // Master-specific persistent cache to prevent cross-contamination
  const cacheRef = useRef<Record<string, MasterRow[]>>({});
  const countsCacheRef = useRef<Record<string, MasterCounts>>({});
  const activeKeyRef = useRef(activeMasterKey);
  activeKeyRef.current = activeMasterKey;

  // Initialize cache for current master key if not already cached
  if (!cacheRef.current[activeMasterKey] && options.initialFallbackRows) {
    cacheRef.current[activeMasterKey] = cloneRows(options.initialFallbackRows);
  }

  const [rows, setRows] = useState<MasterRow[]>(() => {
    return cacheRef.current[activeMasterKey] || cloneRows(options.initialFallbackRows) || [];
  });
  const [counts, setCounts] = useState<MasterCounts | null>(() => {
    const initialRows = cacheRef.current[activeMasterKey] || options.initialFallbackRows || [];
    return countsCacheRef.current[activeMasterKey] || mastersService.getCountsLocal(initialRows);
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(
    () => cacheRef.current[activeMasterKey]?.length || options.initialFallbackRows?.length || 0
  );
  const [page, setPage] = useState(options.page || 1);
  const [pageSize, setPageSize] = useState(options.limit || 10);
  const [searchQuery, setSearchQueryState] = useState("");

  const isApi = mastersService.isApiResource(activeMasterKey);
  const resourceKey = mastersService.getResourceKey(activeMasterKey);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync cache if options.initialFallbackRows changes and cache is still empty
  useEffect(() => {
    if (options.initialFallbackRows && !cacheRef.current[activeMasterKey]) {
      cacheRef.current[activeMasterKey] = cloneRows(options.initialFallbackRows);
    }
  }, [activeMasterKey, options.initialFallbackRows]);

  /**
   * Safe data loader with race condition guard, server sync, counts fetch, and local fallback
   */
  const loadData = useCallback(
    async (currentPage = page, query = searchQuery, signal?: AbortSignal) => {
      const currentMaster = activeMasterKey;

      if (!isApi || !resourceKey) {
        // Purely local master
        const cached = cacheRef.current[currentMaster] || cloneRows(options.initialFallbackRows) || [];
        const sortedLocal = [...cached].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        const computedCounts = mastersService.getCountsLocal(sortedLocal);

        if (activeKeyRef.current !== currentMaster) return;

        countsCacheRef.current[currentMaster] = computedCounts;
        setCounts(computedCounts);

        if (!query.trim()) {
          setRows(sortedLocal);
          setTotalElements(sortedLocal.length);
        } else {
          const q = query.toLowerCase();
          const filtered = sortedLocal.filter(
            (r) =>
              r.name.toLowerCase().includes(q) ||
              r.code.toLowerCase().includes(q) ||
              (r.description && r.description.toLowerCase().includes(q))
          );
          setRows(filtered);
          setTotalElements(filtered.length);
        }
        setTotalPages(1);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const [listResult, countsResult] = await Promise.allSettled([
          mastersService.list(
            resourceKey,
            {
              page: currentPage,
              limit: pageSize,
              search: query.trim() || undefined,
            },
            { signal }
          ),
          mastersService.getCounts(resourceKey, { signal }),
        ]);

        // Guard against race conditions if user switched tabs while in-flight
        if (activeKeyRef.current !== currentMaster) {
          return;
        }

        if (listResult.status === "rejected") {
          throw listResult.reason;
        }

        const result = listResult.value;
        const mappedRows = (result.data || []).map(masterRecordToRow);
        mappedRows.sort((a, b) => (a.order ?? 10) - (b.order ?? 10));

        // Process Counts from server
        let resolvedCounts: MasterCounts;
        if (countsResult.status === "fulfilled" && countsResult.value) {
          resolvedCounts = countsResult.value;
        } else {
          resolvedCounts = mastersService.getCountsLocal(mappedRows);
        }

        countsCacheRef.current[currentMaster] = resolvedCounts;
        setCounts(resolvedCounts);

        // Update cache and state
        cacheRef.current[currentMaster] = mappedRows;
        setRows(mappedRows);
        setTotalPages(result.totalPages || 1);
        setTotalElements(
          resolvedCounts.total !== undefined
            ? resolvedCounts.total
            : result.totalElements !== undefined
            ? result.totalElements
            : mappedRows.length
        );
      } catch (err: any) {
        // Ignore aborted requests
        if (err?.name === "AbortError" || signal?.aborted) {
          return;
        }

        if (activeKeyRef.current !== currentMaster) {
          return;
        }

        const message = err?.message || "Failed to load master records from API";
        setError(message);
        console.warn(`[MastersAPI] Resource ${resourceKey} fetch error, using isolated cache:`, err);

        // Fallback to isolated cache for current master
        const cached = cacheRef.current[currentMaster] || cloneRows(options.initialFallbackRows) || [];
        const sorted = [...cached].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        const fallbackCounts = mastersService.getCountsLocal(sorted);

        countsCacheRef.current[currentMaster] = fallbackCounts;
        setCounts(fallbackCounts);

        if (!query.trim()) {
          setRows(sorted);
          setTotalElements(sorted.length);
        } else {
          const q = query.toLowerCase();
          const filtered = sorted.filter(
            (r) =>
              r.name.toLowerCase().includes(q) ||
              r.code.toLowerCase().includes(q) ||
              (r.description && r.description.toLowerCase().includes(q))
          );
          setRows(filtered);
          setTotalElements(filtered.length);
        }
      } finally {
        if (activeKeyRef.current === currentMaster && !signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [activeMasterKey, isApi, resourceKey, page, pageSize, searchQuery, options.initialFallbackRows]
  );

  // Tab switch handler: Immediately reset state to the new master's isolated cache
  useEffect(() => {
    // 1. Abort any previous master's ongoing network request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // 2. Immediately isolate state to the current master
    const currentCached = cacheRef.current[activeMasterKey] || cloneRows(options.initialFallbackRows) || [];
    setRows(currentCached);
    setTotalElements(currentCached.length);
    setCounts(countsCacheRef.current[activeMasterKey] || mastersService.getCountsLocal(currentCached));
    setTotalPages(1);
    setPage(1);
    setSearchQueryState("");
    setError(null);
    setLoading(Boolean(isApi && resourceKey));

    // 3. Launch data load for new master
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timer = setTimeout(() => {
      loadData(1, "", controller.signal);
    }, 100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeMasterKey]);

  // Handle page or search query changes on the active master
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timer = setTimeout(() => {
      loadData(page, searchQuery, controller.signal);
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, pageSize, searchQuery, loadData]);

  /**
   * Set search query with automatic page reset to 1
   */
  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
    setPage(1);
  }, []);

  /**
   * Manual refresh trigger
   */
  const refresh = useCallback(() => {
    return loadData(page, searchQuery);
  }, [loadData, page, searchQuery]);

  /**
   * Creates a new master record
   */
  const createMaster = useCallback(
    async (
      data: Partial<MasterRow> & { mainAreas?: string[]; referencePerson?: string; referencePhone?: string }
    ): Promise<MasterRow> => {
      const currentMaster = activeMasterKey;

      if (!isApi || !resourceKey) {
        // Local creation
        const prefix = (currentMaster.slice(0, 3) || "GEN").toUpperCase();
        const order = data.order !== undefined && data.order !== null && !isNaN(Number(data.order)) ? Number(data.order) : 10;
        const newRow: MasterRow = {
          id: `${prefix}-${Date.now()}`,
          code: data.code || `${prefix}${String(Math.floor(100 + Math.random() * 900))}`,
          name: data.name || "Untitled",
          description: data.description || "—",
          order,
          color: data.color,
          isDefault: Boolean(data.isDefault),
          status: data.status || "Active",
          createdAt: new Date().toISOString().split("T")[0],
          updatedAt: new Date().toISOString().split("T")[0],
          meta: data.meta ? { ...data.meta } : {},
        };
        if (data.mainAreas) newRow.meta = { ...newRow.meta, mainAreas: data.mainAreas };
        if (data.referencePerson) newRow.meta = { ...newRow.meta, referencePerson: data.referencePerson };
        if (data.referencePhone) newRow.meta = { ...newRow.meta, referencePhone: data.referencePhone };

        const currentList = cacheRef.current[currentMaster] || [];
        const updated = [...currentList, newRow].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        cacheRef.current[currentMaster] = updated;

        if (activeKeyRef.current === currentMaster) {
          setRows(updated);
          setTotalElements(updated.length);
        }

        toast.success(`Created "${newRow.name}" successfully`);
        return newRow;
      }

      setLoading(true);
      try {
        const payload = masterRowToApiInput(resourceKey, data);
        delete payload.code; // Backend automatically generates code on creation

        const createdRecord = await mastersService.create(resourceKey, payload);
        const newRow = masterRecordToRow(createdRecord);

        // Update cache & state
        const currentList = cacheRef.current[currentMaster] || [];
        const updated = [...currentList, newRow].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        cacheRef.current[currentMaster] = updated;

        if (activeKeyRef.current === currentMaster) {
          setRows(updated);
          setTotalElements((prev) => prev + 1);
        }

        toast.success(`Created "${newRow.name}" successfully`);
        await loadData(1, searchQuery);
        return newRow;
      } catch (err: any) {
        const msg = err?.message || "Failed to create master record";
        toast.error(msg);
        throw err;
      } finally {
        if (activeKeyRef.current === currentMaster) {
          setLoading(false);
        }
      }
    },
    [activeMasterKey, isApi, resourceKey, loadData, searchQuery]
  );

  /**
   * Updates an existing master record with server sync & optimistic UI update
   */
  const updateMaster = useCallback(
    async (
      id: string,
      data: Partial<MasterRow> & { mainAreas?: string[]; referencePerson?: string; referencePhone?: string }
    ): Promise<MasterRow> => {
      const currentMaster = activeMasterKey;

      // Helper to update local cache
      const applyLocalUpdate = () => {
        const currentList = cacheRef.current[currentMaster] || rows;
        let updatedRow: MasterRow | undefined;
        const updatedList = currentList.map((r) => {
          if (r.id === id) {
            updatedRow = {
              ...r,
              ...data,
              meta: {
                ...r.meta,
                ...data.meta,
                ...(data.mainAreas ? { mainAreas: data.mainAreas } : {}),
                ...(data.referencePerson ? { referencePerson: data.referencePerson } : {}),
                ...(data.referencePhone ? { referencePhone: data.referencePhone } : {}),
              },
              updatedAt: new Date().toISOString().split("T")[0],
            };
            return updatedRow;
          }
          return r;
        });

        cacheRef.current[currentMaster] = updatedList;
        if (activeKeyRef.current === currentMaster) {
          setRows(updatedList);
        }
        return updatedRow || (data as MasterRow);
      };

      if (!isApi || !resourceKey) {
        // Purely local master update
        const updatedRow = applyLocalUpdate();
        toast.success(`Updated "${data.name || "entry"}" successfully`);
        return updatedRow;
      }

      // Check if id is a mock ID (e.g. "PCT-1", "LOC-1") vs server UUID
      const isMockId = !id || id.includes("-") && id.length < 15;

      setLoading(true);
      try {
        const payload = masterRowToApiInput(resourceKey, data);

        let updatedRecord;
        if (isMockId) {
          // Record was from initial mock rows, persist as new backend record
          delete payload.code;
          updatedRecord = await mastersService.create(resourceKey, payload);
        } else {
          try {
            updatedRecord = await mastersService.update(resourceKey, id, payload);
          } catch (updateErr: any) {
            // If server returned 404, fallback to creating it
            if (updateErr?.status === 404 || updateErr?.message?.includes("404")) {
              delete payload.code;
              updatedRecord = await mastersService.create(resourceKey, payload);
            } else {
              throw updateErr;
            }
          }
        }

        const updatedRow = masterRecordToRow(updatedRecord);
        toast.success(`Updated "${updatedRow.name}" successfully`);

        // Refresh data from server
        await loadData(page, searchQuery);
        return updatedRow;
      } catch (err: any) {
        // If API call fails (e.g. table not yet migrated on backend), update local cache so user's work is not lost
        const fallbackRow = applyLocalUpdate();
        const msg = err?.message || "Saved locally (server update pending)";
        toast.info(msg);
        return fallbackRow;
      } finally {
        if (activeKeyRef.current === currentMaster) {
          setLoading(false);
        }
      }
    },
    [activeMasterKey, isApi, resourceKey, loadData, page, searchQuery, rows]
  );

  /**
   * Soft-deletes a master record
   */
  const deleteMaster = useCallback(
    async (id: string, name?: string): Promise<boolean> => {
      const currentMaster = activeMasterKey;

      const applyLocalDelete = () => {
        const currentList = cacheRef.current[currentMaster] || rows;
        const filtered = currentList.filter((r) => r.id !== id);
        cacheRef.current[currentMaster] = filtered;
        if (activeKeyRef.current === currentMaster) {
          setRows(filtered);
          setTotalElements(filtered.length);
        }
      };

      if (!isApi || !resourceKey) {
        applyLocalDelete();
        toast.success(`Deleted "${name || "entry"}"`);
        return true;
      }

      const isMockId = !id || id.includes("-") && id.length < 15;
      if (isMockId) {
        applyLocalDelete();
        toast.success(`Deleted "${name || "entry"}" successfully`);
        return true;
      }

      setLoading(true);
      try {
        await mastersService.delete(resourceKey, id);
        toast.success(`Deleted "${name || "entry"}" successfully`);
        await loadData(page, searchQuery);
        return true;
      } catch (err: any) {
        applyLocalDelete();
        const msg = err?.message || "Deleted locally";
        toast.info(msg);
        return true;
      } finally {
        if (activeKeyRef.current === currentMaster) {
          setLoading(false);
        }
      }
    },
    [activeMasterKey, isApi, resourceKey, loadData, page, searchQuery, rows]
  );

  /**
   * Fetches audit history log for a record
   */
  const getAuditHistory = useCallback(
    async (id: string): Promise<MasterAuditRecord[]> => {
      if (!isApi || !resourceKey || !id) {
        return [];
      }
      try {
        return await mastersService.getAudit(resourceKey, id);
      } catch (err: any) {
        console.warn(`[MastersAPI] Failed to fetch audit for ${resourceKey}/${id}:`, err);
        return [];
      }
    },
    [isApi, resourceKey]
  );

  return {
    rows,
    setRows,
    counts,
    loading,
    error,
    isApi,
    resourceKey,
    totalPages,
    totalElements,
    page,
    setPage,
    pageSize,
    setPageSize,
    searchQuery,
    setSearchQuery,
    refresh,
    createMaster,
    updateMaster,
    deleteMaster,
    getAuditHistory,
  };
}

/**
 * Hook to fetch and aggregate counts for all registered master API resources
 */
export function useAllMasterCounts() {
  const [countsMap, setCountsMap] = useState<Record<string, MasterCounts>>({});
  const [loading, setLoading] = useState(false);

  const fetchAllCounts = useCallback(async () => {
    setLoading(true);
    const uniqueResources = Array.from(new Set(Object.values(MASTER_KEY_TO_RESOURCE)));
    const results: Record<string, MasterCounts> = {};

    await Promise.allSettled(
      uniqueResources.map(async (res) => {
        try {
          const c = await mastersService.getCounts(res);
          results[res] = c;
        } catch {
          // ignore individual unmapped/offline resources
        }
      })
    );

    setCountsMap(results);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllCounts();
  }, [fetchAllCounts]);

  return { countsMap, loading, refreshAllCounts: fetchAllCounts };
}
