import { StorageRepository } from "@/services/storage/repository.service";

export interface AuditServiceItem {
  id: string;
  [key: string]: any;
}

class AuditService {
  private repo = new StorageRepository<AuditServiceItem>("audit_logs", []);

  public getAll(): AuditServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): AuditServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<AuditServiceItem, "id"> & { id?: string }): AuditServiceItem {
    const newItem: AuditServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<AuditServiceItem>): AuditServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: AuditServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const auditService = new AuditService();
