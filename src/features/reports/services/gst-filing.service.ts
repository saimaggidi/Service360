import { apiClient } from "@/services/api/api-client";
import type {
  CreateGstBundlePayload,
  GstBundleDetailDto,
  GstBundleDto,
  GstInvoicesQueryParams,
  GstInvoicesResponseDto,
  UpdateGstBundlePayload,
} from "@/types/gst-filing.types";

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

class GstFilingService {
  public async listInvoices(params?: GstInvoicesQueryParams): Promise<GstInvoicesResponseDto> {
    const query: Record<string, string | number | undefined> = {
      fromDate: params?.fromDate,
      toDate: params?.toDate,
      segment: params?.segment ?? "all",
      dueStatus: params?.dueStatus ?? "all",
      filingStatus: params?.filingStatus ?? "all",
      search: params?.search?.trim() || undefined,
      page: params?.page ?? 1,
      limit: params?.limit ?? 50,
    };
    const res = await apiClient.get<GstInvoicesResponseDto | { data: GstInvoicesResponseDto }>(
      "/api/gst-filing/invoices",
      query,
    );
    return unwrap(res);
  }

  public async listBundles(): Promise<GstBundleDto[]> {
    const res = await apiClient.get<GstBundleDto[] | { data: GstBundleDto[] }>(
      "/api/gst-filing/bundles",
    );
    const data = unwrap(res);
    return Array.isArray(data) ? data : [];
  }

  public async getBundleDetail(bundleId: string): Promise<GstBundleDetailDto> {
    const res = await apiClient.get<GstBundleDetailDto | { data: GstBundleDetailDto }>(
      `/api/gst-filing/bundles/${encodeURIComponent(bundleId)}`,
    );
    return unwrap(res);
  }

  public async createBundle(payload: CreateGstBundlePayload): Promise<GstBundleDto> {
    const res = await apiClient.post<GstBundleDto | { data: GstBundleDto }>(
      "/api/gst-filing/bundles",
      payload,
    );
    return unwrap(res);
  }

  public async updateBundle(
    bundleId: string,
    payload: UpdateGstBundlePayload,
  ): Promise<GstBundleDto> {
    const res = await apiClient.patch<GstBundleDto | { data: GstBundleDto }>(
      `/api/gst-filing/bundles/${encodeURIComponent(bundleId)}`,
      payload,
    );
    return unwrap(res);
  }

  public async deleteBundle(bundleId: string): Promise<void> {
    await apiClient.delete(`/api/gst-filing/bundles/${encodeURIComponent(bundleId)}`);
  }

  public async updateGstStartDate(gstStartDate: number | null): Promise<{ gstStartDate: number | null }> {
    const res = await apiClient.patch<{ gstStartDate: number | null } | { data: { gstStartDate: number | null } }>(
      "/api/gst-filing/settings",
      { gstStartDate },
    );
    return unwrap(res);
  }

  public async downloadCsv(params: {
    bundleId?: string;
    salesOrderIds?: string[];
    fromDate?: number;
    toDate?: number;
    segment?: "all" | "B2B" | "B2C";
    dueStatus?: "all" | "Due" | "Completed";
    filingStatus?: "all" | "Unfiled" | "Draft" | "Filed";
    search?: string;
  }): Promise<void> {
    const query = new URLSearchParams();
    if (params.bundleId) query.set("bundleId", params.bundleId);
    if (params.salesOrderIds && params.salesOrderIds.length > 0) {
      query.set("salesOrderIds", params.salesOrderIds.join(","));
    }
    if (params.fromDate !== undefined) query.set("fromDate", String(params.fromDate));
    if (params.toDate !== undefined) query.set("toDate", String(params.toDate));
    if (params.segment && params.segment !== "all") query.set("segment", params.segment);
    if (params.dueStatus && params.dueStatus !== "all") query.set("dueStatus", params.dueStatus);
    if (params.filingStatus && params.filingStatus !== "all") {
      query.set("filingStatus", params.filingStatus);
    }
    if (params.search?.trim()) query.set("search", params.search.trim());

    const qs = query.toString();
    const url = `/api/gst-filing/export${qs ? `?${qs}` : ""}`;
    const token =
      typeof window !== "undefined" ? localStorage.getItem("service360_auth_token") : null;
    const response = await fetch(url, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(`Failed to export GST CSV (${response.status})`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `gst-filing-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }
}

export const gstFilingService = new GstFilingService();
