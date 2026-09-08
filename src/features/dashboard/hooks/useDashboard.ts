import { useState, useEffect } from "react";
import { dashboardService, type DashboardServiceItem } from "../services/dashboard.service";

export function useDashboard() {
  const [data, setData] = useState<DashboardServiceItem[]>(() => dashboardService.getAll());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return dashboardService.subscribe((updated) => {
      setData(updated);
    });
  }, []);

  return {
    data,
    loading,
    create: dashboardService.create.bind(dashboardService),
    update: dashboardService.update.bind(dashboardService),
    delete: dashboardService.delete.bind(dashboardService),
  };
}
