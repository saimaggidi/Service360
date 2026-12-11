import { useCallback, useEffect, useState } from "react";
import { dashboardService } from "../services/dashboard.service";
import type {
  DashboardPeriod,
  ExecutiveDashboardDto,
  RevenueWindow,
} from "@/types/dashboard.types";

export function useDashboard() {
  const [period, setPeriod] = useState<DashboardPeriod>("this_month");
  const [revenueWindow, setRevenueWindow] = useState<RevenueWindow>("12m");
  const [data, setData] = useState<ExecutiveDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardService.getExecutiveDashboard({
        period,
        revenueWindow,
      });
      setData(res);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load executive dashboard";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [period, revenueWindow]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  return {
    period,
    setPeriod,
    revenueWindow,
    setRevenueWindow,
    data,
    loading,
    error,
    refresh: fetchDashboard,
  };
}
