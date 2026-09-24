import { apiClient } from "@/services/api/api-client";
import type {
  LeadApiItem,
  LeadListApiResponse,
  LeadStatsApiResponse,
  CreateLeadInput,
  LeadQueryParams,
} from "@/types/lead.types";

class LeadService {
  private inMemoryCache: LeadApiItem[] = [];

  public getCachedLeads(): LeadApiItem[] {
    if (this.inMemoryCache.length > 0) return this.inMemoryCache;
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("service360_cached_leads");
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
      if (params.pageOffset !== undefined) queryParams.pageOffset = params.pageOffset;
      if (params.pageSize !== undefined) queryParams.pageSize = params.pageSize;
      if (params.search?.trim()) queryParams.search = params.search.trim();
      if (params.statusId && params.statusId !== "all") queryParams.statusId = params.statusId;
      if (params.sourceId && params.sourceId !== "all") queryParams.sourceId = params.sourceId;
      if (params.productId && params.productId !== "all") queryParams.productId = params.productId;
      if (params.fromFollowUpDate) queryParams.fromFollowUpDate = params.fromFollowUpDate;
      if (params.toFollowUpDate) queryParams.toFollowUpDate = params.toFollowUpDate;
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

      if (Array.isArray(response)) {
        result = {
          totalPages: 1,
          totalElements: response.length,
          pageOffset: params?.pageOffset || 0,
          pageSize: params?.pageSize || response.length,
          data: response,
        };
      } else if (response && Array.isArray((response as any).data)) {
        result = {
          totalPages: response.totalPages ?? Math.ceil(((response.totalElements ?? response.data.length) / (response.pageSize || 10))),
          totalElements: response.totalElements ?? response.data.length,
          pageOffset: response.pageOffset ?? (params?.pageOffset || 0),
          pageSize: response.pageSize ?? (params?.pageSize || 10),
          data: response.data,
        };
      } else {
        const rawData = (response as any)?.items || (response as any)?.rows || [];
        result = {
          totalPages: 1,
          totalElements: rawData.length,
          pageOffset: 0,
          pageSize: rawData.length || 10,
          data: rawData,
        };
      }

      if (result.data && result.data.length > 0) {
        this.inMemoryCache = result.data;
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("service360_cached_leads", JSON.stringify(result.data));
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
    const payload: CreateLeadInput = {
      customerName: input.customerName.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || undefined,
      address: input.address.trim(),
      leadSourceId: input.leadSourceId || undefined,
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

      if (response && typeof response === "object" && "data" in response && (response as any).data) {
        return (response as any).data as LeadApiItem;
      }

      return response as LeadApiItem;
    } catch (error) {
      console.error("[LeadService] Error creating lead via POST /api/leads:", error);
      throw error;
    }
  }

  /**
   * GET /api/leads/{id}
   */
  public async getLeadById(id: string): Promise<LeadApiItem> {
    try {
      const response = await apiClient.get<LeadApiItem | { success: boolean; data: LeadApiItem }>(
        `/api/leads/${encodeURIComponent(id)}`
      );

      if (response && typeof response === "object" && "data" in response && (response as any).data) {
        return (response as any).data as LeadApiItem;
      }

      return response as LeadApiItem;
    } catch (error) {
      console.error(`[LeadService] Error fetching lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * PUT /api/leads/{id}
   */
  public async updateLead(id: string, updates: Partial<CreateLeadInput>): Promise<LeadApiItem> {
    try {
      const response = await apiClient.put<LeadApiItem | { success: boolean; data: LeadApiItem }>(
        `/api/leads/${encodeURIComponent(id)}`,
        updates
      );

      if (response && typeof response === "object" && "data" in response && (response as any).data) {
        return (response as any).data as LeadApiItem;
      }

      return response as LeadApiItem;
    } catch (error) {
      console.error(`[LeadService] Error updating lead ${id}:`, error);
      throw error;
    }
  }

  /**
   * DELETE /api/leads/{id}
   */
  public async deleteLead(id: string): Promise<{ success: boolean }> {
    try {
      return await apiClient.delete<{ success: boolean }>(`/api/leads/${encodeURIComponent(id)}`);
    } catch (error) {
      console.error(`[LeadService] Error deleting lead ${id}:`, error);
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

      if (response && typeof response === "object" && "data" in response && (response as any).data) {
        return (response as any).data as LeadStatsApiResponse;
      }

      return response as LeadStatsApiResponse;
    } catch (error) {
      console.error("[LeadService] Error fetching /api/leads/stats:", error);
      throw error;
    }
  }
}

export const leadService = new LeadService();
