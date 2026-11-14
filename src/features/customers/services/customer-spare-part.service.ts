import { apiClient } from "@/services/api/api-client";
import type {
  CustomerSparePart,
  CreateCustomerSparePartInput,
  UpdateCustomerSparePartInput,
} from "@/types/customer-spare-part.types";

class CustomerSparePartService {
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
    const effUnitPrice = input.unitPrice !== undefined ? input.unitPrice : input.salePrice || 0;
    const effQty = Math.max(1, input.quantity || 1);
    const effTotal = input.totalPrice !== undefined ? input.totalPrice : effUnitPrice * effQty;

    // Optimistic / fallback record
    const localRecord: CustomerSparePart = {
      id: `SPT-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: input.customerId,
      sparePartId: input.sparePartId || null,
      salesOrderId: input.salesOrderId || null,
      invoiceNumber: input.invoiceNumber || null,
      partName: input.partName,
      partCode: input.partCode || input.sku || null,
      sku: input.sku || input.partCode || null,
      partCategory: input.partCategory || "General",
      quantity: effQty,
      unitPrice: effUnitPrice,
      salePrice: effUnitPrice,
      totalPrice: effTotal,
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
        salePrice: saved.unitPrice || effUnitPrice,
      };

      const existing = this.getLocalSpares(input.customerId);
      this.saveLocalSpares(input.customerId, [unified, ...existing]);
      return unified;
    } catch (err: unknown) {
      console.warn("[CustomerSparePartService] Server save failed, storing locally:", err);
      const existing = this.getLocalSpares(input.customerId);
      this.saveLocalSpares(input.customerId, [localRecord, ...existing]);
      return localRecord;
    }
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
          salePrice: item.unitPrice ?? item.salePrice ?? 0,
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

