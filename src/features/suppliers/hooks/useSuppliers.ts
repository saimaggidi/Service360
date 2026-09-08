import { useState, useEffect } from "react";
import { suppliersService, type SuppliersServiceItem } from "../services/suppliers.service";

export function useSuppliers() {
  const [data, setData] = useState<SuppliersServiceItem[]>(() => suppliersService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return suppliersService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: suppliersService.create.bind(suppliersService),
    update: suppliersService.update.bind(suppliersService),
    delete: suppliersService.delete.bind(suppliersService),
  };
}
