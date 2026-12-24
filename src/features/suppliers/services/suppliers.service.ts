import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import {
  type SupplierRecord,
  type CreateSupplierInput,
  type UpdateSupplierInput,
  type SupplierListResult,
  type SupplierQueryParams,
  type BackendSupplierRecord,
  normalizeSupplierRecord,
} from "@/types/supplier.types";

export type SuppliersServiceItem = SupplierRecord;

export function getSupplierInitials(name?: string | null): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return "SP";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] || ""}${words[1][0] || ""}`.toUpperCase();
  }
  return cleaned.substring(0, 2).toUpperCase();
}

class SuppliersService {
  private repo = new StorageRepository<SupplierRecord>("suppliers", []);

  /**
   * GET /api/masters/suppliers/overview
   * Lightweight SQL-aggregated KPIs for Supplier Directory overview cards.
   */
  public async getOverview(): Promise<{
    totalCount: number;
    activeCount: number;
    defaultCount: number;
  }> {
    type SupplierOverviewPayload = {
      totalCount: number;
      activeCount: number;
      defaultCount: number;
    };
    const res = await apiClient.get<SupplierOverviewPayload | { data?: SupplierOverviewPayload | null }>(
      "/api/masters/suppliers/overview"
    );
    const data = unwrapApiData(res);
    return {
      totalCount: Number(data?.totalCount ?? 0),
      activeCount: Number(data?.activeCount ?? 0),
      defaultCount: Number(data?.defaultCount ?? 0),
    };
  }

  /**
   * GET /api/masters/suppliers
   * Fetches supplier master list from the live backend
   */
  public async list(params?: SupplierQueryParams): Promise<SupplierListResult> {
    const queryParams: Record<string, string | number | boolean | undefined> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 50,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params?.sort ? { sort: params.sort } : {}),
      ...(params?.order ? { order: params.order } : {}),
    };

    const res = await apiClient.get<
      | {
          totalPages?: number;
          totalElements?: number;
          pageOffset?: number;
          pageSize?: number;
          data?: BackendSupplierRecord[];
        }
      | BackendSupplierRecord[]
    >("/api/masters/suppliers", queryParams);

    if (Array.isArray(res)) {
      const normalized = res.map((r) => normalizeSupplierRecord(r));
      return {
        totalPages: 1,
        totalElements: normalized.length,
        pageOffset: 0,
        pageSize: normalized.length,
        data: normalized,
      };
    }

    if (res && Array.isArray(res.data)) {
      const normalized = res.data.map((r) => normalizeSupplierRecord(r));
      return {
        totalPages: res.totalPages ?? 1,
        totalElements: res.totalElements ?? normalized.length,
        pageOffset: res.pageOffset ?? 0,
        pageSize: res.pageSize ?? 50,
        data: normalized,
      };
    }

    return {
      totalPages: 0,
      totalElements: 0,
      pageOffset: 0,
      pageSize: queryParams.limit as number,
      data: [],
    };
  }

  /**
   * GET /api/masters/suppliers/{id}
   * Fetches a single supplier master record by ID
   */
  public async getByIdAsync(id: string): Promise<SupplierRecord> {
    const res = await apiClient.get<BackendSupplierRecord | { data: BackendSupplierRecord }>(
      `/api/masters/suppliers/${encodeURIComponent(id)}`
    );

    if (res && typeof res === "object" && "data" in res && (res as { data: BackendSupplierRecord }).data) {
      return normalizeSupplierRecord((res as { data: BackendSupplierRecord }).data);
    }

    return normalizeSupplierRecord(res as BackendSupplierRecord);
  }

  /**
   * POST /api/masters/suppliers
   * Creates a new supplier master on the live backend
   */
  public async createSupplier(input: CreateSupplierInput): Promise<SupplierRecord> {
    const payload = {
      name: input.name.trim(),
      displayOrder: input.displayOrder ?? 10,
      isDefault: Boolean(input.isDefault),
      isActive: input.isActive ?? true,
      ...(input.description ? { description: input.description.trim() } : {}),
      ...(input.color ? { color: input.color.trim() } : {}),
      ...(input.contactPerson ? { contactPerson: input.contactPerson.trim() } : {}),
      ...(input.phone ? { phone: input.phone.trim() } : {}),
      ...(input.email ? { email: input.email.trim() } : {}),
      ...(input.address ? { address: input.address.trim() } : {}),
      ...(input.gstin ? { gstin: input.gstin.trim() } : {}),
      ...(input.supplierType ? { supplierType: input.supplierType } : {}),
    };

    const res = await apiClient.post<BackendSupplierRecord>("/api/masters/suppliers", payload);
    const created = normalizeSupplierRecord({
      ...res,
      city: input.city,
      category: input.category,
      paymentTerms: input.paymentTerms,
    });

    // Sync in local storage cache
    this.repo.create(created);
    return created;
  }

  /**
   * PUT /api/masters/suppliers/{id}
   * Updates an existing supplier master on the live backend
   */
  public async updateSupplier(id: string, input: UpdateSupplierInput): Promise<SupplierRecord> {
    const payload: Record<string, string | number | boolean | null | undefined> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.displayOrder !== undefined) payload.displayOrder = input.displayOrder;
    if (input.isDefault !== undefined) payload.isDefault = Boolean(input.isDefault);
    if (input.isActive !== undefined) payload.isActive = Boolean(input.isActive);
    if (input.description !== undefined) payload.description = input.description ? input.description.trim() : null;
    if (input.color !== undefined) payload.color = input.color ? input.color.trim() : null;
    if (input.contactPerson !== undefined) payload.contactPerson = input.contactPerson ? input.contactPerson.trim() : null;
    if (input.phone !== undefined) payload.phone = input.phone ? input.phone.trim() : null;
    if (input.email !== undefined) payload.email = input.email ? input.email.trim() : null;
    if (input.address !== undefined) payload.address = input.address ? input.address.trim() : null;
    if (input.gstin !== undefined) payload.gstin = input.gstin ? input.gstin.trim() : null;
    if (input.supplierType !== undefined) payload.supplierType = input.supplierType || null;

    const res = await apiClient.put<BackendSupplierRecord>(
      `/api/masters/suppliers/${encodeURIComponent(id)}`,
      payload
    );

    const updated = normalizeSupplierRecord({
      ...res,
      city: input.city,
      category: input.category,
      paymentTerms: input.paymentTerms,
    });

    // Sync in local storage cache
    this.repo.update(id, updated);
    return updated;
  }

  /**
   * DELETE /api/masters/suppliers/{id}
   */
  public async deleteSupplier(id: string): Promise<boolean> {
    await apiClient.delete<{ success: boolean }>(`/api/masters/suppliers/${encodeURIComponent(id)}`);
    this.repo.delete(id);
    return true;
  }

  // --- Local synchronous fallback methods ---

  public getAll(): SupplierRecord[] {
    return this.repo.getAll();
  }

  public getById(id: string): SupplierRecord | undefined {
    return this.repo.getById(id);
  }

  public create(item: CreateSupplierInput & { id?: string }): SupplierRecord {
    const newItem: SupplierRecord = normalizeSupplierRecord({
      ...item,
      id: item.id || `SPL-${Date.now()}`,
    });
    return this.repo.create(newItem);
  }

  public update(id: string, updates: UpdateSupplierInput): SupplierRecord | undefined {
    const existing = this.repo.getById(id);
    if (!existing) return undefined;
    const merged = normalizeSupplierRecord({
      ...existing,
      ...updates,
      id,
    });
    return this.repo.update(id, merged);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: SupplierRecord[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const suppliersService = new SuppliersService();
