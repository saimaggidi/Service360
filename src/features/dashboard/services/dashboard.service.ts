import { StorageRepository } from "@/services/storage/repository.service";

export interface DashboardServiceItem {
  id: string;
  [key: string]: any;
}

class DashboardService {
  private repo = new StorageRepository<DashboardServiceItem>("dashboard_metrics", []);

  public getAll(): DashboardServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): DashboardServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<DashboardServiceItem, "id"> & { id?: string }): DashboardServiceItem {
    const newItem: DashboardServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<DashboardServiceItem>): DashboardServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: DashboardServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const dashboardService = new DashboardService();
