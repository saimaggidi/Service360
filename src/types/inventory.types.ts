export type InventoryCategory = "Filters" | "Membranes" | "Motors & Pumps" | "Pipes & Fittings" | "Electrical" | "Chemicals" | "Complete Units";

export type InventoryItem = {
  id: string;
  sl?: string;
  partNo: string;
  name: string;
  category: InventoryCategory;
  stockQty: number;
  minStockAlert: number;
  unitPrice: number;
  costPrice: number;
  location?: string;
  supplier?: string;
  status: "In Stock" | "Low Stock" | "Out of Stock";
};
