import { StorageRepository } from "@/services/storage/repository.service";

export interface ReferralsServiceItem {
  id: string;
  [key: string]: any;
}

class ReferralsService {
  private repo = new StorageRepository<ReferralsServiceItem>("referrals", []);

  public getAll(): ReferralsServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): ReferralsServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<ReferralsServiceItem, "id"> & { id?: string }): ReferralsServiceItem {
    const newItem: ReferralsServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<ReferralsServiceItem>): ReferralsServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: ReferralsServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const referralsService = new ReferralsService();
