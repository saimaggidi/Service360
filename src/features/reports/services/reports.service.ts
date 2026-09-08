import { StorageRepository } from "@/services/storage/repository.service";

export interface ReportsServiceItem {
  id: string;
  [key: string]: any;
}

class ReportsService {
  private repo = new StorageRepository<ReportsServiceItem>("reports", []);

  public getAll(): ReportsServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): ReportsServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<ReportsServiceItem, "id"> & { id?: string }): ReportsServiceItem {
    const newItem: ReportsServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<ReportsServiceItem>): ReportsServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: ReportsServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const reportsService = new ReportsService();
