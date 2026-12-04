import { apiClient, unwrapApiData } from "@/services/api/api-client";
import type {
  CustomerSparePart,
  CustomerSparePartsListParams,
  CustomerSparesListApiResponse,
  CreateCustomerSparePartInput,
  UpdateCustomerSparePartInput,
} from "@/types/customer-spare-part.types";

/**
 * Returns the canonical display amount for a tracked spare part:
 * - `null` when bundled with a product (`unitPrice === null && totalPrice === null`)
 * - `number` (`0` for covered replacements, or `totalPrice ?? unitPrice * quantity`)
 */
export function getSparePartDisplayAmount(
  part: Pick<CustomerSparePart, "unitPrice" | "totalPrice" | "salePrice" | "quantity">
): number | null {
  if (
    (part.unitPrice === null || part.unitPrice === undefined) &&
    (part.totalPrice === null || part.totalPrice === undefined)
  ) {
    return null;
  }
  const qty = Math.max(1, Number(part.quantity || 1));
  const unit = Number(part.unitPrice ?? part.salePrice ?? 0);
  return part.totalPrice !== null && part.totalPrice !== undefined ? Number(part.totalPrice) : unit * qty;
}

class CustomerSparePartService {
  async getOverview(): Promise<{
    total: number;
    dueOrUpcoming: number;
    overdue: number;
    completed: number;
  }> {
    type SpareOverviewPayload = {
      total: number;
      dueOrUpcoming: number;
      overdue: number;
      completed: number;
    };
    const res = await apiClient.get<SpareOverviewPayload | { data?: SpareOverviewPayload | null }>(
      "/api/customer-spares/overview"
    );
    const data = unwrapApiData(res);
    return {
      total: Number(data?.total ?? 0),
      dueOrUpcoming: Number(data?.dueOrUpcoming ?? 0),
      overdue: Number(data?.overdue ?? 0),
      completed: Number(data?.completed ?? 0),
    };
  }

  private getStorageKey(customerId: string): string {
    return `customer_spares_${customerId}`;
  }

  private getLocalSpares(customerId: string): CustomerSparePart[] {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(this.getStorageKey(customerId));
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  private saveLocalSpares(customerId: string, spares: CustomerSparePart[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.getStorageKey(customerId), JSON.stringify(spares));
    } catch (e) {
      console.warn("[CustomerSparePartService] LocalStorage error:", e);
    }
  }

  /**
   * Register a new spare part under a customer
   * POST /api/customer-spares
   */
  async create(input: CreateCustomerSparePartInput): Promise<CustomerSparePart> {
    const effUnitPrice =
      input.unitPrice !== undefined ? input.unitPrice : input.salePrice !== undefined ? input.salePrice : null;
    const effQty = Math.max(1, input.quantity || 1);
    const effTotal =
      input.totalPrice !== undefined
        ? input.totalPrice
        : effUnitPrice !== null
        ? effUnitPrice * effQty
        : null;

    // Optimistic / fallback record
    const localRecord: CustomerSparePart = {
      id: `SPT-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: input.customerId,
      customerProductId: input.customerProductId || null,
      sparePartId: input.sparePartId || null,
      salesOrderId: input.salesOrderId || null,
      salesOrderItemId: input.salesOrderItemId || null,
      invoiceNumber: input.invoiceNumber || null,
      partName: input.partName,
      partCode: input.partCode || input.sku || null,
      sku: input.sku || input.partCode || null,
      partCategory: input.partCategory || "General",
      quantity: effQty,
      unitPrice: effUnitPrice,
      salePrice: effUnitPrice,
      totalPrice: effTotal,
      warrantyMonths: input.warrantyMonths || null,
      mappingType: input.mappingType || "DIRECT_SALE",
      parentProductName: input.parentProductName || null,
      saleDate: input.saleDate || new Date().toISOString().split("T")[0],
      replacementDueDate: input.replacementDueDate || null,
      status: input.status || "Installed",
      technicianId: input.technicianId || null,
      technicianName: input.technicianName || null,
      notes: input.notes || null,
      createdDate: Math.floor(Date.now() / 1000),
    };

    try {
      const res = await apiClient.post<CustomerSparePart | { data: CustomerSparePart }>(
        "/api/customer-spares",
        input
      );
      const saved = res && "data" in res && res.data ? (res.data as CustomerSparePart) : (res as CustomerSparePart);
      const unified: CustomerSparePart = {
        ...localRecord,
        ...saved,
        id: saved.id || (saved as { customerSparePartId?: string }).customerSparePartId || localRecord.id,
        unitPrice: saved.unitPrice !== undefined ? saved.unitPrice : effUnitPrice,
        salePrice: saved.unitPrice !== undefined ? saved.unitPrice : effUnitPrice,
        totalPrice: saved.totalPrice !== undefined ? saved.totalPrice : effTotal,
      };

      const existing = this.getLocalSpares(input.customerId || "walkin");
      this.saveLocalSpares(input.customerId || "walkin", [unified, ...existing]);
      return unified;
    } catch (err: unknown) {
      console.warn("[CustomerSparePartService] Server save failed, storing locally:", err);
      const existing = this.getLocalSpares(input.customerId || "walkin");
      this.saveLocalSpares(input.customerId || "walkin", [localRecord, ...existing]);
      return localRecord;
    }
  }

  /**
   * Organization-wide Service Parts Tracker feed (Onboarded, Service Guest, Walk-in).
   * GET /api/customer-spares
   */
  async listAll(params?: CustomerSparePartsListParams): Promise<CustomerSparePart[]> {
    const res = await apiClient.get<CustomerSparesListApiResponse | CustomerSparePart[]>(
      "/api/customer-spares",
      params as Record<string, string | number | boolean | undefined>
    );
    const list = Array.isArray(res) ? res : res && Array.isArray(res.data) ? res.data : [];
    return list.map((item) => ({
      ...item,
      id: item.id || item.customerSparePartId || `SPT-${item.partCode || "PART"}`,
      unitPrice: item.unitPrice !== undefined && item.unitPrice !== null ? Number(item.unitPrice) : null,
      salePrice: item.unitPrice !== undefined && item.unitPrice !== null ? Number(item.unitPrice) : null,
      totalPrice: item.totalPrice !== undefined && item.totalPrice !== null ? Number(item.totalPrice) : null,
    }));
  }

  /**
   * Update a spare part record directly against PostgreSQL without silent local masking.
   * PUT /api/customer-spares/:id
   */
  async updateRecord(id: string, input: UpdateCustomerSparePartInput): Promise<CustomerSparePart> {
    const res = await apiClient.put<CustomerSparePart | { data: CustomerSparePart }>(
      `/api/customer-spares/${encodeURIComponent(id)}`,
      input
    );
    return res && "data" in res && res.data ? (res.data as CustomerSparePart) : (res as CustomerSparePart);
  }

  /**
   * Fetches all spare parts for a specific customer
   * GET /api/customer-spares/customer/:customerId
   */
  async listByCustomer(customerId: string): Promise<CustomerSparePart[]> {
    const local = this.getLocalSpares(customerId);
    try {
      const res = await apiClient.get<CustomerSparePart[] | { data: CustomerSparePart[] }>(
        `/api/customer-spares/customer/${customerId}`
      );
      const list = Array.isArray(res) ? res : (res && "data" in res && Array.isArray(res.data) ? res.data : []);
      if (list.length > 0) {
        const normalized = list.map((item) => ({
          ...item,
          id: item.id || (item as { customerSparePartId?: string }).customerSparePartId || `SPT-${item.partCode || "PART"}`,
          unitPrice: item.unitPrice !== undefined ? item.unitPrice : null,
          salePrice: item.unitPrice !== undefined ? item.unitPrice : null,
          totalPrice: item.totalPrice !== undefined ? item.totalPrice : null,
        }));
        // Update local cache
        this.saveLocalSpares(customerId, normalized);
        return normalized;
      }
    } catch (err: unknown) {
      console.warn(`[CustomerSparePartService] API load failed for ${customerId}:`, err);
    }
    return local;
  }

  /**
   * Updates an existing customer spare part
   * PUT /api/customer-spares/:id
   */
  async update(id: string, customerId: string, input: UpdateCustomerSparePartInput): Promise<CustomerSparePart> {
    try {
      const res = await apiClient.put<CustomerSparePart | { data: CustomerSparePart }>(
        `/api/customer-spares/${id}`,
        input
      );
      const updated = res && "data" in res && res.data ? (res.data as CustomerSparePart) : (res as CustomerSparePart);
      return updated;
    } catch {
      // Local update
      const existing = this.getLocalSpares(customerId);
      const updatedList = existing.map((p) => (p.id === id ? { ...p, ...input } : p));
      this.saveLocalSpares(customerId, updatedList);
      return updatedList.find((p) => p.id === id)!;
    }
  }

  /**
   * Soft-deletes a customer spare part
   * DELETE /api/customer-spares/:id
   */
  async delete(id: string, customerId: string): Promise<{ success: boolean }> {
    try {
      await apiClient.delete(`/api/customer-spares/${id}`);
    } catch {
      // Local delete
      const existing = this.getLocalSpares(customerId);
      this.saveLocalSpares(customerId, existing.filter((p) => p.id !== id));
    }
    return { success: true };
  }
}

export const customerSparePartService = new CustomerSparePartService();

