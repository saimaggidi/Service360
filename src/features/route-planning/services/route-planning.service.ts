import { StorageRepository } from "@/services/storage/repository.service";

export interface RoutePlanningServiceItem {
  id: string;
  [key: string]: any;
}

class RoutePlanningService {
  private repo = new StorageRepository<RoutePlanningServiceItem>("route_planning", []);

  public getAll(): RoutePlanningServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): RoutePlanningServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<RoutePlanningServiceItem, "id"> & { id?: string }): RoutePlanningServiceItem {
    const newItem: RoutePlanningServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<RoutePlanningServiceItem>): RoutePlanningServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: RoutePlanningServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const routePlanningService = new RoutePlanningService();
