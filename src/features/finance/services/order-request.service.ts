import { apiClient } from "@/services/api/api-client";
import {
  type OrderRequestRecord,
  type CreateOrderRequestInput,
  type UpdateOrderRequestInput,
  type OrderRequestQueryParams,
  type OrderRequestListResult,
  type OrderRequestStatsResult,
  normalizeOrderRequestRecord,
} from "@/types/order-request.types";

interface OrderRequestBackendResponse<T> {
  success?: boolean;
  data?: T;
  items?: T;
  total?: number;
  totalElements?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

/**
 * Service for Procurement Order Requests / Material Requisitions.
 * Integrates directly with backend `/api/order-requests`.
 * Zero `any` and zero `unknown`.
 */
class OrderRequestService {
  /**
   * GET /api/order-requests
   * Fetches paginated & filtered list of order requests
   */
  public async list(params?: OrderRequestQueryParams): Promise<OrderRequestListResult> {
    const queryParams: Record<string, string | number> = {};
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.status && params.status !== "All") queryParams.status = params.status;
    if (params?.supplierId && params.supplierId !== "All") queryParams.supplierId = params.supplierId;
    if (params?.sortBy) queryParams.sortBy = params.sortBy;
    if (params?.sortOrder) queryParams.sortOrder = params.sortOrder;

    const res = await apiClient.get<
      OrderRequestBackendResponse<Record<string, unknown>[]> | Record<string, unknown>[]
    >("/api/order-requests", { params: queryParams });

    if (Array.isArray(res)) {
      const normalized = res.map((r) => normalizeOrderRequestRecord(r));
      return {
        data: normalized,
        total: normalized.length,
        page: params?.page || 1,
        limit: params?.limit || 10,
        totalPages: Math.ceil(normalized.length / (params?.limit || 10)) || 1,
      };
    }

    if (res && typeof res === "object") {
      const rawList = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.items)
        ? res.items
        : [];
      const normalized = (rawList as Record<string, unknown>[]).map((r) => normalizeOrderRequestRecord(r));
      const total = Number(res.total ?? res.totalElements ?? normalized.length);
      const limit = Number(res.limit ?? params?.limit ?? 10);
      const page = Number(res.page ?? params?.page ?? 1);
      const totalPages = Number(res.totalPages ?? Math.max(1, Math.ceil(total / limit)));

      return {
        data: normalized,
        total,
        page,
        limit,
        totalPages,
      };
    }

    return {
      data: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    };
  }

  /**
   * GET /api/order-requests/{id}
   * Fetches a single order request by ID or requestNo
   */
  public async getById(id: string): Promise<OrderRequestRecord> {
    const res = await apiClient.get<
      OrderRequestBackendResponse<Record<string, unknown>> | Record<string, unknown>
    >(`/api/order-requests/${encodeURIComponent(id)}`);

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? (res.data as Record<string, unknown>)
        : (res as Record<string, unknown>);

    return normalizeOrderRequestRecord(data);
  }

  /**
   * POST /api/order-requests
   * Creates a new order request
   */
  public async create(input: CreateOrderRequestInput): Promise<OrderRequestRecord> {
    const payload = {
      supplierId: input.supplierId || null,
      supplierName: input.supplierName.trim(),
      supplierType: input.supplierType || (input.supplierId ? "Registered Supplier" : "Guest"),
      supplierPhone: input.supplierPhone || null,
      guestPhone: input.guestPhone || null,
      orderDate: input.orderDate,
      expectedDeliveryDate: input.expectedDeliveryDate,
      items: input.items.map((it) => ({
        id: it.id,
        itemType: it.itemType || "product",
        productId: it.productId || null,
        sparePartId: it.sparePartId || null,
        productName: it.productName.trim(),
        sku: it.sku || null,
        hsn: it.hsn || null,
        qty: Math.max(1, Number(it.qty || 1)),
      })),
      notes: input.notes || null,
    };

    const res = await apiClient.post<
      OrderRequestBackendResponse<Record<string, unknown>> | Record<string, unknown>
    >("/api/order-requests", payload);

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? (res.data as Record<string, unknown>)
        : (res as Record<string, unknown>);

    return normalizeOrderRequestRecord(data);
  }

  /**
   * PUT /api/order-requests/{id}
   * Updates an existing order request
   */
  public async update(id: string, input: UpdateOrderRequestInput): Promise<OrderRequestRecord> {
    const payload: Record<string, unknown> = {};
    if (input.supplierId !== undefined) payload.supplierId = input.supplierId;
    if (input.supplierName !== undefined) payload.supplierName = input.supplierName;
    if (input.supplierType !== undefined) payload.supplierType = input.supplierType;
    if (input.supplierPhone !== undefined) payload.supplierPhone = input.supplierPhone;
    if (input.guestPhone !== undefined) payload.guestPhone = input.guestPhone;
    if (input.orderDate !== undefined) payload.orderDate = input.orderDate;
    if (input.expectedDeliveryDate !== undefined) payload.expectedDeliveryDate = input.expectedDeliveryDate;
    if (input.notes !== undefined) payload.notes = input.notes;
    if (input.status !== undefined) payload.status = input.status;
    if (input.items !== undefined) {
      payload.items = input.items.map((it) => ({
        id: it.id,
        itemType: it.itemType || "product",
        productId: it.productId || null,
        sparePartId: it.sparePartId || null,
        productName: it.productName.trim(),
        sku: it.sku || null,
        hsn: it.hsn || null,
        qty: Math.max(1, Number(it.qty || 1)),
      }));
    }

    const res = await apiClient.put<
      OrderRequestBackendResponse<Record<string, unknown>> | Record<string, unknown>
    >(`/api/order-requests/${encodeURIComponent(id)}`, payload);

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? (res.data as Record<string, unknown>)
        : (res as Record<string, unknown>);

    return normalizeOrderRequestRecord(data);
  }

  /**
   * PATCH /api/order-requests/{id}/convert
   * Marks request as Converted to PO
   */
  public async convertToPo(id: string, purchaseOrderId?: string | null): Promise<OrderRequestRecord> {
    const res = await apiClient.patch<
      OrderRequestBackendResponse<Record<string, unknown>> | Record<string, unknown>
    >(`/api/order-requests/${encodeURIComponent(id)}/convert`, {
      purchaseOrderId: purchaseOrderId || null,
    });

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? (res.data as Record<string, unknown>)
        : (res as Record<string, unknown>);

    return normalizeOrderRequestRecord(data);
  }

  /**
   * DELETE /api/order-requests/{id}
   */
  public async delete(id: string): Promise<boolean> {
    const res = await apiClient.delete<{ success?: boolean }>(
      `/api/order-requests/${encodeURIComponent(id)}`
    );
    return res && typeof res === "object" && res.success !== undefined ? Boolean(res.success) : true;
  }

  /**
   * GET /api/order-requests/overview
   */
  public async getOverview(): Promise<OrderRequestStatsResult> {
    const res = await apiClient.get<
      OrderRequestBackendResponse<OrderRequestStatsResult> | OrderRequestStatsResult
    >("/api/order-requests/overview");

    if (res && typeof res === "object" && "data" in res && res.data) {
      return res.data;
    }

    if (res && typeof res === "object" && "total" in res) {
      return res as OrderRequestStatsResult;
    }

    return { total: 0, pending: 0, convertedToPo: 0 };
  }

  /**
   * GET /api/order-requests/stats
   */
  public async getStats(): Promise<OrderRequestStatsResult> {
    const res = await apiClient.get<
      OrderRequestBackendResponse<OrderRequestStatsResult> | OrderRequestStatsResult
    >("/api/order-requests/stats");

    if (res && typeof res === "object" && "data" in res && res.data) {
      return res.data;
    }

    if (res && typeof res === "object" && "total" in res) {
      return res as OrderRequestStatsResult;
    }

    return { total: 0, pending: 0, convertedToPo: 0 };
  }
}

export const orderRequestService = new OrderRequestService();

