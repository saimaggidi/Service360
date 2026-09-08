import { StorageRepository } from "@/services/storage/repository.service";

export interface SuppliersServiceItem {
  id: string;
  [key: string]: any;
}

class SuppliersService {
  private repo = new StorageRepository<SuppliersServiceItem>("suppliers", []);

  public getAll(): SuppliersServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): SuppliersServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<SuppliersServiceItem, "id"> & { id?: string }): SuppliersServiceItem {
    const newItem: SuppliersServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<SuppliersServiceItem>): SuppliersServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: SuppliersServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const suppliersService = new SuppliersService();
