import { apiClient } from "@/services/api/api-client";

export type SpareReturnCondition = "Good" | "Damaged" | "Defective" | "Scrap";

export interface StaffTrunkItem {
  staffSparePartId: string;
  staffMemberId: string;
  sparePartId: string;
  name: string;
  sku: string;
  code: string;
  quantity: number;
  uom: string;
  sellPrice: number;
  cost: number;
  storeStock: number;
  negativeStockAllowed?: boolean;
  isSparePart?: boolean;
  updatedDate: number;
}

export interface AssignStaffSpareInput {
  staffMemberId: string;
  sparePartId: string;
  quantity: number;
  notes?: string | null;
  idempotencyKey?: string | null;
}

export interface AssignBulkStaffSparesInput {
  staffMemberId: string;
  items: Array<{ sparePartId: string; quantity: number }>;
  notes?: string | null;
  idempotencyKey?: string | null;
}

export interface ReturnStaffSpareInput {
  staffMemberId: string;
  sparePartId: string;
  quantity: number;
  condition?: SpareReturnCondition;
  notes?: string | null;
  idempotencyKey?: string | null;
}

export interface ConsumeStaffSpareInput {
  staffMemberId: string;
  sparePartId: string;
  quantity: number;
  serviceRequestId: string;
  notes?: string | null;
  idempotencyKey?: string | null;
}

export interface StaffSpareTransfer {
  transferId: string;
  staffMemberId: string;
  sparePartId: string;
  transferType: "ISSUE" | "RETURN" | "CONSUME";
  quantity: number;
  sourceBalance: number;
  targetBalance: number;
  referenceId: string | null;
  referenceCode?: string | null;
  condition?: SpareReturnCondition | null;
  notes: string | null;
  transferDate: number;
  spareName?: string;
  spareSku?: string;
  staffName?: string;
}

export interface FieldStaffSpareDashboardRow {
  staffMemberId: string;
  name: string;
  code: string;
  phone: string;
  isActive: boolean;
  partCount: number;
  totalHeldQty: number;
  issuedToday: number;
  returnedToday: number;
  usedToday: number;
  lastMovementAt: number | null;
}

export interface FieldStaffSpareDashboard {
  date: string;
  summary: {
    totalFieldStaff: number;
    activeFieldStaff: number;
    totalHeldQty: number;
    issuedToday: number;
    returnedToday: number;
    usedToday: number;
  };
  items: FieldStaffSpareDashboardRow[];
}

export interface DailyMovementRow {
  sparePartId: string;
  name: string;
  sku: string;
  code: string;
  openingStock: number;
  issued: number;
  returned: number;
  used: number;
  closingStock: number;
}

export interface DailyMovementResponse {
  staffMemberId: string;
  date: string;
  totals: {
    openingStock: number;
    issued: number;
    returned: number;
    used: number;
    closingStock: number;
  };
  items: DailyMovementRow[];
}

export interface TransferHistoryParams {
  limit?: number;
  transferType?: "ISSUE" | "RETURN" | "CONSUME";
  sparePartId?: string;
  fromDate?: number;
  toDate?: number;
}

class StaffSparesService {
  /**
   * GET /api/staff-spares/dashboard
   * Centralized dashboard strictly for Field Agents
   */
  public async getDashboard(params?: {
    search?: string;
    status?: "all" | "active" | "inactive";
    stockFilter?: "all" | "with_stock" | "zero_stock";
    date?: string;
  }): Promise<FieldStaffSpareDashboard> {
    const res = await apiClient.get<FieldStaffSpareDashboard>("/api/staff-spares/dashboard", params);
    return (
      res ?? {
        date: params?.date || "",
        summary: {
          totalFieldStaff: 0,
          activeFieldStaff: 0,
          totalHeldQty: 0,
          issuedToday: 0,
          returnedToday: 0,
          usedToday: 0,
        },
        items: [],
      }
    );
  }

  /**
   * GET /api/staff-spares/staff/:staffMemberId
   * Retrieves real-time spare parts in technician's handheld trunk
   */
  public async getStaffTrunk(staffMemberId: string): Promise<StaffTrunkItem[]> {
    const res = await apiClient.get<StaffTrunkItem[]>(`/api/staff-spares/staff/${staffMemberId}`);
    return Array.isArray(res) ? res : [];
  }

  /**
   * POST /api/staff-spares/assign
   * Issues/allocates a single spare part from store to staff trunk
   */
  public async assignSpareToStaff(input: AssignStaffSpareInput): Promise<StaffTrunkItem[]> {
    const res = await apiClient.post<StaffTrunkItem[]>("/api/staff-spares/assign", input);
    return Array.isArray(res) ? res : [];
  }

  /**
   * POST /api/staff-spares/assign-bulk
   * Issues one or multiple spare parts in a single atomic transaction
   */
  public async assignBulkSparesToStaff(input: AssignBulkStaffSparesInput): Promise<StaffTrunkItem[]> {
    const res = await apiClient.post<StaffTrunkItem[]>("/api/staff-spares/assign-bulk", input);
    return Array.isArray(res) ? res : [];
  }

  /**
   * POST /api/staff-spares/return
   * Returns spare parts from staff trunk with condition (Good/Damaged/Defective/Scrap)
   */
  public async returnSpareFromStaff(input: ReturnStaffSpareInput): Promise<StaffTrunkItem[]> {
    const res = await apiClient.post<StaffTrunkItem[]>("/api/staff-spares/return", input);
    return Array.isArray(res) ? res : [];
  }

  /**
   * POST /api/staff-spares/consume
   * Records spare part consumed during a customer service request
   */
  public async consumeSpareFromStaff(input: ConsumeStaffSpareInput): Promise<StaffTrunkItem[]> {
    const res = await apiClient.post<StaffTrunkItem[]>("/api/staff-spares/consume", input);
    return Array.isArray(res) ? res : [];
  }

  /**
   * GET /api/staff-spares/daily-movement/:staffMemberId
   * Part-wise opening, issued, returned, used, and closing stock for a date (IST)
   */
  public async getDailyMovement(
    staffMemberId: string,
    date?: string,
  ): Promise<DailyMovementResponse> {
    const res = await apiClient.get<DailyMovementResponse>(
      `/api/staff-spares/daily-movement/${staffMemberId}`,
      date ? { date } : undefined,
    );
    return (
      res ?? {
        staffMemberId,
        date: date || "",
        totals: { openingStock: 0, issued: 0, returned: 0, used: 0, closingStock: 0 },
        items: [],
      }
    );
  }

  /**
   * GET /api/staff-spares/transfers/:staffMemberId
   * Retrieves audit movement logs with optional filters
   */
  public async getTransfers(
    staffMemberId: string,
    limitOrParams: number | TransferHistoryParams = 50,
  ): Promise<StaffSpareTransfer[]> {
    const params: TransferHistoryParams =
      typeof limitOrParams === "number" ? { limit: limitOrParams } : limitOrParams;
    const res = await apiClient.get<StaffSpareTransfer[]>(
      `/api/staff-spares/transfers/${staffMemberId}`,
      params as Record<string, unknown>,
    );
    return Array.isArray(res) ? res : [];
  }
}

export const staffSparesService = new StaffSparesService();
