/**
 * Generic Storage Repository Service
 * Abstraction layer for localStorage persistence with in-memory caching and reactive change events.
 * Ready to be swapped with REST / GraphQL / PostgreSQL backend calls.
 */

export class StorageRepository<T extends { id: string | number }> {
  private key: string;
  private defaultData: T[];

  constructor(key: string, defaultData: T[] = []) {
    this.key = key.startsWith("service360_") ? key : `service360_${key}`;
    this.defaultData = defaultData;
  }

  public getAll(): T[] {
    if (typeof window === "undefined") return this.defaultData;
    try {
      const stored = localStorage.getItem(this.key);
      if (!stored) {
        this.saveAll(this.defaultData);
        return this.defaultData;
      }
      return JSON.parse(stored);
    } catch (error) {
      console.error(`Error loading data for key ${this.key}:`, error);
      return this.defaultData;
    }
  }

  public getById(id: string | number): T | undefined {
    const items = this.getAll();
    return items.find((item) => String(item.id) === String(id));
  }

  public saveAll(items: T[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.key, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent(`storage-${this.key}-updated`, { detail: items }));
    } catch (error) {
      console.error(`Error saving data for key ${this.key}:`, error);
    }
  }

  public create(item: T): T {
    const items = this.getAll();
    const updated = [item, ...items];
    this.saveAll(updated);
    return item;
  }

  public update(id: string | number, updates: Partial<T>): T | undefined {
    const items = this.getAll();
    let updatedItem: T | undefined;
    const newItems = items.map((item) => {
      if (String(item.id) === String(id)) {
        updatedItem = { ...item, ...updates };
        return updatedItem;
      }
      return item;
    });
    if (updatedItem) {
      this.saveAll(newItems);
    }
    return updatedItem;
  }

  public delete(id: string | number): boolean {
    const items = this.getAll();
    const filtered = items.filter((item) => String(item.id) !== String(id));
    if (filtered.length !== items.length) {
      this.saveAll(filtered);
      return true;
    }
    return false;
  }

  public subscribe(callback: (items: T[]) => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<T[]>;
      if (customEvent.detail) {
        callback(customEvent.detail);
      } else {
        callback(this.getAll());
      }
    };
    const eventName = `storage-${this.key}-updated`;
    window.addEventListener(eventName, handleEvent);
    return () => {
      window.removeEventListener(eventName, handleEvent);
    };
  }
}
