import { apiClient } from "@/services/api/api-client";
import type {
  ProductWarranty,
  CustomerWarrantyService,
  WarrantyHistoryItem,
  WarrantyHistoryResult,
  AssignWarrantyTechnicianInput,
  RescheduleWarrantyServiceInput,
  StartWarrantyServiceInput,
  CompleteWarrantyServiceInput,
  CancelWarrantyServiceInput,
  OrganizationWarrantiesResponse,
  ListOrganizationWarrantiesParams,
} from "@/types/customer-warranty.types";

function unwrapResponse<T>(res: T | { data: T }): T {
  if (res && typeof res === "object" && "data" in res && (res as { data: T }).data !== undefined && (res as { data: T }).data !== null) {
    return (res as { data: T }).data;
  }
  return res as T;
}

class CustomerWarrantyServiceClass {
  /**
   * Fetches all product warranties and included service schedules for a customer.
   * Auto-generates initial service visits (WS-01..WS-0N) if not yet generated.
   * GET /api/customer-warranties/customer/:customerId
   */
  async getWarrantiesByCustomer(customerId: string): Promise<ProductWarranty[]> {
    const res = await apiClient.get<ProductWarranty[] | { data: ProductWarranty[] }>(
      `/api/customer-warranties/customer/${customerId}`
    );
    const unwrapped = unwrapResponse(res);
    return Array.isArray(unwrapped) ? unwrapped : [];
  }

  /**
   * Fetches service visits for a single customer product.
   * GET /api/customer-warranties/product/:customerProductId/services
   */
  async getServicesByProduct(customerProductId: string): Promise<CustomerWarrantyService[]> {
    const res = await apiClient.get<CustomerWarrantyService[] | { data: CustomerWarrantyService[] }>(
      `/api/customer-warranties/product/${customerProductId}/services`
    );
    const unwrapped = unwrapResponse(res);
    return Array.isArray(unwrapped) ? unwrapped : [];
  }

  /**
   * Fetches consolidated warranty service history across all products for a customer.
   * GET /api/customer-warranties/customer/:customerId/history
   */
  async getHistoryByCustomer(
    customerId: string,
    params?: {
      customerProductId?: string;
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<WarrantyHistoryItem[]> {
    const queryParams: Record<string, string | number | undefined> = {};
    if (params?.customerProductId) queryParams.customerProductId = params.customerProductId;
    if (params?.status && params.status !== "All") queryParams.status = params.status;
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;

    const res = await apiClient.get<WarrantyHistoryItem[] | { data: WarrantyHistoryItem[] }>(
      `/api/customer-warranties/customer/${customerId}/history`,
      queryParams
    );
    const unwrapped = unwrapResponse(res);
    return Array.isArray(unwrapped) ? unwrapped : [];
  }

  /**
   * Assigns a technician to a scheduled warranty service.
   * PUT /api/customer-warranties/services/:serviceId/assign
   */
  async assignTechnician(
    serviceId: string,
    input: AssignWarrantyTechnicianInput
  ): Promise<CustomerWarrantyService> {
    const res = await apiClient.put<CustomerWarrantyService | { data: CustomerWarrantyService }>(
      `/api/customer-warranties/services/${serviceId}/assign`,
      input
    );
    return unwrapResponse(res);
  }

  /**
   * Reschedules a warranty service to a new date.
   * PUT /api/customer-warranties/services/:serviceId/reschedule
   */
  async rescheduleService(
    serviceId: string,
    input: RescheduleWarrantyServiceInput
  ): Promise<CustomerWarrantyService> {
    const res = await apiClient.put<CustomerWarrantyService | { data: CustomerWarrantyService }>(
      `/api/customer-warranties/services/${serviceId}/reschedule`,
      input
    );
    return unwrapResponse(res);
  }

  /**
   * Marks a warranty service In Progress.
   * POST /api/customer-warranties/services/:serviceId/start
   */
  async startService(
    serviceId: string,
    input?: StartWarrantyServiceInput
  ): Promise<CustomerWarrantyService> {
    const res = await apiClient.post<CustomerWarrantyService | { data: CustomerWarrantyService }>(
      `/api/customer-warranties/services/${serviceId}/start`,
      input || {}
    );
    return unwrapResponse(res);
  }

  /**
   * Marks a warranty service Completed.
   * POST /api/customer-warranties/services/:serviceId/complete
   */
  async completeService(
    serviceId: string,
    input?: CompleteWarrantyServiceInput
  ): Promise<CustomerWarrantyService> {
    const res = await apiClient.post<CustomerWarrantyService | { data: CustomerWarrantyService }>(
      `/api/customer-warranties/services/${serviceId}/complete`,
      input || {}
    );
    return unwrapResponse(res);
  }

  /**
   * Cancels a warranty service.
   * POST /api/customer-warranties/services/:serviceId/cancel
   */
  async cancelService(
    serviceId: string,
    input: CancelWarrantyServiceInput
  ): Promise<CustomerWarrantyService> {
    const res = await apiClient.post<CustomerWarrantyService | { data: CustomerWarrantyService }>(
      `/api/customer-warranties/services/${serviceId}/cancel`,
      input
    );
    return unwrapResponse(res);
  }

  /**
   * GET /api/customer-warranties/overview
   * Lightweight KPIs for Warranty Management overview cards.
   */
  async getOverview(): Promise<{
    activeCount: number;
    expiringCount: number;
    expiredCount: number;
    totalRegisteredCount: number;
  }> {
    const res = await apiClient.get<
      | {
          activeCount: number;
          expiringCount: number;
          expiredCount: number;
          totalRegisteredCount: number;
        }
      | {
          data: {
            activeCount: number;
            expiringCount: number;
            expiredCount: number;
            totalRegisteredCount: number;
          };
        }
    >("/api/customer-warranties/overview");
    return unwrapResponse(res);
  }

  /**
   * Fetches organization-wide warranty records with summary stats, live service ratios,
   * and linked customer details for the Warranty Management dashboard.
   * GET /api/customer-warranties
   */
  async getOrganizationWarranties(
    params?: ListOrganizationWarrantiesParams
  ): Promise<OrganizationWarrantiesResponse> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.period) query.set("period", params.period);
    if (params?.startDate) query.set("startDate", params.startDate);
    if (params?.endDate) query.set("endDate", params.endDate);
    if (params?.search) query.set("search", params.search);
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    const endpoint = `/api/customer-warranties${qs ? `?${qs}` : ""}`;
    const res = await apiClient.get<OrganizationWarrantiesResponse | { data: OrganizationWarrantiesResponse }>(endpoint);
    return unwrapResponse(res);
  }
}

export const customerWarrantyService = new CustomerWarrantyServiceClass();

