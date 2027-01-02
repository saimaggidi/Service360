import { apiClient } from "@/services/api/api-client";
import type {
  SummaryOverviewCardDto,
  SummaryQueryParams,
  SummaryTabKey,
  SummaryTabResponseDto,
} from "@/types/summary.types";

function unwrap<T>(res: T | { data: T }): T {
  if (
    res &&
    typeof res === "object" &&
    "data" in res &&
    (res as { data: T }).data !== undefined &&
    (res as { data: T }).data !== null
  ) {
    return (res as { data: T }).data;
  }
  return res as T;
}

class SummaryService {
  public async getOverview(params?: SummaryQueryParams): Promise<SummaryOverviewCardDto[]> {
    const query: Record<string, string | number | undefined> = {
      fromDate: params?.fromDate,
      toDate: params?.toDate,
    };
    const res = await apiClient.get<
      SummaryOverviewCardDto[] | { data: SummaryOverviewCardDto[] }
    >("/api/summary/overview", query);
    const list = unwrap(res);
    return Array.isArray(list) ? list : [];
  }

  public async getTabDetail(
    tabKey: SummaryTabKey,
    params?: SummaryQueryParams,
  ): Promise<SummaryTabResponseDto> {
    const query: Record<string, string | number | undefined> = {
      fromDate: params?.fromDate,
      toDate: params?.toDate,
      search: params?.search?.trim() || undefined,
      sectionId: params?.sectionId || undefined,
      page: params?.page,
      limit: params?.limit,
    };
    const res = await apiClient.get<
      SummaryTabResponseDto | { data: SummaryTabResponseDto }
    >(`/api/summary/tab/${encodeURIComponent(tabKey)}`, query);
    return unwrap(res);
  }
}

export const summaryService = new SummaryService();
