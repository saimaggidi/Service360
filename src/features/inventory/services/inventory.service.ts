import { StorageRepository } from "@/services/storage/repository.service";
import type { InventoryItem } from "@/types/inventory.types";

const initialInventory: InventoryItem[] = [
  {
    id: "INV-101",
    sl: "01",
    partNo: "FLT-75GPD",
    name: "75 GPD RO Membrane Filter",
    category: "Membranes",
    stockQty: 45,
    minStockAlert: 10,
    unitPrice: 1850,
    costPrice: 1100,
    location: "Shelf A-12",
    status: "In Stock",
  },
  {
    id: "INV-102",
    sl: "02",
    partNo: "CRT-10INCH",
    name: "Carbon Block Cartridge 10-inch",
    category: "Filters",
    stockQty: 8,
    minStockAlert: 15,
    unitPrice: 650,
    costPrice: 380,
    location: "Shelf A-05",
    status: "Low Stock",
  },
  {
    id: "INV-103",
    sl: "03",
    partNo: "PMP-100GPD",
    name: "100 GPD Booster Pump 24V",
    category: "Motors & Pumps",
    stockQty: 18,
    minStockAlert: 5,
    unitPrice: 2400,
    costPrice: 1550,
    location: "Shelf B-02",
    status: "In Stock",
  },
  {
    id: "INV-104",
    sl: "04",
    partNo: "ADPTR-24V",
    name: "24V 1.5A SMPS Adapter",
    category: "Electrical",
    stockQty: 0,
    minStockAlert: 8,
    unitPrice: 450,
    costPrice: 280,
    location: "Shelf C-01",
    status: "Out of Stock",
  },
];

class InventoryService {
  private repo = new StorageRepository<InventoryItem>("inventory", initialInventory);

  public getInventory(): InventoryItem[] {
    return this.repo.getAll();
  }

  public getInventoryById(id: string): InventoryItem | undefined {
    return this.repo.getById(id);
  }

  public createItem(item: Omit<InventoryItem, "id"> & { id?: string }): InventoryItem {
    const id = item.id || `INV-${Date.now()}`;
    return this.repo.create({ ...item, id });
  }

  public updateItem(id: string, updates: Partial<InventoryItem>): InventoryItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteItem(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: InventoryItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const inventoryService = new InventoryService();
