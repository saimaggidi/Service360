import { StorageRepository } from "@/services/storage/repository.service";

export interface AuthServiceItem {
  id: string;
  [key: string]: any;
}

class AuthService {
  private repo = new StorageRepository<AuthServiceItem>("auth_user", []);

  public getAll(): AuthServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): AuthServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<AuthServiceItem, "id"> & { id?: string }): AuthServiceItem {
    const newItem: AuthServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<AuthServiceItem>): AuthServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: AuthServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const authService = new AuthService();
