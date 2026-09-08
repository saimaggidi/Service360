import { StorageRepository } from "@/services/storage/repository.service";

export interface FollowUpServiceItem {
  id: string;
  [key: string]: any;
}

class FollowUpService {
  private repo = new StorageRepository<FollowUpServiceItem>("follow_ups", []);

  public getAll(): FollowUpServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): FollowUpServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<FollowUpServiceItem, "id"> & { id?: string }): FollowUpServiceItem {
    const newItem: FollowUpServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<FollowUpServiceItem>): FollowUpServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: FollowUpServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const followUpService = new FollowUpService();
