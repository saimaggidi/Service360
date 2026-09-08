import { StorageRepository } from "@/services/storage/repository.service";

export interface UsersServiceItem {
  id: string;
  [key: string]: any;
}

class UsersService {
  private repo = new StorageRepository<UsersServiceItem>("system_users", []);

  public getAll(): UsersServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): UsersServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<UsersServiceItem, "id"> & { id?: string }): UsersServiceItem {
    const newItem: UsersServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<UsersServiceItem>): UsersServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: UsersServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const usersService = new UsersService();
