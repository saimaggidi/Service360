import { apiClient } from "@/services/api/api-client";
import type {
  ExchangeTransaction,
  CreateExchangeInput,
  UpdateExchangeInput,
  ExchangeQueryParams,
} from "@/types/exchange.types";

class ExchangeService {
  /**
   * GET /api/exchange-transactions
   * Lists exchange records with filtering by organization, customer, status, or search term
   */
  async list(params?: ExchangeQueryParams): Promise<{
    data: ExchangeTransaction[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const res = await apiClient.get<
        | { success: boolean; data: ExchangeTransaction[]; total: number; page: number; limit: number }
        | ExchangeTransaction[]
      >("/api/exchange-transactions", params as Record<string, string | number | boolean | undefined>);

      if (res && "data" in res && Array.isArray(res.data)) {
        return {
          data: res.data,
          total: res.total ?? res.data.length,
          page: res.page ?? 1,
          limit: res.limit ?? 50,
        };
      }
      if (Array.isArray(res)) {
        return { data: res, total: res.length, page: 1, limit: res.length };
      }
      return { data: [], total: 0, page: 1, limit: 50 };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[ExchangeService] list failed:", msg);
      return { data: [], total: 0, page: 1, limit: 50 };
    }
  }

  /**
   * GET /api/exchange-transactions?customerId=:customerId
   * Fetches exchange history for a specific customer
   */
  async listByCustomer(customerId: string): Promise<ExchangeTransaction[]> {
    if (!customerId) return [];
    try {
      const result = await this.list({ customerId });
      return result.data || [];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[ExchangeService] listByCustomer failed:", msg);
      return [];
    }
  }

  /**
   * GET /api/exchange-transactions/:id
   * Fetch single exchange transaction
   */
  async getById(id: string): Promise<ExchangeTransaction | null> {
    try {
      const res = await apiClient.get<{ success: boolean; data: ExchangeTransaction } | ExchangeTransaction>(
        `/api/exchange-transactions/${id}`
      );
      if (res && "data" in res && res.data) {
        return res.data;
      }
      return res as ExchangeTransaction;
    } catch {
      return null;
    }
  }

  /**
   * POST /api/exchange-transactions
   * Manually create an exchange transaction
   */
  async create(input: CreateExchangeInput): Promise<ExchangeTransaction> {
    const res = await apiClient.post<{ success: boolean; data: ExchangeTransaction } | ExchangeTransaction>(
      "/api/exchange-transactions",
      input
    );
    if (res && "data" in res && res.data) {
      return res.data;
    }
    return res as ExchangeTransaction;
  }

  /**
   * PATCH /api/exchange-transactions/:id
   * Update status or details of an exchange record
   */
  async update(id: string, patch: UpdateExchangeInput): Promise<ExchangeTransaction> {
    const res = await apiClient.patch<{ success: boolean; data: ExchangeTransaction } | ExchangeTransaction>(
      `/api/exchange-transactions/${id}`,
      patch
    );
    if (res && "data" in res && res.data) {
      return res.data;
    }
    return res as ExchangeTransaction;
  }

  /**
   * DELETE /api/exchange-transactions/:id
   * Soft-delete an exchange record
   */
  async delete(id: string): Promise<boolean> {
    try {
      await apiClient.delete(`/api/exchange-transactions/${id}`);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * POST /api/uploads
   * Upload exchange product image and return persistent URL
   */
  async uploadImage(fileDataUrl: string, filename?: string): Promise<string> {
    try {
      const res = await apiClient.post<{ success: boolean; url: string; filename: string }>(
        "/api/uploads",
        { file: fileDataUrl, filename: filename || "exchange_image.png" }
      );
      if (res && res.url) {
        return res.url;
      }
      return fileDataUrl;
    } catch {
      // Fallback to data URL if upload endpoint is unreachable
      return fileDataUrl;
    }
  }
}

export const exchangeService = new ExchangeService();
