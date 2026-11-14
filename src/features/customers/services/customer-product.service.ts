import { apiClient } from "@/services/api/api-client";
import type {
  CustomerProduct,
  CreateCustomerProductInput,
  UpdateCustomerProductInput,
  CustomerProductListResult,
  ListCustomerProductsParams,
} from "@/types/customer-product.types";

class CustomerProductService {
  /**
   * Registers a customer product (either catalog product or existing brand device)
   * POST /api/customer-products
   */
  async create(input: CreateCustomerProductInput): Promise<CustomerProduct> {
    return apiClient.post<CustomerProduct>(
      "/api/customer-products",
      input
    );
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
    if ("data" in res && res.data && typeof res.data === "object" && "data" in res.data) {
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
      if (Array.isArray(res)) return res;
      if (res && "data" in res && Array.isArray(res.data)) return res.data;
      return [];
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
    return apiClient.get<CustomerProduct>(`/api/customer-products/${id}`);
  }

  /**
   * Updates an existing customer product
   * PUT /api/customer-products/:id
   */
  async update(id: string, input: UpdateCustomerProductInput): Promise<CustomerProduct> {
    return apiClient.put<CustomerProduct>(
      `/api/customer-products/${id}`,
      input
    );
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
