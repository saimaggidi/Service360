import { useState, useEffect, useMemo } from "react";
import { salesService } from "../services/sales.service";
import type { SaleItem } from "@/types/sales.types";

export function useSales() {
  const [sales, setSales] = useState<SaleItem[]>(() => salesService.getSales());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return salesService.subscribe((updated) => {
      setSales(updated);
    });
  }, []);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const matchSearch =
        search === "" ||
        s.orderNo.toLowerCase().includes(search.toLowerCase()) ||
        s.customerName.toLowerCase().includes(search.toLowerCase()) ||
        s.productName.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || s.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [sales, search, statusFilter]);

  const stats = useMemo(() => {
    const totalOrders = sales.length;
    const totalRevenue = sales.reduce((acc, s) => acc + (s.status === "Completed" ? s.amount : 0), 0);
    const pendingOrders = sales.filter((s) => s.status === "Pending").length;
    return { totalOrders, totalRevenue, pendingOrders };
  }, [sales]);

  return {
    sales: filteredSales,
    allSales: sales,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createSale: salesService.createSale.bind(salesService),
    updateSale: salesService.updateSale.bind(salesService),
    deleteSale: salesService.deleteSale.bind(salesService),
  };
}
