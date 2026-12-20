import { apiClient } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import type {
  StockAdjustmentRecord,
  CreateStockAdjustmentInput,
  StockAdjustmentApiDto,
  StockAdjustmentListApiResponse,
  StockAdjustmentSingleApiResponse,
} from "@/types/stock-adjustment.types";

function mapDtoToRecord(dto: StockAdjustmentApiDto): StockAdjustmentRecord {
  const itemType = dto.itemType === "spare_part" ? "spare" : "product";
  const itemId = dto.itemId || dto.productId || dto.sparePartId || "";
  const isoDate = dto.createdAt || (dto.createdDate ? new Date(dto.createdDate * 1000).toISOString() : new Date().toISOString());

  return {
    id: dto.stockAdjustmentId || dto.adjustmentNumber,
    adjustmentNumber: dto.adjustmentNumber,
    itemId,
    itemCode: dto.itemCode || "—",
    itemName: dto.itemName || "Product",
    itemType,
    sku: dto.sku || "—",
    brand: dto.brand || "—",
    uom: dto.uom || "PCS",
    damagedQuantity: dto.quantity,
    previousStock: dto.previousOnHandQuantity,
    remainingStock: dto.newOnHandQuantity,
    reason: dto.reason,
    adjustedBy: dto.adjustedBy || "Admin",
    status: "Completed",
    createdAt: isoDate,
    attachmentUrl: dto.attachmentUrl || undefined,
  };
}

class StockAdjustmentService {
  private repo = new StorageRepository<StockAdjustmentRecord>("stock_adjustments", []);
  private fetchedItems = new Set<string>();

  constructor() {
    if (typeof window !== "undefined") {
      const reset = () => {
        this.fetchedItems.clear();
      };
      window.addEventListener("auth:logout", reset);
      window.addEventListener("storage-org-cache-cleared", reset);
    }
  }

  public getAll(): StockAdjustmentRecord[] {
    return this.repo.getAll();
  }

  public getAdjustmentsForItem(itemId: string, _itemCode?: string): StockAdjustmentRecord[] {
    if (itemId && !this.fetchedItems.has(itemId)) {
      this.fetchedItems.add(itemId);
      this.fetchAdjustmentsForItem(itemId).catch((err) => {
        console.warn("Background fetch of adjustments failed:", err);
      });
    }

    const all = this.getAll();
    return all.filter((a) => String(a.itemId) === String(itemId));
  }

  public async fetchAdjustmentsForItem(itemId: string): Promise<StockAdjustmentRecord[]> {
    try {
      const res = await apiClient.get<StockAdjustmentListApiResponse>(
        `/api/inventory/stock-adjustments?itemId=${encodeURIComponent(itemId)}&limit=100`
      );

      if (res && Array.isArray(res.data)) {
        const records = res.data.map(mapDtoToRecord);
        const existingAll = this.repo.getAll();
        const existingMap = new Map(existingAll.map((r) => [r.id, r]));
        for (const record of records) {
          existingMap.set(record.id, record);
        }
        this.repo.saveAll(Array.from(existingMap.values()));
        return records;
      }
    } catch (err: unknown) {
      console.warn("Live API call to fetch stock adjustments failed, using local cache", err);
    }

    return this.getAdjustmentsForItem(itemId);
  }

  public getAdjustmentById(id: string): StockAdjustmentRecord | undefined {
    return this.repo.getById(id);
  }

  public generateAdjustmentNumber(): string {
    const all = this.getAll();
    let maxNum = 0;
    for (const item of all) {
      const match = item.adjustmentNumber.match(/SA-(\d+)/i);
      if (match && match[1]) {
        const val = parseInt(match[1], 10);
        if (!isNaN(val) && val > maxNum) {
          maxNum = val;
        }
      }
    }
    const nextNum = maxNum + 1;
    return `SA-${String(nextNum).padStart(4, "0")}`;
  }

  public async createAdjustment(input: CreateStockAdjustmentInput): Promise<StockAdjustmentRecord> {
    const isSpare = input.itemType === "spare";

    const payload = {
      itemId: input.itemId,
      itemType: isSpare ? "spare_part" : "product",
      damagedQuantity: input.damagedQuantity,
      reason: input.reason.trim(),
      remarks: input.remarks?.trim() || input.reason.trim(),
      attachmentUrl: input.attachmentUrl || null,
      attachmentName: input.attachmentName || null,
      adjustmentType: "DAMAGED",
    };

    const response = await apiClient.post<StockAdjustmentSingleApiResponse>(
      "/api/inventory/stock-adjustments",
      payload
    );

    if (!response || !response.data) {
      throw new Error("Stock adjustment failed: server returned no record.");
    }

    const record = mapDtoToRecord(response.data);
    record.attachmentName = input.attachmentName;
    if (input.attachmentUrl) record.attachmentUrl = input.attachmentUrl;
    this.repo.create(record);
    return record;
  }

  public subscribe(callback: (items: StockAdjustmentRecord[]) => void): () => void {
    return this.repo.subscribe(callback);
  }
}

export const stockAdjustmentService = new StockAdjustmentService();
