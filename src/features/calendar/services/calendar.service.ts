import { StorageRepository } from "@/services/storage/repository.service";

export interface CalendarServiceItem {
  id: string;
  [key: string]: any;
}

class CalendarService {
  private repo = new StorageRepository<CalendarServiceItem>("calendar_events", []);

  public getAll(): CalendarServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): CalendarServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<CalendarServiceItem, "id"> & { id?: string }): CalendarServiceItem {
    const newItem: CalendarServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<CalendarServiceItem>): CalendarServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: CalendarServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const calendarService = new CalendarService();
