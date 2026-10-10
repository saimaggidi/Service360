import { apiClient } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import type { CreateStaffInput, StaffDto } from "@/types/staff.types";

export interface StaffServiceItem {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  designation?: string;
  staffType?: string;
  [key: string]: string | number | boolean | null | undefined | object;
}

class StaffService {
  private repo = new StorageRepository<StaffServiceItem>("staff_members", []);

  /**
   * POST /api/staff
   * Creates a new staff member on the live backend
   */
  public async createStaff(input: CreateStaffInput): Promise<StaffDto> {
    return apiClient.post<StaffDto>("/api/staff", input);
  }

  public getAll(): StaffServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): StaffServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<StaffServiceItem, "id"> & { id?: string }): StaffServiceItem {
    const newItem: StaffServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<StaffServiceItem>): StaffServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: StaffServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const staffService = new StaffService();

