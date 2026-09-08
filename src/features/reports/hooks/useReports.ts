import { useState, useEffect } from "react";
import { reportsService, type ReportsServiceItem } from "../services/reports.service";

export function useReports() {
  const [data, setData] = useState<ReportsServiceItem[]>(() => reportsService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return reportsService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: reportsService.create.bind(reportsService),
    update: reportsService.update.bind(reportsService),
    delete: reportsService.delete.bind(reportsService),
  };
}
