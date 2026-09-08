import { StorageRepository } from "./repository.service";

export class StorageService {
  public static getRepository<T extends { id: string | number }>(key: string, defaultData: T[] = []): StorageRepository<T> {
    return new StorageRepository<T>(key, defaultData);
  }

  public static getItem<T>(key: string, defaultValue: T): T {
    if (typeof window === "undefined") return defaultValue;
    try {
      const item = localStorage.getItem(`service360_${key}`);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  public static setItem<T>(key: string, value: T): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(`service360_${key}`, JSON.stringify(value));
    } catch (e) {
      console.error(`Error saving to storage key service360_${key}:`, e);
    }
  }

  public static removeItem(key: string): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(`service360_${key}`);
  }
}
