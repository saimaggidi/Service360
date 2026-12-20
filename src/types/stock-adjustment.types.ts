export interface StockAdjustmentRecord {
  id: string; // e.g. "SA-0001" or UUID
  adjustmentNumber: string; // "SA-0001"
  itemId: string;
  itemCode: string;
  itemName: string;
  itemType: "product" | "spare";
  sku?: string;
  brand?: string;
  uom: string;
  damagedQuantity: number;
  previousStock: number;
  remainingStock: number;
  reason: string;
  adjustedBy: string; // e.g. "Admin"
  status: "Completed";
  createdAt: string; // ISO date string
  attachmentName?: string;
  attachmentUrl?: string; // Data URL for attached damage photo
}

export interface CreateStockAdjustmentInput {
  itemId: string;
  itemCode: string;
  itemName: string;
  itemType?: "product" | "spare";
  sku?: string;
  brand?: string;
  uom: string;
  damagedQuantity: number;
  previousStock: number;
  reason: string;
  remarks?: string;
  adjustedBy?: string;
  attachmentName?: string;
  attachmentUrl?: string;
}

export interface StockAdjustmentApiDto {
  stockAdjustmentId: string;
  adjustmentNumber: string;
  organizationId: string;
  itemType: "product" | "spare_part";
  itemId: string;
  productId: string | null;
  sparePartId: string | null;
  itemName: string;
  itemCode: string;
  sku: string | null;
  brand: string | null;
  uom: string;
  adjustmentType: string;
  quantity: number;
  reason: string;
  remarks: string | null;
  attachmentUrl: string | null;
  previousOnHandQuantity: number;
  newOnHandQuantity: number;
  previousAvailableQuantity: number;
  newAvailableQuantity: number;
  previousDamagedQuantity: number;
  newDamagedQuantity: number;
  status: string;
  adjustedBy: string;
  createdDate: number;
  updatedDate: number;
  createdAt: string;
}

export interface StockAdjustmentListApiResponse {
  success: boolean;
  data: StockAdjustmentApiDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface StockAdjustmentSingleApiResponse {
  success: boolean;
  data: StockAdjustmentApiDto;
}
