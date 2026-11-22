import { apiClient } from "@/services/api/api-client";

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
  updatedDate: number;
}

export interface AssignStaffSpareInput {
  staffMemberId: string;
  sparePartId: string;
  quantity: number;
  notes?: string | null;
}

export interface ReturnStaffSpareInput {
  staffMemberId: string;
  sparePartId: string;
  quantity: number;
  notes?: string | null;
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
  notes: string | null;
  transferDate: number;
  spareName?: string;
  spareSku?: string;
  staffName?: string;
}

class StaffSparesService {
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
   * Issues/allocates spare parts from store to staff trunk
   */
  public async assignSpareToStaff(input: AssignStaffSpareInput): Promise<StaffTrunkItem[]> {
    const res = await apiClient.post<StaffTrunkItem[]>("/api/staff-spares/assign", input);
    return Array.isArray(res) ? res : [];
  }

  /**
   * POST /api/staff-spares/return
   * Returns unused spare parts from staff trunk back to store
   */
  public async returnSpareFromStaff(input: ReturnStaffSpareInput): Promise<StaffTrunkItem[]> {
    const res = await apiClient.post<StaffTrunkItem[]>("/api/staff-spares/return", input);
    return Array.isArray(res) ? res : [];
  }

  /**
   * GET /api/staff-spares/transfers/:staffMemberId
   * Retrieves audit movement logs
   */
  public async getTransfers(staffMemberId: string, limit = 50): Promise<StaffSpareTransfer[]> {
    const res = await apiClient.get<StaffSpareTransfer[]>(`/api/staff-spares/transfers/${staffMemberId}`, { limit });
    return Array.isArray(res) ? res : [];
  }
}

export const staffSparesService = new StaffSparesService();
