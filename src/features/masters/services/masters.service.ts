import { apiClient } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import type {
  MasterResourceKey,
  MasterRecord,
  MasterListResult,
  CreateMasterInput,
  UpdateMasterInput,
  MasterAuditRecord,
  MasterQueryParams,
} from "@/types/masters.types";

export interface MasterRow {
  id: string;
  code: string;
  name: string;
  description: string;
  order: number;
  color?: string;
  isDefault?: boolean;
  status: "Active" | "Inactive";
  createdAt: string;
  updatedAt: string;
  meta?: Record<string, any>;
  images?: string[];
}

export const MASTER_KEY_TO_RESOURCE: Record<string, MasterResourceKey> = {
  "location": "locations",
  "color-master": "colors",
  "color": "colors",
  "cust-cat": "customer-categories",
  "cust-type": "customer-types",
  "cust-tag": "customer-tags",
  "lead-src": "lead-sources",
  "lead-status": "lead-statuses",
  "fu-type": "follow-up-types",
  "fu-result": "follow-up-results",
  "priority": "priorities",
  "lost": "lost-reasons",
  "brand": "brands",
  "uom": "units",
};

/**
 * Extracts the primary ID from a MasterRecord
 */
export function getMasterRecordId(record: MasterRecord): string {
  return (
    record.locationId ||
    record.colorId ||
    record.customerCategoryId ||
    record.customerTypeId ||
    record.customerTagId ||
    record.leadSourceId ||
    record.leadStatusId ||
    record.followUpTypeId ||
    record.followUpResultId ||
    record.priorityId ||
    record.lostReasonId ||
    record.brandId ||
    record.unitId ||
    record.id ||
    record._id ||
    ""
  );
}

function formatDate(epochSec: number | string | undefined): string {
  if (!epochSec) return new Date().toISOString().split("T")[0];
  const num = typeof epochSec === "string" ? parseInt(epochSec, 10) : epochSec;
  if (isNaN(num)) return String(epochSec);
  // If epoch is in seconds (10 digits), multiply by 1000
  const date = new Date(num > 1e11 ? num : num * 1000);
  return isNaN(date.getTime()) ? new Date().toISOString().split("T")[0] : date.toISOString().split("T")[0];
}

/**
 * Converts a backend API MasterRecord to frontend MasterRow
 */
export function masterRecordToRow(record: MasterRecord): MasterRow {
  const id = getMasterRecordId(record);
  const meta: Record<string, any> = { ...record };

  if (record.mainAreas) {
    meta.mainAreas = record.mainAreas;
  }
  if (record.referencePerson) {
    meta.referencePerson = record.referencePerson;
  }
  if (record.referencePhone) {
    meta.referencePhone = record.referencePhone;
  }

  const rawOrder = record.displayOrder ?? record.display_order ?? record.order;
  const order = rawOrder !== undefined && rawOrder !== null && !isNaN(Number(rawOrder)) ? Number(rawOrder) : 10;

  return {
    id: id || record.code,
    code: record.code,
    name: record.name,
    description: record.description || "—",
    order,
    color: record.color || undefined,
    isDefault: Boolean(record.isDefault),
    status: record.isActive ? "Active" : "Inactive",
    createdAt: formatDate(record.createdDate),
    updatedAt: formatDate(record.updatedDate),
    meta,
  };
}

/**
 * Converts a frontend MasterRow/input to API input payload
 */
export function masterRowToApiInput(
  row: Partial<MasterRow> & { mainAreas?: string[]; referencePerson?: string; referencePhone?: string }
): CreateMasterInput {
  const displayOrder = row.order !== undefined && row.order !== null && !isNaN(Number(row.order)) ? Number(row.order) : 10;

  return {
    code: row.code?.trim() || "",
    name: row.name?.trim() || "",
    description: row.description?.trim() || undefined,
    displayOrder,
    color: row.color?.trim() || undefined,
    icon: (row.meta?.icon as string) || undefined,
    isDefault: Boolean(row.isDefault),
    isActive: row.status !== undefined ? row.status === "Active" : true,
    mainAreas: row.mainAreas || row.meta?.mainAreas || undefined,
    referencePerson: row.referencePerson || row.meta?.referencePerson || undefined,
    referencePhone: row.referencePhone || row.meta?.referencePhone || undefined,
  };
}

class MastersService {
  private repo = new StorageRepository<MasterRow>("system_masters", []);

  /**
   * Checks if a master key corresponds to a backend REST resource
   */
  public isApiResource(masterKey: string): boolean {
    return Boolean(MASTER_KEY_TO_RESOURCE[masterKey]);
  }

  /**
   * Resolves UI master key to backend resource name
   */
  public getResourceKey(masterKey: string): MasterResourceKey | undefined {
    return MASTER_KEY_TO_RESOURCE[masterKey];
  }

  /**
   * GET /api/masters/{resource}
   * Fetches paginated list of master records
   */
  public async list(
    resource: MasterResourceKey,
    params?: MasterQueryParams,
    options?: { signal?: AbortSignal }
  ): Promise<MasterListResult> {
    const queryParams: Record<string, any> = {};
    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.search !== undefined && params.search.trim()) queryParams.search = params.search.trim();
    if (params?.isActive !== undefined) queryParams.isActive = params.isActive;

    return apiClient.get<MasterListResult>(`/api/masters/${resource}`, queryParams, options);
  }

  /**
   * GET /api/masters/{resource}/{id}
   * Fetches single master record by ID
   */
  public async getById(
    resource: MasterResourceKey,
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<MasterRecord> {
    return apiClient.get<MasterRecord>(`/api/masters/${resource}/${encodeURIComponent(id)}`, undefined, options);
  }

  /**
   * POST /api/masters/{resource}
   * Creates a new master record
   */
  public async create(resource: MasterResourceKey, input: CreateMasterInput): Promise<MasterRecord> {
    return apiClient.post<MasterRecord>(`/api/masters/${resource}`, input);
  }

  /**
   * PUT /api/masters/{resource}/{id}
   * Updates an existing master record
   */
  public async update(
    resource: MasterResourceKey,
    id: string,
    input: UpdateMasterInput
  ): Promise<MasterRecord> {
    return apiClient.put<MasterRecord>(`/api/masters/${resource}/${encodeURIComponent(id)}`, input);
  }

  /**
   * DELETE /api/masters/{resource}/{id}
   * Soft-deletes a master record
   */
  public async delete(resource: MasterResourceKey, id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/api/masters/${resource}/${encodeURIComponent(id)}`);
  }

  /**
   * GET /api/masters/{resource}/{id}/audit
   * Fetches audit trail log for a master record
   */
  public async getAudit(
    resource: MasterResourceKey,
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<MasterAuditRecord[]> {
    return apiClient.get<MasterAuditRecord[]>(`/api/masters/${resource}/${encodeURIComponent(id)}/audit`, undefined, options);
  }

  // --- Local Fallback Methods ---
  public getAllLocal(): MasterRow[] {
    return this.repo.getAll();
  }

  public getByIdLocal(id: string): MasterRow | undefined {
    return this.repo.getById(id);
  }

  public createLocal(item: Omit<MasterRow, "id"> & { id?: string }): MasterRow {
    const newItem: MasterRow = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public updateLocal(id: string, updates: Partial<MasterRow>): MasterRow | undefined {
    return this.repo.update(id, updates);
  }

  public deleteLocal(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: MasterRow[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const mastersService = new MastersService();
export type MastersServiceItem = MasterRow;
