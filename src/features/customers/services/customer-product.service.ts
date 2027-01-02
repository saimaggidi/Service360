import { apiClient, unwrapApiData } from "@/services/api/api-client";
import type {
  CustomerProduct,
  CreateCustomerProductInput,
  UpdateCustomerProductInput,
  CustomerProductListResult,
  ListCustomerProductsParams,
  ServiceScheduleCounts,
  ServiceScheduleFilterOptions,
  ServiceScheduleQuery,
  ServiceScheduleResponse,
} from "@/types/customer-product.types";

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

export interface CustomerProductServiceOption {
  id: string;
  productId: string | null;
  productName: string;
  categoryName?: string | null;
  serialNumber: string | null;
  warrantyStartDate: string | null;
  warrantyEndDate: string | null;
  warrantyStatus: string | null;
  amcContractNumber: string | null;
  amcPlanName: string | null;
  amcStatus: string | null;
  amcStartDate: string | null;
  amcEndDate: string | null;
  amcTotalVisits?: number;
  amcCompletedVisits?: number;
  warrantyTotalVisits?: number;
  warrantyCompletedVisits?: number;
}

export interface CustomerProductSummaryItem {
  id: string;
  customerId: string;
  productId: string | null;
  categoryId?: string | null;
  productType: string;
  productName: string;
  productCategoryName?: string | null;
  brand: string | null;
  modelName: string | null;
  sku: string | null;
  serialNumber: string | null;
  quantity: number;
  price: number;
  invoiceNumber: string | null;
  purchaseDate: string | null;
  purchaseYear: string | null;
  imageUrl: string | null;
  installedImageUrl?: string | null;
  installationRequired: boolean;
  installationStatus: string | null;
  registrationStatus: string | null;
  warrantyCode: string | null;
  warrantyTimeline: string | null;
  warrantyStartDate: string | null;
  warrantyEndDate: string | null;
  amcStatus: string | null;
  amcPlanName: string | null;
  amcPlanCoverage: string | null;
  amcContractNumber: string | null;
  amcStartDate?: string | null;
  amcEndDate?: string | null;
  amcTotalVisits?: number | null;
  amcCompletedVisits?: number | null;
  amcValidityMonths?: number | null;
  referenceBy?: string | null;
  unitIndex?: number | null;
  installationDate?: string | null;
  installationTimeSlot?: string | null;
  installationTechnicianId?: string | null;
  installationTechnicianName?: string | null;
  installationNote?: string | null;
  installationCompletedAt?: number | null;
  installationApprovalStatus?: string | null;
  firstServiceDate?: string | null;
  nextServiceDate?: string | null;
  lastCompletedServiceDate?: string | null;
  serviceIntervalMonths?: number | null;
  lastServiceDate?: string | null;
  openServiceDate?: string | null;
  notes?: string | null;
}

class CustomerProductService {
  /**
   * Generates a guaranteed-unique serial number for the active organization
   * GET /api/customer-products/generate-serial
   */
  async generateSerial(prefix?: string): Promise<string> {
    const res = await apiClient.get<{ serialNumber: string } | { data: { serialNumber: string } }>(
      "/api/customer-products/generate-serial",
      prefix ? { prefix } : undefined,
    );
    const data = unwrapResponse(res);
    return data.serialNumber;
  }

  /**
   * Registers a customer product (either catalog product or existing brand device)
   * POST /api/customer-products
   */
  async create(input: CreateCustomerProductInput): Promise<CustomerProduct> {
    const res = await apiClient.post<CustomerProduct | { data: CustomerProduct }>(
      "/api/customer-products",
      input
    );
    return unwrapResponse(res);
  }

  /**
   * Fetches paginated, filterable list of customer products
   * GET /api/customer-products
   */
  async list(params?: ListCustomerProductsParams): Promise<CustomerProductListResult> {
    const res = await apiClient.get<CustomerProductListResult | { data: CustomerProductListResult }>(
      "/api/customer-products",
      params as Record<string, string | number | boolean | undefined>
    );
    if ("data" in res && res.data && typeof res.data === "object" && "total" in res.data) {
      return res.data as CustomerProductListResult;
    }
    return res as CustomerProductListResult;
  }

  /**
   * Fetches all products owned/registered for a specific customer
   * GET /api/customer-products/customer/:customerId
   */
  async listByCustomer(customerId: string): Promise<CustomerProduct[]> {
    try {
      const res = await apiClient.get<CustomerProduct[] | { data: CustomerProduct[] }>(
        `/api/customer-products/customer/${customerId}`
      );
      const unwrapped = unwrapResponse(res);
      return Array.isArray(unwrapped) ? unwrapped : [];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CustomerProductService] Failed to load products for customer ${customerId}:`, msg);
      return [];
    }
  }

  /**
   * Retrieves lightweight product cards + AMC badge summary for Customer Profile Products tab
   * GET /api/customer-products/customer/:customerId/summary
   */
  async getSummaryByCustomer(customerId: string): Promise<CustomerProductSummaryItem[]> {
    try {
      const res = await apiClient.get<
        CustomerProductSummaryItem[] | { data?: CustomerProductSummaryItem[] | null }
      >(`/api/customer-products/customer/${encodeURIComponent(customerId)}/summary`);
      const data = unwrapApiData(res);
      return Array.isArray(data) ? data : [];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CustomerProductService] Failed to load product summary for customer ${customerId}:`, msg);
      return [];
    }
  }

  /**
   * Retrieves lightweight customer products + active warranty/AMC coverage for service dropdowns
   * GET /api/customer-products/customer/:customerId/options
   */
  async getOptionsByCustomer(customerId: string): Promise<CustomerProductServiceOption[]> {
    try {
      const res = await apiClient.get<
        CustomerProductServiceOption[] | { data?: CustomerProductServiceOption[] | null }
      >(`/api/customer-products/customer/${encodeURIComponent(customerId)}/options`);
      const data = unwrapApiData(res);
      return Array.isArray(data) ? data : [];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CustomerProductService] Failed to load product options for customer ${customerId}:`, msg);
      return [];
    }
  }

  /**
   * Retrieves single product detail by ID
   * GET /api/customer-products/:id
   */
  async getById(id: string): Promise<CustomerProduct> {
    const res = await apiClient.get<CustomerProduct | { data: CustomerProduct }>(`/api/customer-products/${id}`);
    return unwrapResponse(res);
  }

  /**
   * Updates an existing customer product
   * PUT /api/customer-products/:id
   */
  async update(id: string, input: UpdateCustomerProductInput): Promise<CustomerProduct> {
    const res = await apiClient.put<CustomerProduct | { data: CustomerProduct }>(
      `/api/customer-products/${id}`,
      input
    );
    return unwrapResponse(res);
  }

  /**
   * Soft-deletes a customer product
   * DELETE /api/customer-products/:id
   */
  async delete(id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/api/customer-products/${id}`);
  }

  /**
   * Fetches separate lightweight tab counts for Service List
   * GET /api/customer-products/service-schedule/counts
   */
  async getServiceScheduleCounts(params?: ServiceScheduleQuery): Promise<ServiceScheduleCounts> {
    const queryParams: Record<string, string | number | boolean | undefined> = {
      search: params?.search || undefined,
      zoneId: params?.zoneId || undefined,
      area: params?.area || undefined,
      productName: params?.productName || undefined,
      productCategoryId: params?.productCategoryId || undefined,
      categoryId: params?.categoryId || undefined,
      customerTypeId: params?.customerTypeId || undefined,
      duePeriod: params?.duePeriod,
      fromDate: params?.fromDate || undefined,
      toDate: params?.toDate || undefined,
    };
    const res = await apiClient.get<ServiceScheduleCounts | { data: ServiceScheduleCounts }>(
      "/api/customer-products/service-schedule/counts",
      queryParams
    );
    return unwrapResponse(res);
  }

  /**
   * Fetches separate filter dropdown options for Service List
   * GET /api/customer-products/service-schedule/filter-options
   */
  async getServiceScheduleFilterOptions(): Promise<ServiceScheduleFilterOptions> {
    const res = await apiClient.get<ServiceScheduleFilterOptions | { data: ServiceScheduleFilterOptions }>(
      "/api/customer-products/service-schedule/filter-options"
    );
    return unwrapResponse(res);
  }

  /**
   * Fetches product-level service schedule (AMC, Warranty, Paid, Pending/Missed)
   * GET /api/customer-products/service-schedule
   */
  async getServiceSchedule(
    params?: ServiceScheduleQuery & { includeMeta?: boolean },
  ): Promise<ServiceScheduleResponse> {
    const queryParams: Record<string, string | number | boolean | undefined> = {
      tab: params?.tab,
      search: params?.search || undefined,
      zoneId: params?.zoneId || undefined,
      area: params?.area || undefined,
      productName: params?.productName || undefined,
      productCategoryId: params?.productCategoryId || undefined,
      categoryId: params?.categoryId || undefined,
      customerTypeId: params?.customerTypeId || undefined,
      duePeriod: params?.duePeriod,
      fromDate: params?.fromDate || undefined,
      toDate: params?.toDate || undefined,
      page: params?.page,
      limit: params?.limit,
      exportAll: params?.exportAll ? true : undefined,
      includeMeta: params?.includeMeta === false ? false : undefined,
      sortBy: params?.sortBy || undefined,
      sortOrder: params?.sortOrder || undefined,
    };
    const res = await apiClient.get<ServiceScheduleResponse | { data: ServiceScheduleResponse }>(
      "/api/customer-products/service-schedule",
      queryParams
    );
    return unwrapResponse(res);
  }

  /**
   * Manually updates Next Service Date for a customer product without creating a service record
   * PATCH /api/customer-products/:id/next-service-date
   */
  async updateNextServiceDate(
    customerProductId: string,
    input: { nextServiceDate: string; reason?: string },
  ): Promise<{ customerProductId: string; previousDate: string | null; nextServiceDate: string }> {
    const res = await apiClient.patch<
      | { customerProductId: string; previousDate: string | null; nextServiceDate: string }
      | { data: { customerProductId: string; previousDate: string | null; nextServiceDate: string } }
    >(`/api/customer-products/${encodeURIComponent(customerProductId)}/next-service-date`, input);
    return unwrapResponse(res);
  }

  /**
   * Fetches Next Service Date change audit history for a customer product
   * GET /api/customer-products/:id/next-service-date-history
   */
  async getNextServiceDateHistory(customerProductId: string): Promise<
    Array<{
      historyId: string;
      serviceCategory: string;
      previousDate: string | null;
      newDate: string;
      changeSource: string;
      reason: string | null;
      changedBy: string | null;
      changedAt: number;
      serviceRequestId: string | null;
    }>
  > {
    const res = await apiClient.get<{ data?: unknown[] } | unknown[]>(
      `/api/customer-products/${encodeURIComponent(customerProductId)}/next-service-date-history`,
    );
    const data = unwrapApiData(res);
    return Array.isArray(data)
      ? (data as Array<{
          historyId: string;
          serviceCategory: string;
          previousDate: string | null;
          newDate: string;
          changeSource: string;
          reason: string | null;
          changedBy: string | null;
          changedAt: number;
          serviceRequestId: string | null;
        }>)
      : [];
  }
}

export const customerProductService = new CustomerProductService();
