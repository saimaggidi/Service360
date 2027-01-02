import { apiClient } from "@/services/api/api-client";
import type {
  OrgDuesQueryParams,
  OrgLedgerQueryParams,
  OrgLedgerResponse,
  OrgPaymentsOverview,
  OrgPendingDueItem,
  OrgTransactionsPageResponse,
  OrgTransactionsQueryParams,
  OrgUnifiedTransaction,
} from "@/types/payment.types";

interface OverviewApiResponse {
  success?: boolean;
  data?: OrgPaymentsOverview;
}

interface TransactionsApiResponse extends OrgTransactionsPageResponse {
  success?: boolean;
}

interface LedgerApiResponse {
  success?: boolean;
  data?: OrgLedgerResponse;
}

interface DuesApiResponse {
  success?: boolean;
  data?: OrgPendingDueItem[];
  total?: number;
}

/**
 * Returns local timezone offset east of UTC in minutes (e.g. +330 for IST).
 */
export function getLocalTzOffsetMinutes(): number {
  return -new Date().getTimezoneOffset();
}

/**
 * API service for the organization-wide unified Payments, Cashbook Ledger, and Dues endpoints.
 */
class PaymentsLedgerApiService {
  public async getOverview(params?: {
    fromDate?: string;
    toDate?: string;
    tzOffsetMinutes?: number;
  }): Promise<OrgPaymentsOverview> {
    const query: Record<string, string | number | undefined> = {
      tzOffsetMinutes: params?.tzOffsetMinutes ?? getLocalTzOffsetMinutes(),
    };
    if (params?.fromDate) query.fromDate = params.fromDate;
    if (params?.toDate) query.toDate = params.toDate;

    const res = await apiClient.get<OverviewApiResponse>(
      "/api/payments/overview",
      {
        params: query,
      },
    );
    if (!res?.data) {
      throw new Error("Invalid overview response from server");
    }
    return res.data;
  }

  public async listTransactions(
    params?: OrgTransactionsQueryParams,
  ): Promise<OrgTransactionsPageResponse> {
    const query: Record<string, string | number | undefined> = {
      tzOffsetMinutes: params?.tzOffsetMinutes ?? getLocalTzOffsetMinutes(),
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      sortOrder: params?.sortOrder ?? "desc",
    };
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.direction && params.direction !== "all")
      query.direction = params.direction;
    if (params?.category && params.category !== "all")
      query.category = params.category;
    if (params?.source && params.source !== "all") query.source = params.source;
    if (params?.paymentMode && params.paymentMode !== "all")
      query.paymentMode = params.paymentMode;
    if (params?.status && params.status !== "all") query.status = params.status;
    if (params?.paymentStatus && params.paymentStatus !== "all")
      query.paymentStatus = params.paymentStatus;
    if (params?.customerSegment && params.customerSegment !== "all")
      query.customerSegment = params.customerSegment;
    if (params?.fromDate) query.fromDate = params.fromDate;
    if (params?.toDate) query.toDate = params.toDate;

    const res = await apiClient.get<TransactionsApiResponse>(
      "/api/payments/transactions",
      {
        params: query,
      },
    );
    return {
      data: Array.isArray(res?.data) ? res.data : [],
      total: Number(res?.total ?? 0),
      page: Number(res?.page ?? 1),
      limit: Number(res?.limit ?? 20),
      totalPages: Number(res?.totalPages ?? 1),
    };
  }

  public async getDayWiseLedger(
    params?: OrgLedgerQueryParams,
  ): Promise<OrgLedgerResponse> {
    const query: Record<string, string | number | boolean | undefined> = {
      tzOffsetMinutes: params?.tzOffsetMinutes ?? getLocalTzOffsetMinutes(),
    };
    if (params?.fromDate) query.fromDate = params.fromDate;
    if (params?.toDate) query.toDate = params.toDate;
    if (params?.direction && params.direction !== "all")
      query.direction = params.direction;
    if (params?.category && params.category !== "all")
      query.category = params.category;
    if (params?.page !== undefined) query.page = params.page;
    if (params?.limit !== undefined) query.limit = params.limit;
    if (params?.includeTransactions !== undefined)
      query.includeTransactions = params.includeTransactions;

    const res = await apiClient.get<LedgerApiResponse>("/api/payments/ledger", {
      params: query,
    });
    if (!res?.data) {
      throw new Error("Invalid ledger response from server");
    }
    return res.data;
  }

  public async getDayLedgerTransactions(
    dateKey: string,
    params?: Pick<OrgLedgerQueryParams, "direction" | "category" | "tzOffsetMinutes">,
  ): Promise<OrgUnifiedTransaction[]> {
    const query: Record<string, string | number | undefined> = {
      tzOffsetMinutes: params?.tzOffsetMinutes ?? getLocalTzOffsetMinutes(),
    };
    if (params?.direction && params.direction !== "all")
      query.direction = params.direction;
    if (params?.category && params.category !== "all")
      query.category = params.category;

    const res = await apiClient.get<{ success?: boolean; data?: OrgUnifiedTransaction[] }>(
      `/api/payments/ledger/day/${encodeURIComponent(dateKey)}`,
      { params: query },
    );
    return Array.isArray(res?.data) ? res.data : [];
  }

  public async listDues(
    params?: OrgDuesQueryParams,
  ): Promise<OrgPendingDueItem[]> {
    const query: Record<string, string | number | undefined> = {};
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.dueType && params.dueType !== "all")
      query.dueType = params.dueType;
    if (params?.status) query.status = params.status;
    if (params?.category && params.category !== "all")
      query.category = params.category;

    const res = await apiClient.get<DuesApiResponse>("/api/payments/dues", {
      params: query,
    });
    return Array.isArray(res?.data) ? res.data : [];
  }

  public async downloadLedgerCsv(params?: OrgLedgerQueryParams): Promise<Blob> {
    const query: Record<string, string | number | undefined> = {
      tzOffsetMinutes: params?.tzOffsetMinutes ?? getLocalTzOffsetMinutes(),
    };
    if (params?.fromDate) query.fromDate = params.fromDate;
    if (params?.toDate) query.toDate = params.toDate;
    if (params?.direction && params.direction !== "all")
      query.direction = params.direction;
    if (params?.category && params.category !== "all")
      query.category = params.category;

    return apiClient.getBlob("/api/payments/ledger/export", {
      params: query,
      accept: "text/csv",
      expectedContentTypes: ["text/csv", "application/csv", "text/plain"],
    });
  }
}

export const paymentsLedgerService = new PaymentsLedgerApiService();
