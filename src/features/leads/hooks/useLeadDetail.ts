import { useState, useEffect, useCallback, useRef } from "react";
import { leadService } from "../services/lead.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type {
  LeadDetailApiResponse,
  CreateLeadInput,
  LeadProductDetail,
  LeadLogItem,
  LeadFollowUpItem,
  AddLeadProductInput,
  ScheduleFollowUpInput,
  RescheduleFollowUpInput,
  FollowUpOutcomeInput,
  AddLeadNoteInput,
  LeadLogsQueryParams,
  CreateValueAdjustmentInput,
} from "@/types/lead.types";
import type { MasterRecord, MasterListResult, MasterOptionItem } from "@/types/masters.types";
import { toast } from "sonner";

export interface MasterLookupItem {
  id: string;
  name: string;
  code?: string;
  color?: string;
  price?: number;
  mrp?: number;
}

export interface RawLeadProductItem {
  id?: string;
  productId?: string;
  productName?: string;
  name?: string;
  productCode?: string;
  code?: string;
  quantity?: number;
  unitMrp?: number;
  price?: number;
  lineMrp?: number;
}

function extractItems(res: MasterListResult | MasterRecord[] | null | undefined): MasterRecord[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

function extractOptionRecords(
  res: MasterOptionItem[] | { data?: MasterOptionItem[] } | null | undefined
): MasterOptionItem[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if ("data" in res && Array.isArray(res.data)) return res.data;
  return [];
}

function normalizeLead(
  raw: Partial<LeadDetailApiResponse> | null | undefined,
  allProducts: MasterLookupItem[] = [],
  allStatuses: MasterLookupItem[] = [],
  allSources: MasterLookupItem[] = []
): LeadDetailApiResponse {
  if (!raw || typeof raw !== "object") return {} as LeadDetailApiResponse;

  // 1. Normalize status
  let statusObj = raw.status;
  if (!statusObj || typeof statusObj === "string" || !statusObj.name) {
    const rawStatusId =
      raw.leadStatusId ||
      (typeof raw.status === "string" ? raw.status : raw.status && typeof raw.status === "object" ? (raw.status as { id?: string }).id : undefined);
    const statusId = typeof rawStatusId === "string" ? rawStatusId : undefined;
    const foundStatus = allStatuses.find((s) => s.id === statusId || s.name === statusId);
    if (foundStatus) {
      statusObj = { id: foundStatus.id, name: foundStatus.name, color: foundStatus.color };
    } else if (raw.statusName && typeof raw.statusName === "string") {
      statusObj = {
        id: statusId || "",
        name: raw.statusName,
        color: typeof raw.statusColor === "string" ? raw.statusColor : "#3B82F6",
      };
    } else if (statusId) {
      statusObj = {
        id: statusId,
        name: "Current Status",
        color: "#3B82F6",
      };
    }
  }

  // 2. Normalize source
  let sourceObj = raw.source;
  if (!sourceObj || typeof sourceObj === "string" || !sourceObj.name) {
    const rawSourceId =
      raw.leadSourceId ||
      (typeof raw.source === "string" ? raw.source : raw.source && typeof raw.source === "object" ? (raw.source as { id?: string }).id : undefined);
    const sourceId = typeof rawSourceId === "string" ? rawSourceId : undefined;
    const foundSource = allSources.find((s) => s.id === sourceId || s.name === sourceId);
    if (foundSource) {
      sourceObj = { id: foundSource.id, name: foundSource.name };
    } else if (raw.sourceName && typeof raw.sourceName === "string") {
      sourceObj = { id: sourceId || "", name: raw.sourceName };
    } else if (sourceId) {
      sourceObj = { id: sourceId, name: "Current Source" };
    }
  }

  // 3. Normalize products with name and MRP lookups
  const rawProducts: (RawLeadProductItem | string)[] = Array.isArray(raw.products)
    ? (raw.products as RawLeadProductItem[])
    : Array.isArray(raw.productIds)
    ? (raw.productIds as string[]).map((pId: string) => ({ productId: pId, quantity: 1 }))
    : [];

  const normalizedProducts: LeadProductDetail[] = rawProducts.map((item: RawLeadProductItem | string) => {
    const p: RawLeadProductItem = typeof item === "object" && item !== null ? item : { productId: String(item) };
    const pId = String(p.productId || p.id || "");
    const prodMaster = allProducts.find((x) => x.id === pId || (x as { productId?: string }).productId === pId);
    const qty = Number(p.quantity || 1);
    const unitMrp = Number(p.unitMrp || p.price || prodMaster?.mrp || prodMaster?.price || 0);
    const lineMrp = Number(p.lineMrp || unitMrp * qty);

    return {
      id: p.id ? String(p.id) : pId,
      productId: pId,
      productName: String(p.productName || p.name || prodMaster?.name || p.code || "Product"),
      productCode: p.productCode ? String(p.productCode) : prodMaster?.code,
      quantity: qty,
      unitMrp,
      lineMrp,
    };
  });

  const hasProducts = normalizedProducts.length > 0;
  const catalogMrp = hasProducts
    ? normalizedProducts.reduce((sum, p) => sum + (p.lineMrp || 0), 0)
    : 0;

  const estimatedValue = hasProducts
    ? Number(raw.estimatedValue !== undefined && raw.estimatedValue !== null ? raw.estimatedValue : catalogMrp)
    : 0;

  return {
    ...raw,
    id: String(raw.id || raw._id || raw.leadId || ""),
    customerName: String(raw.customerName || raw.name || ""),
    phone: String(raw.phone || raw.contactPhone || ""),
    address: String(raw.address || raw.location || ""),
    status: statusObj,
    source: sourceObj,
    products: normalizedProducts,
    catalogMrp,
    estimatedValue,
    nextFollowUpAt: raw.nextFollowUpAt ? Number(raw.nextFollowUpAt) : undefined,
    openFollowUp: raw.openFollowUp
      ? {
          ...raw.openFollowUp,
          scheduledAt: Number(raw.openFollowUp.scheduledAt || raw.nextFollowUpAt),
        }
      : raw.nextFollowUpAt
      ? { id: `fu-${raw.id || Date.now()}`, scheduledAt: Number(raw.nextFollowUpAt), status: "Scheduled" }
      : undefined,
    followUps: Array.isArray(raw.followUps) ? (raw.followUps as LeadFollowUpItem[]) : [],
    logs: Array.isArray(raw.logs) ? (raw.logs as LeadLogItem[]) : [],
  };
}

export function useLeadDetail(leadId?: string) {
  const [lead, setLead] = useState<LeadDetailApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timelineLogs, setTimelineLogs] = useState<LeadLogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Master lookup data
  const [sources, setSources] = useState<MasterLookupItem[]>([]);
  const [statuses, setStatuses] = useState<MasterLookupItem[]>([]);
  const [products, setProducts] = useState<MasterLookupItem[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const mastersLoadedRef = useRef(false);

  const productsRef = useRef<MasterLookupItem[]>([]);
  const statusesRef = useRef<MasterLookupItem[]>([]);
  const sourcesRef = useRef<MasterLookupItem[]>([]);

  const loadProducts = useCallback(async () => {
    try {
      setLoadingMasters(true);
      const res = await mastersService.list("products", { limit: 100, isActive: true });
      const mapped: MasterLookupItem[] = extractItems(res)
        .filter((r) => r && (r.name || r.productName || r.code))
        .map((r) => ({
          id: String(r.productId || r.id || r._id || r.code || r.name),
          name: String(r.name || r.productName || r.code),
          code: r.code ? String(r.code) : r.sku ? String(r.sku) : undefined,
          mrp: Number(r.mrp ?? r.price ?? r.sellPrice ?? 24000),
          price: Number(r.sellPrice ?? r.price ?? r.mrp ?? 24000),
        }));
      if (mapped.length > 0) {
        productsRef.current = mapped;
        setProducts(mapped);
        setLead((current) => (current ? normalizeLead(current, mapped, statusesRef.current, sourcesRef.current) : null));
      }
      return mapped;
    } catch (err) {
      console.warn("[useLeadDetail] Failed to load products:", err);
      return [];
    } finally {
      setLoadingMasters(false);
    }
  }, []);

  // Loaded on initial profile page load AND can be refreshed
  const loadMasters = useCallback(async (force = false) => {
    if (mastersLoadedRef.current && !force) {
      return { sources: sourcesRef.current, statuses: statusesRef.current };
    }
    try {
      setLoadingMasters(true);
      const [sourcesRes, statusesRes] = await Promise.allSettled([
        mastersService.getOptions("lead-sources"),
        mastersService.getOptions("lead-statuses"),
      ]);

      let newSources: MasterLookupItem[] = [];
      let newStatuses: MasterLookupItem[] = [];

      if (sourcesRes.status === "fulfilled") {
        const raw = extractOptionRecords(sourcesRes.value);
        newSources = raw
          .filter((r) => r && (r.name || r.code))
          .map((r) => ({
            id: String(r.leadSourceId || r.id || r._id || r.code || r.name),
            name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code),
            code: r.code ? String(r.code) : undefined,
            color: typeof r.color === "string" ? r.color : undefined,
          }));
        if (newSources.length > 0) {
          sourcesRef.current = newSources;
          setSources(newSources);
        }
      }

      if (statusesRes.status === "fulfilled") {
        const raw = extractOptionRecords(statusesRes.value);
        newStatuses = raw
          .filter((r) => r && (r.name || r.code))
          .map((r) => ({
            id: String(r.leadStatusId || r.id || r._id || r.code || r.name),
            name: String(r.name || ("label" in r && typeof r.label === "string" ? r.label : "") || r.code),
            code: r.code ? String(r.code) : undefined,
            color:
              typeof r.color === "string"
                ? r.color
                : r.code === "CONV"
                ? "#10B981"
                : r.code === "LOST"
                ? "#EF4444"
                : "#3B82F6",
          }));
        if (newStatuses.length > 0) {
          statusesRef.current = newStatuses;
          setStatuses(newStatuses);
        }
      }

      mastersLoadedRef.current = true;
      setLead((current) =>
        current
          ? normalizeLead(
              current,
              productsRef.current,
              newStatuses.length ? newStatuses : statusesRef.current,
              newSources.length ? newSources : sourcesRef.current
            )
          : null
      );
      return { sources: newSources, statuses: newStatuses };
    } catch (err) {
      console.warn("[useLeadDetail] Failed to load masters:", err);
      return { sources: [], statuses: [] };
    } finally {
      setLoadingMasters(false);
    }
  }, []);

  // Fetch lead details and load products, statuses, sources on mount or leadId change
  useEffect(() => {
    let ignore = false;
    loadProducts();
    loadMasters();

    if (!leadId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    leadService
      .getLeadById(leadId)
      .then((data) => {
        if (!ignore) {
          const norm = normalizeLead(data, productsRef.current, statusesRef.current, sourcesRef.current);
          setLead(norm);
          if (norm.logs) setTimelineLogs(norm.logs);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const isAbort = (err as { name?: string })?.name === "AbortError";
          if (!isAbort) {
            const msg = err instanceof Error ? err.message : "Failed to load lead details";
            setError(msg);
            console.error(`[useLeadDetail] Error fetching lead ${leadId}:`, err);
          }
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [leadId, loadProducts, loadMasters]);

  const refetch = useCallback(async () => {
    if (!leadId) return;
    setRefreshing(true);
    setError(null);
    try {
      const [leadData, prods, masters] = await Promise.all([
        leadService.getLeadById(leadId, { forceFresh: true }),
        loadProducts(),
        loadMasters(true),
      ]);
      const currentProds = prods && prods.length > 0 ? prods : productsRef.current;
      const currentStats = masters?.statuses && masters.statuses.length > 0 ? masters.statuses : statusesRef.current;
      const currentSources = masters?.sources && masters.sources.length > 0 ? masters.sources : sourcesRef.current;
      const norm = normalizeLead(leadData, currentProds, currentStats, currentSources);
      setLead(norm);
      if (norm.logs) setTimelineLogs(norm.logs);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to refresh lead details";
      setError(msg);
      toast.error(msg);
    } finally {
      setRefreshing(false);
    }
  }, [leadId, loadProducts, loadMasters]);

  const updateLead = async (updates: Partial<CreateLeadInput>) => {
    if (!leadId) return;

    // 1. Optimistic local update so UI reflects the changes instantly
    setLead((prevLead) => {
      if (!prevLead) return prevLead;

      const mergedRaw: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
        ...prevLead,
        ...updates,
      };

      if (updates.leadStatusId) {
        mergedRaw.leadStatusId = updates.leadStatusId;
        const found = statuses.find((s) => s.id === updates.leadStatusId);
        if (found) {
          mergedRaw.status = { id: found.id, name: found.name, color: found.color };
        }
      }

      if (updates.leadSourceId) {
        mergedRaw.leadSourceId = updates.leadSourceId;
        const found = sources.find((s) => s.id === updates.leadSourceId);
        if (found) {
          mergedRaw.source = { id: found.id, name: found.name };
        }
      }

      if (updates.products) {
        mergedRaw.products = updates.products;
      }

      if (updates.nextFollowUpAt !== undefined) {
        mergedRaw.nextFollowUpAt = updates.nextFollowUpAt || undefined;
        if (!updates.nextFollowUpAt) {
          mergedRaw.openFollowUp = undefined;
        } else {
          mergedRaw.openFollowUp = {
            id: prevLead.openFollowUp?.id || `fu-${Date.now()}`,
            scheduledAt: updates.nextFollowUpAt,
            status: "OPEN",
          };
        }
      }

      if (updates.initialNote !== undefined) {
        mergedRaw.initialNote = updates.initialNote;
        const isCall = updates.initialNote.includes("[CALL LOG]") || updates.initialNote.includes("Call Outcome");
        const newLog: LeadLogItem = {
          id: `log-${Date.now()}`,
          logType: isCall ? "CALL_LOG" : "NOTE",
          message: updates.initialNote,
          createdAt: Date.now(),
          performedBy: "Current User",
        };
        mergedRaw.logs = [newLog, ...(prevLead.logs || [])];
      }

      return normalizeLead(mergedRaw, products, statuses, sources);
    });

    try {
      // 2. Perform API update
      await leadService.updateLead(leadId, updates);

      // 3. Re-fetch fresh lead in background and sync
      try {
        const fresh = await leadService.getLeadById(leadId, { forceFresh: true });
        if (fresh && typeof fresh === "object" && (fresh.id || fresh.customerName)) {
          setLead((current) => {
            if (!current) return normalizeLead(fresh, products, statuses, sources);
            const merged = {
              ...current,
              ...fresh,
              products: fresh.products && fresh.products.length > 0 ? fresh.products : current.products,
              status: fresh.status?.name ? fresh.status : current.status,
              source: fresh.source?.name ? fresh.source : current.source,
              logs: fresh.logs && fresh.logs.length > 0 ? fresh.logs : current.logs,
            };
            return normalizeLead(merged, products, statuses, sources);
          });
        }
      } catch (refetchErr) {
        // Optimistic state is safely preserved
      }

      toast.success("Lead updated successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update lead";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * PATCH /api/leads/{id}/status
   * Dedicated endpoint to change lead status
   */
  const changeStatus = async (newStatusId: string, lostReasonId?: string | null): Promise<LeadDetailApiResponse | undefined> => {
    if (!leadId) return;

    // 1. Optimistic status update
    const found = statusesRef.current.find((s) => s.id === newStatusId);

    setLead((prevLead) => {
      if (!prevLead) return prevLead;
      return {
        ...prevLead,
        leadStatusId: newStatusId,
        status: found ? { id: found.id, name: found.name, color: found.color } : prevLead.status,
      };
    });

    try {
      // 2. Perform API update via PATCH /api/leads/{id}/status
      const updated = await leadService.changeStatus(leadId, newStatusId, lostReasonId);
      const norm = normalizeLead(
        updated,
        productsRef.current,
        statusesRef.current.length ? statusesRef.current : statuses,
        sourcesRef.current.length ? sourcesRef.current : sources
      );
      setLead(norm);
      if (norm.logs) setTimelineLogs(norm.logs);
      return norm;
    } catch (err: unknown) {
      refetch();
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * POST /api/leads/{id}/products
   * Adds a product-interest line via dedicated backend endpoint
   */
  const addProduct = async (input: AddLeadProductInput): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.addProductToLead(leadId, input);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
          products: updated.products && updated.products.length > 0 ? updated.products : current?.products,
          catalogMrp: updated.catalogMrp ?? current?.catalogMrp,
          estimatedValue: updated.estimatedValue ?? current?.estimatedValue,
        };
        return normalizeLead(merged, products, statuses, sources);
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add product to lead";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * PUT /api/leads/{id}/products/{lineId}
   * Updates a product-line quantity via dedicated backend endpoint
   */
  const updateProductQuantity = async (
    lineId: string,
    quantity: number
  ): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.updateProductQuantity(leadId, lineId, quantity);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
          products: updated.products && updated.products.length > 0 ? updated.products : current?.products,
          catalogMrp: updated.catalogMrp ?? current?.catalogMrp,
          estimatedValue: updated.estimatedValue ?? current?.estimatedValue,
        };
        return normalizeLead(merged, products, statuses, sources);
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update product quantity";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * DELETE /api/leads/{id}/products/{lineId}
   * Removes a product-interest line via dedicated backend endpoint
   */
  const removeProduct = async (lineId: string): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.removeProductFromLead(leadId, lineId);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
          products: updated.products,
          catalogMrp: updated.catalogMrp ?? current?.catalogMrp,
          estimatedValue: updated.estimatedValue ?? current?.estimatedValue,
        };
        return normalizeLead(merged, products, statuses, sources);
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to remove product from lead";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * POST /api/leads/{id}/follow-ups
   * Schedules a follow-up via dedicated backend endpoint
   */
  const scheduleFollowUp = async (input: ScheduleFollowUpInput): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.scheduleFollowUp(leadId, input);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
        };
        const norm = normalizeLead(merged, products, statuses, sources);
        if (norm.logs) setTimelineLogs(norm.logs);
        return norm;
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to schedule follow-up";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * PUT /api/leads/{id}/follow-ups/{followUpId}
   * Reschedules the open Scheduled follow-up via dedicated backend endpoint
   */
  const rescheduleFollowUp = async (
    followUpId: string,
    input: RescheduleFollowUpInput
  ): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.rescheduleFollowUp(leadId, followUpId, input);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
        };
        const norm = normalizeLead(merged, products, statuses, sources);
        if (norm.logs) setTimelineLogs(norm.logs);
        return norm;
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reschedule follow-up";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * POST /api/leads/{id}/follow-ups/{followUpId}/outcome
   * Logs outcome of open follow-up via dedicated backend endpoint
   */
  const completeFollowUp = async (
    followUpId: string,
    input: FollowUpOutcomeInput
  ): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.completeFollowUp(leadId, followUpId, input);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
        };
        const norm = normalizeLead(merged, products, statuses, sources);
        if (norm.logs) setTimelineLogs(norm.logs);
        return norm;
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record call outcome";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * POST /api/leads/{id}/follow-ups/{followUpId}/cancel
   * Cancels the open Scheduled follow-up via dedicated backend endpoint
   */
  const cancelFollowUp = async (followUpId: string): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.cancelFollowUp(leadId, followUpId);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
        };
        const norm = normalizeLead(merged, products, statuses, sources);
        if (norm.logs) setTimelineLogs(norm.logs);
        return norm;
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel follow-up";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * POST /api/leads/{id}/notes
   * Adds a note to lead timeline via dedicated backend endpoint
   */
  const addNote = async (input: AddLeadNoteInput): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.addNote(leadId, input);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
        };
        const norm = normalizeLead(merged, products, statuses, sources);
        if (norm.logs) setTimelineLogs(norm.logs);
        return norm;
      });
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add note";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * POST /api/leads/{id}/value-adjustments
   * Negotiates the deal value; records the adjustment with a reason.
   */
  const adjustValue = async (input: CreateValueAdjustmentInput): Promise<LeadDetailApiResponse> => {
    if (!leadId) throw new Error("Lead ID is required");

    try {
      const updated = await leadService.adjustValue(leadId, input);
      setLead((current) => {
        const merged: Partial<LeadDetailApiResponse> & Record<string, unknown> = {
          ...(current || {}),
          ...updated,
        };
        const norm = normalizeLead(merged, products, statuses, sources);
        if (norm.logs) setTimelineLogs(norm.logs);
        return norm;
      });
      toast.success("Deal value negotiated and saved successfully");
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to adjust deal value";
      toast.error(msg);
      throw err;
    }
  };

  /**
   * GET /api/leads/{id}/logs
   * Fetches lead timeline logs with optional filter via dedicated backend endpoint
   */
  const fetchLogs = useCallback(
    async (params?: LeadLogsQueryParams): Promise<LeadLogItem[]> => {
      if (!leadId) return [];
      try {
        setLogsLoading(true);
        const res = await leadService.getLeadLogs(leadId, params);
        const list = Array.isArray(res?.data) ? res.data : [];
        setTimelineLogs(list);
        return list;
      } catch (err: unknown) {
        console.error("Error fetching lead logs:", err);
        return [];
      } finally {
        setLogsLoading(false);
      }
    },
    [leadId]
  );

  return {
    lead,
    setLead,
    loading,
    refreshing,
    error,
    refetch,
    updateLead,
    changeStatus,
    adjustValue,
    addProduct,
    updateProductQuantity,
    removeProduct,
    scheduleFollowUp,
    rescheduleFollowUp,
    completeFollowUp,
    cancelFollowUp,
    addNote,
    fetchLogs,
    timelineLogs,
    logsLoading,
    sources,
    statuses,
    products,
    loadingMasters,
    loadMasters,
    loadProducts,
  };
}
