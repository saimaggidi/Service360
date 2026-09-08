import { StorageRepository } from "@/services/storage/repository.service";

export interface SummaryServiceItem {
  id: string;
  [key: string]: any;
}

class SummaryService {
  private repo = new StorageRepository<SummaryServiceItem>("summary_reports", []);

  public getAll(): SummaryServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): SummaryServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<SummaryServiceItem, "id"> & { id?: string }): SummaryServiceItem {
    const newItem: SummaryServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<SummaryServiceItem>): SummaryServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: SummaryServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const summaryService = new SummaryService();
