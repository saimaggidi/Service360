import { useState, useEffect, useCallback, useRef } from "react";
import {
  mastersService,
  masterRecordToRow,
  masterRowToApiInput,
  MASTER_KEY_TO_RESOURCE,
  saveCatalogMetaOverride,
  type MasterRow,
} from "../services/masters.service";
import type { MasterAuditRecord, MasterCounts, MasterRecord, MasterResourceKey } from "@/types/masters.types";
import { toast } from "sonner";
import { invalidateMasterOptionCache } from "./useMasterOptions";
export { useMasterOptions } from "./useMasterOptions";
export type { MasterOptionItem } from "./useMasterOptions";

interface UseMastersOptions {
  page?: number;
  limit?: number;
  initialFallbackRows?: MasterRow[];
  fetchCounts?: boolean;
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

  const isApi = mastersService.isApiResource(activeMasterKey);
  const resourceKey = mastersService.getResourceKey(activeMasterKey);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Initialize cache for current master key if not already cached (purely local masters only)
  if (!cacheRef.current[activeMasterKey] && options.initialFallbackRows && !isApi) {
    cacheRef.current[activeMasterKey] = cloneRows(options.initialFallbackRows);
  }

  const [rows, setRows] = useState<MasterRow[]>(() => {
    if (cacheRef.current[activeMasterKey]) return cacheRef.current[activeMasterKey];
    if (!isApi) return cloneRows(options.initialFallbackRows) || [];
    return [];
  });
  const [counts, setCounts] = useState<MasterCounts | null>(() => {
    if (countsCacheRef.current[activeMasterKey]) return countsCacheRef.current[activeMasterKey];
    if (!isApi) {
      const initialRows = options.initialFallbackRows || [];
      return mastersService.getCountsLocal(initialRows);
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(() => {
    if (countsCacheRef.current[activeMasterKey]?.total !== undefined) {
      return countsCacheRef.current[activeMasterKey].total;
    }
    if (cacheRef.current[activeMasterKey]) return cacheRef.current[activeMasterKey].length;
    if (!isApi) return options.initialFallbackRows?.length || 0;
    return 0;
  });
  const [page, setPage] = useState(options.page || 1);
  const [pageSize, setPageSize] = useState(options.limit || 10);
  const [searchQuery, setSearchQueryState] = useState("");

  // Sync cache if options.initialFallbackRows changes for non-API master
  useEffect(() => {
    if (!isApi && options.initialFallbackRows && !cacheRef.current[activeMasterKey]) {
      cacheRef.current[activeMasterKey] = cloneRows(options.initialFallbackRows);
    }
  }, [activeMasterKey, options.initialFallbackRows, isApi]);

  const prevMasterRef = useRef(activeMasterKey);

  /**
   * Safe data loader with race condition guard, server sync, counts fetch, and local fallback
   */
  const loadData = useCallback(
    async (currentPage: number, query: string, signal?: AbortSignal) => {
      const currentMaster = activeKeyRef.current;
      const currentIsApi = mastersService.isApiResource(currentMaster);
      const currentResourceKey = mastersService.getResourceKey(currentMaster);

      if (!currentIsApi || !currentResourceKey) {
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
        const shouldFetchCounts = options.fetchCounts !== false;
        const [listResult, countsResult] = await Promise.allSettled([
          mastersService.list(
            currentResourceKey,
            {
              page: currentPage,
              limit: pageSize,
              search: query.trim() || undefined,
            },
            { signal }
          ),
          shouldFetchCounts
            ? mastersService.getCounts(currentResourceKey, { signal })
            : Promise.resolve(null),
        ]);

        // Guard against race conditions if user switched tabs while in-flight
        if (activeKeyRef.current !== currentMaster) {
          return;
        }

        if (listResult.status === "rejected") {
          throw listResult.reason;
        }

        const result = listResult.value;
        const mappedRows = (result.data || []).map((rec: MasterRecord) => masterRecordToRow(rec, currentResourceKey));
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
      } catch (err: unknown) {
        // Ignore aborted requests
        const isAbort = (err instanceof Error && err.name === "AbortError") || signal?.aborted;
        if (isAbort) {
          return;
        }

        if (activeKeyRef.current !== currentMaster) {
          return;
        }

        const message = err instanceof Error ? err.message : "Failed to load master records from API";
        setError(message);
        console.warn(`[MastersAPI] Resource ${currentResourceKey} fetch error, using isolated cache:`, err);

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
    [pageSize, options.initialFallbackRows]
  );

  // Unified data loading effect handling both tab switching and pagination/search changes cleanly
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const isTabSwitch = prevMasterRef.current !== activeMasterKey;

    if (isTabSwitch) {
      prevMasterRef.current = activeMasterKey;

      if (cacheRef.current[activeMasterKey]) {
        const currentCached = cacheRef.current[activeMasterKey];
        setRows(currentCached);
        setTotalElements(countsCacheRef.current[activeMasterKey]?.total ?? currentCached.length);
        setCounts(countsCacheRef.current[activeMasterKey] || mastersService.getCountsLocal(currentCached));
      } else if (!isApi) {
        const fallback = cloneRows(options.initialFallbackRows) || [];
        setRows(fallback);
        setTotalElements(fallback.length);
        setCounts(mastersService.getCountsLocal(fallback));
      } else {
        setRows([]);
        setTotalElements(0);
        setCounts(null);
      }

      setTotalPages(1);
      setPage(1);
      setSearchQueryState("");
      setError(null);
      setLoading(Boolean(isApi && resourceKey));

      loadData(1, "", controller.signal);

      return () => {
        controller.abort();
      };
    }

    // Debounce search query changes; execute page/pageSize changes immediately
    const delay = searchQuery ? 200 : 0;
    const timer = setTimeout(() => {
      loadData(page, searchQuery, controller.signal);
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeMasterKey, page, pageSize, searchQuery, isApi, resourceKey, loadData, options.initialFallbackRows]);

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
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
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
        invalidateMasterOptionCache(currentMaster);
        return newRow;
      }

      setLoading(true);
      try {
        const payload = masterRowToApiInput(resourceKey, data);
        delete payload.code; // Backend automatically generates code on creation

        const createdRecord = await mastersService.create(resourceKey, payload);
        const newRow = masterRecordToRow(createdRecord, resourceKey);

        if (data.meta) {
          newRow.meta = {
            ...data.meta,
            ...newRow.meta,
            ...(data.meta.image ? { image: data.meta.image } : {}),
            ...(data.meta.images ? { images: data.meta.images } : {}),
            ...(data.meta.spares ? { spares: data.meta.spares } : {}),
          };
        }
        const metaImages = Array.isArray(data.meta?.images) ? (data.meta.images as string[]) : undefined;
        if (data.images || metaImages) {
          newRow.images = data.images || metaImages;
        }
        if (newRow.id) {
          saveCatalogMetaOverride(newRow.id, {
            ...(data.meta || {}),
            image: newRow.meta?.image,
            images: newRow.images || newRow.meta?.images,
            spares: newRow.meta?.spares,
          });
        }

        // Update cache & state
        const currentList = cacheRef.current[currentMaster] || [];
        const updated = [...currentList, newRow].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        cacheRef.current[currentMaster] = updated;

        if (activeKeyRef.current === currentMaster) {
          setRows(updated);
          setTotalElements((prev) => prev + 1);
        }

        toast.success(`Created "${newRow.name}" successfully`);
        invalidateMasterOptionCache(resourceKey);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("masters-counts-dirty"));
        }
        await loadData(1, searchQuery);
        return newRow;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to create master record";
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
              updatedAt: new Date().toISOString(),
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
        invalidateMasterOptionCache(currentMaster);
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
          } catch (updateErr: unknown) {
            // If server returned 404, fallback to creating it
            const is404 = updateErr instanceof Error && (updateErr.message.includes("404") || (updateErr as { status?: number }).status === 404);
            if (is404) {
              delete payload.code;
              updatedRecord = await mastersService.create(resourceKey, payload);
            } else {
              throw updateErr;
            }
          }
        }

        const updatedRow = masterRecordToRow(updatedRecord, resourceKey);

        if (data.meta) {
          updatedRow.meta = {
            ...data.meta,
            ...updatedRow.meta,
            ...(data.meta.image ? { image: data.meta.image } : {}),
            ...(data.meta.images ? { images: data.meta.images } : {}),
            ...(data.meta.spares ? { spares: data.meta.spares } : {}),
          };
        }
        const metaImages = Array.isArray(data.meta?.images) ? (data.meta.images as string[]) : undefined;
        if (data.images || metaImages) {
          updatedRow.images = data.images || metaImages;
        }
        if (id) {
          saveCatalogMetaOverride(id, {
            ...(data.meta || {}),
            image: updatedRow.meta?.image,
            images: updatedRow.images || updatedRow.meta?.images,
            spares: updatedRow.meta?.spares,
          });
        }

        toast.success(`Updated "${updatedRow.name}" successfully`);
        invalidateMasterOptionCache(resourceKey);

        // Refresh data from server
        await loadData(page, searchQuery);
        return updatedRow;
      } catch (err: unknown) {
        // If API call fails (e.g. table not yet migrated on backend), update local cache so user's work is not lost
        const fallbackRow = applyLocalUpdate();
        const msg = err instanceof Error ? err.message : "Saved locally (server update pending)";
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
        invalidateMasterOptionCache(currentMaster);
        return true;
      }

      const isMockId = !id || id.includes("-") && id.length < 15;
      if (isMockId) {
        applyLocalDelete();
        toast.success(`Deleted "${name || "entry"}" successfully`);
        invalidateMasterOptionCache(resourceKey);
        return true;
      }

      setLoading(true);
      try {
        await mastersService.delete(resourceKey, id);
        toast.success(`Deleted "${name || "entry"}" successfully`);
        invalidateMasterOptionCache(resourceKey);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("masters-counts-dirty"));
        }
        await loadData(page, searchQuery);
        return true;
      } catch (err: unknown) {
        applyLocalDelete();
        const msg = err instanceof Error ? err.message : "Deleted locally";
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
      } catch (err: unknown) {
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
 * Hook to fetch and aggregate row counts for every master table via GET /api/masters/counts
 */
export function useAllMasterCounts() {
  const [countsMap, setCountsMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);

  const fetchAllCounts = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const data = await mastersService.getAllCounts({ forceRefresh });
      const map: Record<string, number> = {};
      data?.forEach(({ resource, tableName, count }) => {
        const val = Number(count) || 0;
        if (resource) map[resource] = val;
        if (tableName) map[tableName] = val;
      });
      setCountsMap(map);
    } catch (err) {
      console.warn("[MastersAPI] Failed to fetch /api/masters/counts:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllCounts(false);
    if (typeof window === "undefined") return;
    const onDirty = () => {
      void fetchAllCounts(true);
    };
    window.addEventListener("masters-counts-dirty", onDirty);
    return () => window.removeEventListener("masters-counts-dirty", onDirty);
  }, [fetchAllCounts]);

  const getCount = useCallback(
    (key: string, fallback = 0) =>
      countsMap[key] ?? countsMap[MASTER_KEY_TO_RESOURCE[key] ?? ""] ?? fallback,
    [countsMap]
  );

  const setCount = useCallback((key: string, count: number) => {
    setCountsMap((prev) => {
      const next = { ...prev, [key]: count };
      const res = MASTER_KEY_TO_RESOURCE[key];
      if (res) next[res] = count;
      return next;
    });
  }, []);

  return {
    countsMap,
    loading,
    getCount,
    setCount,
    refreshAllCounts: () => fetchAllCounts(true),
  };
}
