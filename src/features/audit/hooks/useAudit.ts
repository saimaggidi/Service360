import { useCallback, useEffect, useRef, useState } from "react";
import {
  auditService,
  type AuditFilterOptionsDto,
  type AuditListParams,
  type AuditLogDto,
  type AuditOverviewDto,
} from "../services/audit.service";

export function useAudit(params: AuditListParams) {
  const [items, setItems] = useState<AuditLogDto[]>([]);
  const [overview, setOverview] = useState<AuditOverviewDto | null>(null);
  const [options, setOptions] = useState<AuditFilterOptionsDto>({
    modules: [],
    actions: [],
    actors: [],
  });
  const [page, setPage] = useState(params.page ?? 1);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const paramsKey = JSON.stringify(params);

  const fetchAll = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);

    try {
      const parsed: AuditListParams = JSON.parse(paramsKey);
      const [listRes, ovRes, optRes] = await Promise.all([
        auditService.list(parsed, ctrl.signal),
        auditService.getOverview(parsed, ctrl.signal).catch(() => null),
        auditService.getOptions(ctrl.signal).catch(() => null),
      ]);
      if (ctrl.signal.aborted) return;
      const listData = (listRes as unknown as { data?: typeof listRes })?.data ?? listRes;
      const ovData = (ovRes as unknown as { data?: typeof ovRes })?.data ?? ovRes;
      const optData = (optRes as unknown as { data?: typeof optRes })?.data ?? optRes;
      setItems(Array.isArray(listData?.items) ? listData.items : []);
      setPage(listData?.page ?? 1);
      setTotalElements(listData?.totalElements ?? 0);
      setTotalPages(listData?.totalPages ?? 1);
      if (ovData) setOverview(ovData);
      if (optData) {
        setOptions({
          modules: Array.isArray(optData.modules) ? optData.modules : [],
          actions: Array.isArray(optData.actions) ? optData.actions : [],
          actors: Array.isArray(optData.actors) ? optData.actors : [],
        });
      }
    } catch (err: unknown) {
      if (ctrl.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Failed to load audit logs");
      setItems([]);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, [paramsKey]);

  useEffect(() => {
    void fetchAll();
    return () => abortRef.current?.abort();
  }, [fetchAll]);

  return {
    items,
    overview,
    options,
    page,
    totalElements,
    totalPages,
    loading,
    error,
    refetch: fetchAll,
  };
}
