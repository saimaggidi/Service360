import { useState, useEffect, useMemo } from "react";
import { inventoryService } from "../services/inventory.service";
import type { InventoryItem } from "@/types/inventory.types";

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>(() => inventoryService.getInventory());
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  useEffect(() => {
    return inventoryService.subscribe((updated) => {
      setItems(updated);
    });
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        search === "" ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.partNo.toLowerCase().includes(search.toLowerCase());

      const matchCategory = categoryFilter === "ALL" || item.category === categoryFilter;

      return matchSearch && matchCategory;
    });
  }, [items, search, categoryFilter]);

  const stats = useMemo(() => {
    const totalParts = items.length;
    const lowStock = items.filter((i) => i.status === "Low Stock").length;
    const outOfStock = items.filter((i) => i.status === "Out of Stock").length;
    const totalStockValue = items.reduce((acc, i) => acc + i.stockQty * i.unitPrice, 0);

    return { totalParts, lowStock, outOfStock, totalStockValue };
  }, [items]);

  return {
    items: filteredItems,
    allItems: items,
    stats,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    createItem: inventoryService.createItem.bind(inventoryService),
    updateItem: inventoryService.updateItem.bind(inventoryService),
    deleteItem: inventoryService.deleteItem.bind(inventoryService),
  };
}
