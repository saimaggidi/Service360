import { apiClient } from "@/services/api/api-client";
import type {
  ReportCatalogItemDto,
  ReportKey,
  ReportQueryParams,
  ReportResultDto,
} from "@/types/reports.types";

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

class ReportsService {
  /**
   * GET /api/reports/catalog
   */
  public async getCatalog(): Promise<ReportCatalogItemDto[]> {
    const res = await apiClient.get<ReportCatalogItemDto[] | { data: ReportCatalogItemDto[] }>(
      "/api/reports/catalog",
    );
    const list = unwrap(res);
    return Array.isArray(list) ? list : [];
  }

  /**
   * GET /api/reports/:reportKey
   */
  public async runReport(
    reportKey: ReportKey,
    params?: ReportQueryParams,
  ): Promise<ReportResultDto> {
    const queryParams: Record<string, string | number | undefined> = {
      fromDate: params?.fromDate,
      toDate: params?.toDate,
      search: params?.search?.trim() || undefined,
      status: params?.status && params.status !== "all" ? params.status : undefined,
      granularity: params?.granularity,
      segment: params?.segment && params.segment !== "all" ? params.segment : undefined,
      itemName: params?.itemName && params.itemName !== "all" ? params.itemName : undefined,
      customerType:
        params?.customerType && params.customerType !== "all" ? params.customerType : undefined,
      paidTo: params?.paidTo && params.paidTo !== "all" ? params.paidTo : undefined,
      page: params?.page ?? 1,
      limit: params?.limit ?? 25,
    };
    const res = await apiClient.get<ReportResultDto | { data: ReportResultDto }>(
      `/api/reports/${encodeURIComponent(reportKey)}`,
      queryParams,
    );
    return unwrap(res);
  }

  /**
   * GET /api/reports/:reportKey/export
   */
  public async downloadCsv(
    reportKey: ReportKey,
    params?: Omit<ReportQueryParams, "page" | "limit">,
  ): Promise<void> {
    const query = new URLSearchParams();
    if (params?.fromDate !== undefined) query.set("fromDate", String(params.fromDate));
    if (params?.toDate !== undefined) query.set("toDate", String(params.toDate));
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.granularity) query.set("granularity", params.granularity);
    if (params?.segment && params.segment !== "all") query.set("segment", params.segment);
    if (params?.itemName && params.itemName !== "all") query.set("itemName", params.itemName);
    if (params?.customerType && params.customerType !== "all") {
      query.set("customerType", params.customerType);
    }
    if (params?.paidTo && params.paidTo !== "all") {
      query.set("paidTo", params.paidTo);
    }

    const qs = query.toString();
    const url = `/api/reports/${encodeURIComponent(reportKey)}/export${qs ? `?${qs}` : ""}`;
    const token =
      typeof window !== "undefined" ? localStorage.getItem("service360_auth_token") : null;
    const response = await fetch(url, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(`Failed to export CSV (${response.status})`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${reportKey}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }
}

export const reportsService = new ReportsService();
