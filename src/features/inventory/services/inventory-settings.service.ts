import { apiClient, unwrapApiData } from "@/services/api/api-client";

export type InventoryTrackingMode = "normal" | "batch";
export type BatchAllocationStrategy = "FEFO" | "MANUAL";
export type BatchItemType = "product" | "spare_part";

export interface InventorySettingsDto {
  trackingMode: InventoryTrackingMode;
  defaultAllocationStrategy: BatchAllocationStrategy;
  allowManualBatchSelection: boolean;
  blockExpiredSales: boolean;
  expiryAlertDays: number;
  updatedBy: string | null;
  updatedDate: number | null;
}

export interface UpdateInventorySettingsInput {
  trackingMode?: InventoryTrackingMode;
  defaultAllocationStrategy?: BatchAllocationStrategy;
  allowManualBatchSelection?: boolean;
  blockExpiredSales?: boolean;
  expiryAlertDays?: number;
}

export interface InventoryBatchDto {
  batchId: string;
  itemType: BatchItemType;
  productId: string | null;
  sparePartId: string | null;
  itemName: string;
  itemCode: string | null;
  sku: string | null;
  batchNumber: string;
  supplierId: string | null;
  supplierName: string | null;
  purchaseOrderId: string | null;
  poCode: string | null;
  manufacturingDate: string | null;
  expiryDate: string | null;
  purchasePrice: number;
  mrp: number;
  initialQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  status: string;
  isExpired: boolean;
  daysToExpiry: number | null;
  notes: string | null;
  createdDate: number;
  updatedDate: number;
}

export interface BatchSummaryDto {
  activeBatches: number;
  totalAvailableQty: number;
  expiringSoonBatches: number;
  expiringSoonQty: number;
  expiredBatches: number;
  expiredQty: number;
  expiryAlertDays: number;
}

export interface BatchListResponse {
  data: InventoryBatchDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListBatchesParams {
  page?: number;
  limit?: number;
  search?: string;
  itemType?: BatchItemType;
  productId?: string;
  sparePartId?: string;
  supplierId?: string;
  status?: string;
  expiringWithinDays?: number;
  includeExpired?: boolean;
  includeDepleted?: boolean;
}

export interface ReconcileBatchPayload {
  newAvailableQuantity: number;
  reason: string;
  adjustmentType?: "CORRECTION" | "DAMAGED" | "EXPIRED" | "MISSING" | "INTERNAL_USE";
  remarks?: string | null;
}

export interface OpeningBatchAllocationPayload {
  itemType: BatchItemType;
  productId?: string | null;
  sparePartId?: string | null;
  batchNumber: string;
  manufacturingDate?: string | null;
  expiryDate?: string | null;
  quantity: number;
  purchasePrice?: number;
  mrp?: number;
  notes?: string | null;
}

export const DEFAULT_INVENTORY_SETTINGS: InventorySettingsDto = {
  trackingMode: "normal",
  defaultAllocationStrategy: "FEFO",
  allowManualBatchSelection: true,
  blockExpiredSales: true,
  expiryAlertDays: 30,
  updatedBy: null,
  updatedDate: null,
};

export const inventorySettingsService = {
  async getSettings(): Promise<InventorySettingsDto> {
    const res = await apiClient.get<{ data?: InventorySettingsDto }>("/api/inventory/settings");
    const data = unwrapApiData<InventorySettingsDto>(res);
    return data ?? { ...DEFAULT_INVENTORY_SETTINGS };
  },

  async updateSettings(payload: UpdateInventorySettingsInput): Promise<InventorySettingsDto> {
    const res = await apiClient.put<{ data?: InventorySettingsDto }>("/api/inventory/settings", payload);
    return unwrapApiData<InventorySettingsDto>(res);
  },

  async getBatchSummary(): Promise<BatchSummaryDto> {
    const res = await apiClient.get<{ data?: BatchSummaryDto }>("/api/inventory/batches/summary");
    return unwrapApiData<BatchSummaryDto>(res);
  },

  async getExpiryAlerts(days?: number): Promise<InventoryBatchDto[]> {
    const query = days !== undefined ? `?days=${encodeURIComponent(String(days))}` : "";
    const res = await apiClient.get<{ data?: InventoryBatchDto[] }>(`/api/inventory/batches/expiry-alerts${query}`);
    return unwrapApiData<InventoryBatchDto[]>(res) ?? [];
  },

  async getEligibleBatches(
    itemType: BatchItemType,
    itemId: string,
  ): Promise<InventoryBatchDto[]> {
    const qs = new URLSearchParams({ itemType, itemId }).toString();
    const res = await apiClient.get<{ data?: InventoryBatchDto[] }>(`/api/inventory/batches/eligible?${qs}`);
    return unwrapApiData<InventoryBatchDto[]>(res) ?? [];
  },

  async listBatches(params: ListBatchesParams = {}): Promise<BatchListResponse> {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(Math.min(100, params.limit)));
    if (params.search?.trim()) qs.set("search", params.search.trim());
    if (params.itemType) qs.set("itemType", params.itemType);
    if (params.productId) qs.set("productId", params.productId);
    if (params.sparePartId) qs.set("sparePartId", params.sparePartId);
    if (params.supplierId) qs.set("supplierId", params.supplierId);
    if (params.status) qs.set("status", params.status);
    if (params.expiringWithinDays !== undefined) {
      qs.set("expiringWithinDays", String(params.expiringWithinDays));
    }
    if (params.includeExpired === false) qs.set("includeExpired", "false");
    if (params.includeDepleted === false) qs.set("includeDepleted", "false");

    const res = await apiClient.get<Record<string, unknown>>(
      `/api/inventory/batches?${qs.toString()}`,
    );
    const rawData = res?.data;
    const nested =
      rawData && typeof rawData === "object" && !Array.isArray(rawData)
        ? (rawData as Record<string, unknown>)
        : null;
    const rows = Array.isArray(rawData)
      ? (rawData as InventoryBatchDto[])
      : nested && Array.isArray(nested.data)
        ? (nested.data as InventoryBatchDto[])
        : [];
    const meta = nested ?? res ?? {};
    return {
      data: rows,
      total: Number(meta.total ?? rows.length),
      page: Number(meta.page ?? 1),
      limit: Number(meta.limit ?? 25),
      totalPages: Number(meta.totalPages ?? 1),
    };
  },

  async reconcileBatch(
    batchId: string,
    payload: ReconcileBatchPayload,
  ): Promise<InventoryBatchDto> {
    const res = await apiClient.post<{ data?: InventoryBatchDto }>(
      `/api/inventory/batches/${batchId}/reconcile`,
      payload,
    );
    return unwrapApiData<InventoryBatchDto>(res);
  },

  async allocateOpeningStock(
    payload: OpeningBatchAllocationPayload,
  ): Promise<InventoryBatchDto> {
    const res = await apiClient.post<{ data?: InventoryBatchDto }>(
      "/api/inventory/batches/opening-allocation",
      payload,
    );
    return unwrapApiData<InventoryBatchDto>(res);
  },
};
