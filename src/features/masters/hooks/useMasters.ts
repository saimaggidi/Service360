import { useState, useEffect, useCallback, useRef } from "react";
import {
  mastersService,
  masterRecordToRow,
  masterRowToApiInput,
  type MasterRow,
} from "../services/masters.service";
import type { MasterAuditRecord, MasterResourceKey } from "@/types/masters.types";
import { toast } from "sonner";

interface UseMastersOptions {
  page?: number;
  limit?: number;
  initialFallbackRows?: MasterRow[];
}

export function useMasters(activeMasterKey: string, options: UseMastersOptions = {}) {
  const [rows, setRows] = useState<MasterRow[]>(options.initialFallbackRows || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(options.initialFallbackRows?.length || 0);
  const [page, setPage] = useState(options.page || 1);
  const [pageSize, setPageSize] = useState(options.limit || 10);
  const [searchQuery, setSearchQueryState] = useState("");

  const isApi = mastersService.isApiResource(activeMasterKey);
  const resourceKey = mastersService.getResourceKey(activeMasterKey);

  // References for safety & race condition prevention
  const activeKeyRef = useRef(activeMasterKey);
  activeKeyRef.current = activeMasterKey;

  const fallbackMapRef = useRef<Record<string, MasterRow[]>>({});
  const abortControllerRef = useRef<AbortController | null>(null);

  // Cache fallback rows per key if provided
  useEffect(() => {
    if (options.initialFallbackRows && !fallbackMapRef.current[activeMasterKey]) {
      fallbackMapRef.current[activeMasterKey] = options.initialFallbackRows;
    }
  }, [activeMasterKey, options.initialFallbackRows]);

  /**
   * Safe data loader with race condition guard and cancellation
   */
  const loadData = useCallback(
    async (currentPage = page, query = searchQuery, signal?: AbortSignal) => {
      const currentMaster = activeMasterKey;

      if (!isApi || !resourceKey) {
        // Purely local/mock master
        const localList = fallbackMapRef.current[currentMaster] || options.initialFallbackRows || [];
        const sortedLocal = [...localList].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        if (!query.trim()) {
          setRows(sortedLocal);
          setTotalElements(sortedLocal.length);
        } else {
          const q = query.toLowerCase();
          const filtered = sortedLocal.filter(
            (r) =>
              r.name.toLowerCase().includes(q) ||
              r.code.toLowerCase().includes(q) ||
              r.description.toLowerCase().includes(q)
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
        const result = await mastersService.list(
          resourceKey,
          {
            page: currentPage,
            limit: pageSize,
            search: query.trim() || undefined,
          },
          { signal }
        );

        // Guard against race conditions if user switched tabs while request was in-flight
        if (activeKeyRef.current !== currentMaster) {
          return;
        }

        const mappedRows = (result.data || []).map(masterRecordToRow);
        mappedRows.sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
        setRows(mappedRows);
        setTotalPages(result.totalPages || 1);
        setTotalElements(result.totalElements || mappedRows.length);
      } catch (err: any) {
        // Ignore aborted requests cleanly
        if (err?.name === "AbortError" || signal?.aborted) {
          return;
        }

        if (activeKeyRef.current !== currentMaster) {
          return;
        }

        const message = err?.message || "Failed to load master records from API";
        setError(message);
        console.warn(`[MastersAPI] Resource ${resourceKey} fetch error, falling back:`, err);

        // Fallback to local data if network/auth fails
        const localList = fallbackMapRef.current[currentMaster] || options.initialFallbackRows || [];
        setRows(localList);
        setTotalElements(localList.length);
      } finally {
        if (activeKeyRef.current === currentMaster && !signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [activeMasterKey, isApi, resourceKey, page, pageSize, searchQuery, options.initialFallbackRows]
  );

  // Trigger data fetch with automatic debouncing and request cancellation
  useEffect(() => {
    // Abort previous in-flight request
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
  }, [activeMasterKey, page, pageSize, searchQuery, loadData]);

  // Reset page and query when activeMasterKey changes
  useEffect(() => {
    setPage(1);
    setSearchQueryState("");
  }, [activeMasterKey]);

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
      if (!isApi || !resourceKey) {
        // Local creation
        const order = data.order !== undefined && data.order !== null && !isNaN(Number(data.order)) ? Number(data.order) : 10;
        const newRow: MasterRow = {
          id: `LOC-${Date.now()}`,
          code: data.code || `CD-${Date.now()}`,
          name: data.name || "Untitled",
          description: data.description || "—",
          order,
          color: data.color,
          isDefault: Boolean(data.isDefault),
          status: data.status || "Active",
          createdAt: new Date().toISOString().split("T")[0],
          updatedAt: new Date().toISOString().split("T")[0],
          meta: data.meta || {},
        };
        if (data.mainAreas) newRow.meta = { ...newRow.meta, mainAreas: data.mainAreas };
        if (data.referencePerson) newRow.meta = { ...newRow.meta, referencePerson: data.referencePerson };
        if (data.referencePhone) newRow.meta = { ...newRow.meta, referencePhone: data.referencePhone };

        setRows((prev) => {
          const updated = [...prev, newRow].sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
          fallbackMapRef.current[activeMasterKey] = updated;
          return updated;
        });
        setTotalElements((prev) => prev + 1);
        toast.success(`Created "${newRow.name}" successfully`);
        return newRow;
      }

      setLoading(true);
      try {
        const payload = masterRowToApiInput(data);
        const createdRecord = await mastersService.create(resourceKey, payload);
        const newRow = masterRecordToRow(createdRecord);
        toast.success(`Created "${newRow.name}" successfully`);
        await loadData(1, searchQuery);
        return newRow;
      } catch (err: any) {
        const msg = err?.message || "Failed to create master record";
        toast.error(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [activeMasterKey, isApi, resourceKey, loadData, searchQuery]
  );

  /**
   * Updates an existing master record with optimistic UI update
   */
  const updateMaster = useCallback(
    async (
      id: string,
      data: Partial<MasterRow> & { mainAreas?: string[]; referencePerson?: string; referencePhone?: string }
    ): Promise<MasterRow> => {
      if (!isApi || !resourceKey) {
        // Local update
        let updatedRow: MasterRow | undefined;
        setRows((prev) => {
          const updatedRows = prev.map((r) => {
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
          fallbackMapRef.current[activeMasterKey] = updatedRows;
          return updatedRows;
        });
        toast.success(`Updated "${data.name || "entry"}" successfully`);
        return updatedRow || (data as MasterRow);
      }

      // Optimistic update
      const previousRows = rows;
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...data, updatedAt: new Date().toISOString().split("T")[0] } : r))
      );

      setLoading(true);
      try {
        const payload = masterRowToApiInput(data);
        const updatedRecord = await mastersService.update(resourceKey, id, payload);
        const updatedRow = masterRecordToRow(updatedRecord);
        toast.success(`Updated "${updatedRow.name}" successfully`);
        await loadData(page, searchQuery);
        return updatedRow;
      } catch (err: any) {
        // Rollback on error
        setRows(previousRows);
        const msg = err?.message || "Failed to update master record";
        toast.error(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [activeMasterKey, isApi, resourceKey, loadData, page, searchQuery, rows]
  );

  /**
   * Soft-deletes a master record with optimistic UI rollback support
   */
  const deleteMaster = useCallback(
    async (id: string, name?: string): Promise<boolean> => {
      if (!isApi || !resourceKey) {
        // Local delete
        setRows((prev) => {
          const updatedRows = prev.filter((r) => r.id !== id);
          fallbackMapRef.current[activeMasterKey] = updatedRows;
          return updatedRows;
        });
        setTotalElements((prev) => Math.max(0, prev - 1));
        toast.success(`Deleted "${name || "entry"}"`);
        return true;
      }

      // Optimistic delete
      const previousRows = rows;
      setRows((prev) => prev.filter((r) => r.id !== id));
      setTotalElements((prev) => Math.max(0, prev - 1));

      setLoading(true);
      try {
        await mastersService.delete(resourceKey, id);
        toast.success(`Deleted "${name || "entry"}" successfully`);
        await loadData(page, searchQuery);
        return true;
      } catch (err: any) {
        // Rollback
        setRows(previousRows);
        setTotalElements(previousRows.length);
        const msg = err?.message || "Failed to delete master record";
        toast.error(msg);
        throw err;
      } finally {
        setLoading(false);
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
