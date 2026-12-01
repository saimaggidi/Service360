import { StorageRepository } from "@/services/storage/repository.service";

export interface SettingsServiceItem {
  id: string;
  [key: string]: string | number | boolean | null | undefined;
}

class SettingsService {
  private repo = new StorageRepository<SettingsServiceItem>("system_settings", []);

  public getAll(): SettingsServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): SettingsServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<SettingsServiceItem, "id"> & { id?: string }): SettingsServiceItem {
    const newItem: SettingsServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<SettingsServiceItem>): SettingsServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: SettingsServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const settingsService = new SettingsService();
