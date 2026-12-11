import { apiClient, unwrapApiData } from "@/services/api/api-client";
import type {
  DashboardPeriod,
  ExecutiveDashboardDto,
  RevenueWindow,
} from "@/types/dashboard.types";

class DashboardService {
  public async getExecutiveDashboard(params: {
    period: DashboardPeriod;
    revenueWindow: RevenueWindow;
  }): Promise<ExecutiveDashboardDto> {
    const query = new URLSearchParams({
      period: params.period,
      revenueWindow: params.revenueWindow,
    });
    const res = await apiClient.get<
      { success?: boolean; data: ExecutiveDashboardDto } | ExecutiveDashboardDto
    >(`/api/dashboard?${query.toString()}`);
    return unwrapApiData<ExecutiveDashboardDto>(res);
  }
}

export const dashboardService = new DashboardService();
