import { apiClient } from "@/services/api/api-client";
import type {
  CustomerProduct,
  CreateCustomerProductInput,
  UpdateCustomerProductInput,
  CustomerProductListResult,
  ListCustomerProductsParams,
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

class CustomerProductService {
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
}

export const customerProductService = new CustomerProductService();
