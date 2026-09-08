import { StorageRepository } from "@/services/storage/repository.service";

export interface StaffServiceItem {
  id: string;
  [key: string]: any;
}

class StaffService {
  private repo = new StorageRepository<StaffServiceItem>("staff_members", []);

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
