import { apiClient } from "@/services/api/api-client";
import type {
  AssignServiceRequestTechnicianPayload,
  CompleteAndCloseServiceRequestPayload,
  CreateCustomerServiceRequestPayload,
  CustomerServiceRequest,
  CustomerServiceRequestStats,
  ListCustomerServiceRequestsResponse,
  SchedulePeriodFilter,
  UpdateCustomerServiceRequestPayload,
  UpdateServiceRequestStatusPayload,
} from "@/types/customer-service-request.types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function unwrapResponse<T>(res: T | { data: T }): T {
  if (
    res &&
    typeof res === "object" &&
    "data" in res &&
    (res as { data: T }).data !== undefined &&
    (res as { data: T }).data !== null
  ) {
    return (res as { data: T }).data;
  }
  return res as T;
}

class CustomerServiceRequestServiceClass {
  /**
   * Creates a new customer service request in the database.
   * POST /api/customer-service-requests
   */
  async createServiceRequest(
    payload: CreateCustomerServiceRequestPayload
  ): Promise<CustomerServiceRequest> {
    const res = await apiClient.post<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >("/api/customer-service-requests", payload);
    return unwrapResponse(res);
  }

  /**
   * Retrieves all service requests for a specific customer.
   * GET /api/customer-service-requests/customer/:customerId
   */
  async listByCustomer(customerId: string): Promise<CustomerServiceRequest[]> {
    if (!customerId || customerId === "unknown" || !UUID_REGEX.test(customerId)) return [];
    try {
      const res = await apiClient.get<
        CustomerServiceRequest[] | { data: CustomerServiceRequest[] }
      >(`/api/customer-service-requests/customer/${customerId}`);
      const unwrapped = unwrapResponse(res);
      return Array.isArray(unwrapped) ? unwrapped : [];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[customerServiceRequestService] Failed to load requests for ${customerId}:`, msg);
      return [];
    }
  }

  /**
   * Retrieves organization-wide service requests with search and pagination.
   * GET /api/customer-service-requests
   */
  async list(params?: {
    status?: string;
    serviceType?: string;
    priority?: string;
    customerId?: string;
    technicianId?: string;
    search?: string;
    tab?: string;
    scheduledDate?: string;
    schedulePeriod?: SchedulePeriodFilter | string;
    page?: number;
    limit?: number;
  }): Promise<ListCustomerServiceRequestsResponse> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== "All") query.set("status", params.status);
    if (params?.serviceType && params.serviceType !== "All") query.set("serviceType", params.serviceType);
    if (params?.priority && params.priority !== "All") query.set("priority", params.priority);
    if (params?.customerId && UUID_REGEX.test(params.customerId)) query.set("customerId", params.customerId);
    if (params?.technicianId && UUID_REGEX.test(params.technicianId)) query.set("technicianId", params.technicianId);
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.tab && params.tab !== "all") query.set("tab", params.tab);
    if (params?.scheduledDate?.trim()) query.set("scheduledDate", params.scheduledDate.trim());
    if (params?.schedulePeriod && params.schedulePeriod !== "all") query.set("schedulePeriod", params.schedulePeriod);
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    const endpoint = `/api/customer-service-requests${qs ? `?${qs}` : ""}`;
    const res = await apiClient.get<
      ListCustomerServiceRequestsResponse | { data: ListCustomerServiceRequestsResponse }
    >(endpoint);
    return unwrapResponse(res);
  }

  /**
   * Retrieves lightweight KPIs for Service Management overview cards.
   * GET /api/customer-service-requests/management-overview
   */
  async getManagementOverview(): Promise<{
    activeCalls: number;
    inProgress: number;
    completed: number;
    slaBreachRisk: number;
  }> {
    const res = await apiClient.get<
      | {
          activeCalls: number;
          inProgress: number;
          completed: number;
          slaBreachRisk: number;
        }
      | {
          data: {
            activeCalls: number;
            inProgress: number;
            completed: number;
            slaBreachRisk: number;
          };
        }
    >("/api/customer-service-requests/management-overview");
    return unwrapResponse(res);
  }

  /**
   * Retrieves lightweight KPIs for Service List overview cards.
   * GET /api/customer-service-requests/overview
   */
  async getOverview(): Promise<{
    total: number;
    scheduled: number;
    inProgress: number;
    completed: number;
  }> {
    const res = await apiClient.get<
      | {
          total: number;
          scheduled: number;
          inProgress: number;
          completed: number;
        }
      | {
          data: {
            total: number;
            scheduled: number;
            inProgress: number;
            completed: number;
          };
        }
    >("/api/customer-service-requests/overview");
    return unwrapResponse(res);
  }

  /**
   * Retrieves organization-wide aggregate service request KPIs.
   * GET /api/customer-service-requests/stats
   */
  async getStats(): Promise<CustomerServiceRequestStats> {
    const res = await apiClient.get<
      CustomerServiceRequestStats | { data: CustomerServiceRequestStats }
    >("/api/customer-service-requests/stats");
    return unwrapResponse(res);
  }

  /**
   * Retrieves single service request details.
   * GET /api/customer-service-requests/:id
   */
  async getById(id: string): Promise<CustomerServiceRequest | null> {
    if (!id || !UUID_REGEX.test(id)) return null;
    const res = await apiClient.get<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >(`/api/customer-service-requests/${id}`);
    return unwrapResponse(res);
  }

  /**
   * Updates an existing service request.
   * PUT /api/customer-service-requests/:id
   */
  async update(
    id: string,
    payload: UpdateCustomerServiceRequestPayload
  ): Promise<CustomerServiceRequest | null> {
    if (!id || !UUID_REGEX.test(id)) return null;
    const res = await apiClient.put<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >(`/api/customer-service-requests/${id}`, payload);
    return unwrapResponse(res);
  }

  /**
   * Assigns a field technician to a service request.
   * PUT /api/customer-service-requests/:id/assign
   */
  async assignTechnician(
    id: string,
    payload: AssignServiceRequestTechnicianPayload
  ): Promise<CustomerServiceRequest | null> {
    if (!id || !UUID_REGEX.test(id)) return null;
    const res = await apiClient.put<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >(`/api/customer-service-requests/${id}/assign`, payload);
    return unwrapResponse(res);
  }

  /**
   * Updates lifecycle status of a service request.
   * PUT /api/customer-service-requests/:id/status
   */
  async updateStatus(
    id: string,
    payload: UpdateServiceRequestStatusPayload
  ): Promise<CustomerServiceRequest | null> {
    if (!id || !UUID_REGEX.test(id)) return null;
    const res = await apiClient.put<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >(`/api/customer-service-requests/${id}/status`, payload);
    return unwrapResponse(res);
  }

  /**
   * Completes and closes a service call with spare parts consumption, billing invoice creation, due payment tracking, and technician cash reconciliation.
   * POST /api/customer-service-requests/:id/closure
   */
  async completeAndClose(
    id: string,
    payload: CompleteAndCloseServiceRequestPayload
  ): Promise<CustomerServiceRequest> {
    if (!id || !UUID_REGEX.test(id)) {
      throw new Error("Invalid service request ID format");
    }
    const res = await apiClient.post<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >(`/api/customer-service-requests/${id}/closure`, payload);
    return unwrapResponse(res);
  }

  /**
   * Updates an already-completed service call closure, reconciling spare parts, invoice, payment, due balance, and cash handover.
   * PUT /api/customer-service-requests/:id/closure
   */
  async updateClosure(
    id: string,
    payload: CompleteAndCloseServiceRequestPayload
  ): Promise<CustomerServiceRequest> {
    if (!id || !UUID_REGEX.test(id)) {
      throw new Error("Invalid service request ID format");
    }
    const res = await apiClient.put<
      CustomerServiceRequest | { data: CustomerServiceRequest }
    >(`/api/customer-service-requests/${id}/closure`, payload);
    return unwrapResponse(res);
  }

  /**
   * Soft-deletes a service request.
   * DELETE /api/customer-service-requests/:id
   */
  async delete(id: string): Promise<{ success: boolean }> {
    if (!id || !UUID_REGEX.test(id)) return { success: false };
    return apiClient.delete<{ success: boolean }>(`/api/customer-service-requests/${id}`);
  }
}

export const customerServiceRequestService = new CustomerServiceRequestServiceClass();
