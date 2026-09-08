import { useState, useEffect } from "react";
import { mastersService, type MastersServiceItem } from "../services/masters.service";

export function useMasters() {
  const [data, setData] = useState<MastersServiceItem[]>(() => mastersService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return mastersService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: mastersService.create.bind(mastersService),
    update: mastersService.update.bind(mastersService),
    delete: mastersService.delete.bind(mastersService),
  };
}
