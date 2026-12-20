import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import type {
  LeadApiItem,
  LeadDetailApiResponse,
  LeadListApiResponse,
  LeadStatsApiResponse,
  CreateLeadInput,
  LeadQueryParams,
  AddLeadProductInput,
  UpdateLeadProductInput,
  ScheduleFollowUpInput,
  RescheduleFollowUpInput,
  FollowUpOutcomeInput,
  AddLeadNoteInput,
  LeadLogsQueryParams,
  LeadLogsApiResponse,
  CreateValueAdjustmentInput,
} from "@/types/lead.types";

class LeadService {
  private inMemoryCache: LeadApiItem[] = [];
  private inFlightLeadDetailRequests = new Map<string, Promise<LeadDetailApiResponse>>();

  constructor() {
    if (typeof window !== "undefined") {
      const reset = () => {
        this.inMemoryCache = [];
        this.inFlightLeadDetailRequests.clear();
      };
      window.addEventListener("auth:logout", reset);
      window.addEventListener("storage-org-cache-cleared", reset);
    }
  }

  public getCachedLeads(): LeadApiItem[] {
    if (this.inMemoryCache.length > 0) return this.inMemoryCache;
    if (typeof window !== "undefined") {
      try {
        const key = getOrgScopedStorageKey("cached_leads");
        const saved = key ? localStorage.getItem(key) : null;
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            this.inMemoryCache = parsed;
            return parsed;
          }
        }
      } catch (e) {
        // ignore
      }
    }
    return [];
  }

  /**
   * GET /api/leads
   * Fetch paginated list of leads with optional filtering and search
   */
  public async getLeads(params?: LeadQueryParams, options?: { signal?: AbortSignal }): Promise<LeadListApiResponse> {
    const queryParams: Record<string, string | number | undefined> = {};

    if (params) {
      // Send page and limit in query parameters
      const page =
        params.page !== undefined
          ? params.page
          : params.pageOffset !== undefined
          ? params.pageOffset + 1
          : 1;

      const limit =
        params.limit !== undefined
          ? params.limit
          : params.pageSize !== undefined
          ? params.pageSize
          : 10;

      queryParams.page = page;
      queryParams.limit = limit;

      if (params.search?.trim()) queryParams.search = params.search.trim();
      if (params.statusId && params.statusId !== "all") queryParams.statusId = params.statusId;
      if (params.sourceId && params.sourceId !== "all") queryParams.sourceId = params.sourceId;
      if (params.productId && params.productId !== "all") queryParams.productId = params.productId;
      if (params.followUpFrom !== undefined) queryParams.followUpFrom = params.followUpFrom;
      if (params.followUpTo !== undefined) queryParams.followUpTo = params.followUpTo;
      if (params.followUpPreset) queryParams.followUpPreset = params.followUpPreset;
      if (params.assignedTo) queryParams.assignedTo = params.assignedTo;
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    }

    try {
      const response = await apiClient.get<LeadListApiResponse | LeadApiItem[]>(
        "/api/leads",
        queryParams,
        options
      );

      // Normalize response structure
      let result: LeadListApiResponse;
      const requestedPage = (queryParams.page as number) || 1;
      const requestedLimit = (queryParams.limit as number) || 10;

      if (Array.isArray(response)) {
        result = {
          totalPages: 1,
          totalElements: response.length,
          page: 1,
          limit: response.length,
          pageOffset: 0,
          pageSize: response.length,
          data: response,
        };
      } else if (response && Array.isArray(response.data)) {
        const total = response.totalElements ?? response.total ?? response.data.length;
        const limit = response.limit ?? response.pageSize ?? requestedLimit;
        const page = response.page ?? (response.pageOffset !== undefined ? response.pageOffset + 1 : requestedPage);
        const totalPages = response.totalPages ?? Math.max(1, Math.ceil(total / (limit || 10)));

        result = {
          totalPages,
          totalElements: total,
          page,
          limit,
          pageOffset: Math.max(0, page - 1),
          pageSize: limit,
          data: response.data,
        };
      } else {
        const rawData = response?.items || response?.rows || response?.leads || [];
        const total = response?.totalElements ?? response?.total ?? rawData.length;
        const limit = response?.limit ?? response?.pageSize ?? (rawData.length || requestedLimit);
        const page = response?.page ?? requestedPage;
        const totalPages = response?.totalPages ?? Math.max(1, Math.ceil(total / (limit || 10)));

        result = {
          totalPages,
          totalElements: total,
          page,
          limit,
          pageOffset: Math.max(0, page - 1),
          pageSize: limit,
          data: rawData,
        };
      }

      if (result.data && result.data.length > 0) {
        this.inMemoryCache = result.data;
        if (typeof window !== "undefined") {
          try {
            const key = getOrgScopedStorageKey("cached_leads");
            if (key) {
              localStorage.setItem(key, JSON.stringify(result.data));
            }
          } catch {}
        }
      }

      return result;
    } catch (error) {
      console.error("[LeadService] Error fetching /api/leads:", error);
      throw error;
    }
  }

  /**
   * POST /api/leads
   * Create a new lead record
   */
  public async createLead(input: CreateLeadInput): Promise<LeadApiItem> {
    const sourceType =
      input.sourceType ?? (input.referralId ? "referral" : "lead_source");
    const payload: CreateLeadInput = {
      customerName: input.customerName.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || undefined,
      address: input.address.trim(),
      sourceType,
      leadSourceId:
        sourceType === "lead_source" ? input.leadSourceId || undefined : null,
      referralId:
        sourceType === "referral" ? input.referralId || undefined : null,
      referrerName: input.referrerName?.trim() || undefined,
      referrerPhone: input.referrerPhone?.trim() || undefined,
      leadStatusId: input.leadStatusId || undefined,
      products: input.products && input.products.length > 0 ? input.products : undefined,
      estimatedValue: input.estimatedValue !== undefined ? Number(input.estimatedValue) : undefined,
      nextFollowUpAt: input.nextFollowUpAt !== undefined ? Number(input.nextFollowUpAt) : undefined,
      initialNote: input.initialNote?.trim() || undefined,
      assignedTo: input.assignedTo?.trim() || undefined,
    };

    try {
      const response = await apiClient.post<LeadApiItem | { success: boolean; data: LeadApiItem }>(
        "/api/leads",
        payload
      );
      return this.unwrap<LeadApiItem>(response);
    } catch (error) {
      console.error("[LeadService] Error creating lead via POST /api/leads:", error);
      throw error;
    }
  }

  /**
   * GET /api/leads/{id}
   */
  public async getLeadById(
    id: string,
    options?: { signal?: AbortSignal; forceFresh?: boolean }
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");

    // Reuse in-flight request to prevent duplicate concurrent network calls
    if (!options?.forceFresh && this.inFlightLeadDetailRequests.has(id)) {
      return this.inFlightLeadDetailRequests.get(id)!;
    }

    const fetchPromise = (async () => {
      try {
        const response = await apiClient.get<LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }>(
          `/api/leads/${encodeURIComponent(id)}`,
          undefined,
          options
        );
        return this.unwrap<LeadDetailApiResponse>(response);
      } catch (error) {
        console.error(`[LeadService] Error fetching lead ${id}:`, error);
        throw error;
      } finally {
        this.inFlightLeadDetailRequests.delete(id);
      }
    })();

    this.inFlightLeadDetailRequests.set(id, fetchPromise);
    return fetchPromise;
  }

  /**
   * PATCH /api/leads/{id}/status
   * Changes the lead status (Quick status workflow or status change)
   */
  public async changeStatus(
    id: string,
    statusId: string,
    lostReasonId?: string | null
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const payload: { statusId: string; lostReasonId?: string | null } = { statusId };
      if (lostReasonId !== undefined) {
        payload.lostReasonId = lostReasonId;
      }
      const response = await apiClient.patch<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/status`, payload);
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error changing status of lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * POST /api/leads/{id}/convert
   */
  public async convertLead(
    id: string,
    input?: { convertedCustomerId?: string; statusId?: string }
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/convert`, input || {});
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error converting lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * PUT /api/leads/{id}
   */
  public async updateLead(id: string, updates: Partial<CreateLeadInput>): Promise<LeadDetailApiResponse> {
    this.inFlightLeadDetailRequests.delete(id);

    const { leadStatusId, products, ...cleanUpdates } = updates as Record<string, unknown>;

    let result: LeadDetailApiResponse | null = null;

    // Status change is routed through PATCH /api/leads/{id}/status per Swagger specification
    if (typeof leadStatusId === "string" && leadStatusId.trim()) {
      result = await this.changeStatus(id, leadStatusId.trim());
    }

    // Profile updates are sent to PUT /api/leads/{id}
    const hasProfileUpdates = Object.keys(cleanUpdates).length > 0;
    if (hasProfileUpdates) {
      try {
        const response = await apiClient.put<LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }>(
          `/api/leads/${encodeURIComponent(id)}`,
          cleanUpdates
        );
        result = this.unwrap<LeadDetailApiResponse>(response);
      } catch (error: unknown) {
        console.error(`[LeadService] Error updating lead ${id}:`, error);
        throw error;
      }
    }

    if (result) return result;
    return this.getLeadById(id, { forceFresh: true });
  }

  /**
   * POST /api/leads/{id}/products
   * Adds a product-interest line; catalog MRP is recalculated.
   */
  public async addProductToLead(
    id: string,
    input: AddLeadProductInput
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/products`, {
        productId: input.productId,
        quantity: Number(input.quantity) || 1,
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error adding product to lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * PUT /api/leads/{id}/products/{lineId}
   * Changes a product-line quantity; catalog MRP is recalculated.
   */
  public async updateProductQuantity(
    id: string,
    lineId: string,
    quantity: number
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    if (!lineId) throw new Error("Line ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.put<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/products/${encodeURIComponent(lineId)}`, {
        quantity: Number(quantity),
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error updating product quantity ${lineId} on lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * DELETE /api/leads/{id}/products/{lineId}
   * Removes a product-interest line; catalog MRP is recalculated.
   */
  public async removeProductFromLead(
    id: string,
    lineId: string
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    if (!lineId) throw new Error("Line ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.delete<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/products/${encodeURIComponent(lineId)}`);
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error removing product ${lineId} from lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * DELETE /api/leads/{id}
   */
  public async deleteLead(id: string): Promise<{ success: boolean }> {
    this.inFlightLeadDetailRequests.delete(id);
    try {
      return await apiClient.delete<{ success: boolean }>(`/api/leads/${encodeURIComponent(id)}`);
    } catch (error) {
      console.error(`[LeadService] Error deleting lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * GET /api/leads/options
   * Lightweight lead options for autocomplete/dropdowns
   */
  public async getOptions(
    params?: { search?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<Array<{ id: string; code: string; name: string; phone: string }>> {
    try {
      type LeadOption = { id: string; code: string; name: string; phone: string };
      const response = await apiClient.get<LeadOption[] | { data?: LeadOption[] | null }>(
        "/api/leads/options",
        params,
        options
      );
      const data = unwrapApiData(response);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("[LeadService] Error fetching /api/leads/options:", error);
      throw error;
    }
  }

  /**
   * GET /api/leads/overview
   * Lightweight KPIs for Leads overview cards
   */
  public async getOverview(options?: {
    signal?: AbortSignal;
  }): Promise<{ totalLeads: number; quotationShared: number; missedFollowUps: number }> {
    try {
      const response = await apiClient.get<
        | { totalLeads: number; quotationShared: number; missedFollowUps: number }
        | { data: { totalLeads: number; quotationShared: number; missedFollowUps: number } }
      >("/api/leads/overview", undefined, options);
      return this.unwrap(response);
    } catch (error) {
      console.error("[LeadService] Error fetching /api/leads/overview:", error);
      throw error;
    }
  }

  /**
   * GET /api/leads/stats
   * Fetch lead statistics (total, byStatus, missedFollowUps)
   */
  public async getStats(options?: { signal?: AbortSignal }): Promise<LeadStatsApiResponse> {
    try {
      const response = await apiClient.get<LeadStatsApiResponse | { data: LeadStatsApiResponse }>(
        "/api/leads/stats",
        undefined,
        options
      );
      return this.unwrap<LeadStatsApiResponse>(response);
    } catch (error) {
      console.error("[LeadService] Error fetching /api/leads/stats:", error);
      throw error;
    }
  }

  /**
   * POST /api/leads/{id}/follow-ups
   * Schedules a follow-up (one open Scheduled row per lead).
   */
  public async scheduleFollowUp(
    id: string,
    input: ScheduleFollowUpInput
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/follow-ups`, {
        scheduledAt: Number(input.scheduledAt),
        followUpTypeId: input.followUpTypeId || undefined,
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error scheduling follow-up for lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * PUT /api/leads/{id}/follow-ups/{followUpId}
   * Reschedules the open Scheduled follow-up.
   */
  public async rescheduleFollowUp(
    id: string,
    followUpId: string,
    input: RescheduleFollowUpInput
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    if (!followUpId) throw new Error("Follow-up ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.put<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/follow-ups/${encodeURIComponent(followUpId)}`, {
        scheduledAt: Number(input.scheduledAt),
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error rescheduling follow-up ${followUpId} on lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * POST /api/leads/{id}/follow-ups/{followUpId}/outcome
   * Logs outcome of open follow-up: marks Completed, clears next follow-up, and optionally changes status.
   */
  public async completeFollowUp(
    id: string,
    followUpId: string,
    input: FollowUpOutcomeInput
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    if (!followUpId) throw new Error("Follow-up ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/follow-ups/${encodeURIComponent(followUpId)}/outcome`, {
        callHappened: input.callHappened ?? true,
        followUpResultId: input.followUpResultId || undefined,
        outcomeNotes: input.outcomeNotes?.trim() || undefined,
        newStatusId: input.newStatusId || undefined,
        lostReasonId: input.lostReasonId || undefined,
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error completing follow-up ${followUpId} on lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * POST /api/leads/{id}/follow-ups/{followUpId}/cancel
   * Cancels the open Scheduled follow-up.
   */
  public async cancelFollowUp(
    id: string,
    followUpId: string
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    if (!followUpId) throw new Error("Follow-up ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/follow-ups/${encodeURIComponent(followUpId)}/cancel`);
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error cancelling follow-up ${followUpId} on lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * POST /api/leads/{id}/notes
   * Adds a note to the visible lead timeline.
   */
  public async addNote(
    id: string,
    input: AddLeadNoteInput
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/notes`, {
        note: input.note.trim(),
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error adding note to lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * POST /api/leads/{id}/value-adjustments
   * Negotiates the deal value; records the adjustment with a reason.
   */
  public async adjustValue(
    id: string,
    input: CreateValueAdjustmentInput
  ): Promise<LeadDetailApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    this.inFlightLeadDetailRequests.delete(id);
    try {
      const response = await apiClient.post<
        LeadDetailApiResponse | { success: boolean; data: LeadDetailApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/value-adjustments`, {
        newValue: Number(input.newValue),
        reason: input.reason || undefined,
        note: input.note ? input.note.trim() : undefined,
      });
      return this.unwrap<LeadDetailApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error adjusting value for lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * GET /api/leads/{id}/logs
   * Paginated lead timeline with optional logType filter.
   */
  public async getLeadLogs(
    id: string,
    params?: LeadLogsQueryParams,
    options?: { signal?: AbortSignal }
  ): Promise<LeadLogsApiResponse> {
    if (!id) throw new Error("Lead ID is required");
    try {
      const queryParams: Record<string, string | number> = {};
      if (params?.page) queryParams.page = params.page;
      if (params?.limit) queryParams.limit = params.limit;
      if (params?.logType) queryParams.logType = params.logType;

      const response = await apiClient.get<
        LeadLogsApiResponse | { data: LeadLogsApiResponse }
      >(`/api/leads/${encodeURIComponent(id)}/logs`, queryParams, options);
      return this.unwrap<LeadLogsApiResponse>(response);
    } catch (error: unknown) {
      console.error(`[LeadService] Error fetching logs for lead ${id}:`, error);
      throw error;
    }
  }

  private unwrap<T>(res: T | { data: T }): T {
    if (res && typeof res === "object" && "data" in res) {
      return (res as { data: T }).data;
    }
    return res as T;
  }
}

export const leadService = new LeadService();
