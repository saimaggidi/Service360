import { StorageRepository } from "@/services/storage/repository.service";

export interface GuestServiceItem {
  id: string;
  [key: string]: any;
}

class GuestService {
  private repo = new StorageRepository<GuestServiceItem>("guest_profiles", []);

  public getAll(): GuestServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): GuestServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<GuestServiceItem, "id"> & { id?: string }): GuestServiceItem {
    const newItem: GuestServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<GuestServiceItem>): GuestServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: GuestServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const guestService = new GuestService();
