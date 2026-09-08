import { StorageRepository } from "@/services/storage/repository.service";

export interface MastersServiceItem {
  id: string;
  [key: string]: any;
}

class MastersService {
  private repo = new StorageRepository<MastersServiceItem>("system_masters", []);

  public getAll(): MastersServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): MastersServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<MastersServiceItem, "id"> & { id?: string }): MastersServiceItem {
    const newItem: MastersServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<MastersServiceItem>): MastersServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: MastersServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const mastersService = new MastersService();
