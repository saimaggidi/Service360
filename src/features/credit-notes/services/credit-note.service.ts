import { apiClient } from "@/services/api/api-client";
import { ApiError } from "@/services/api/api-error";
import type {
  AddCreditNotePaymentPayload,
  ApplyCreditNotePayload,
  ApplyCreditNoteResponse,
  ConvertCreditNotePayload,
  ConvertToInvoiceResponse,
  CreateCreditNotePayload,
  CreditNoteListParams,
  CreditNoteListResponse,
  CreditNotePayment,
  CreditNoteRecord,
  CreditNoteStats,
  CustomerCreditNotesResult,
  CustomerRefundRecord,
  RefundCreditNotePayload,
  RefundCreditNoteResponse,
  UpdateCreditNotePayload,
} from "@/types/credit-note.types";

export const CREDIT_NOTE_REASONS = [
  "Advance received",
  "Booking advance",
  "Sales return",
  "Price adjustment",
  "Damaged goods",
  "Post-sale discount",
] as const;

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

interface ListEnvelope extends CreditNoteListResponse {
  success?: boolean;
}

function unwrapData<T>(res: ApiEnvelope<T> | T): T {
  if (res && typeof res === "object" && "data" in res && (res as ApiEnvelope<T>).data !== undefined) {
    return (res as ApiEnvelope<T>).data;
  }
  return res as T;
}

const EMPTY_STATS: CreditNoteStats = {
  totalNotes: 0,
  draftCount: 0,
  issuedCount: 0,
  adjustedCount: 0,
  partiallyRefundedCount: 0,
  refundedCount: 0,
  partiallySettledCount: 0,
  invoicedCount: 0,
  cancelledCount: 0,
  pendingConversionCount: 0,
  invoicedOrAdjustedCount: 0,
  totalOrderValue: 0,
  totalAdvanceHeld: 0,
  totalAdjustedToInvoice: 0,
  totalRefundedAmount: 0,
  totalUnsettledAmount: 0,
};

class CreditNoteService {
  async list(params?: CreditNoteListParams): Promise<CreditNoteListResponse> {
    const queryParams: Record<string, string | number | boolean | undefined> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 100,
      search: params?.search?.trim() || undefined,
      status: params?.status,
      tab: params?.tab,
      customerId: params?.customerId,
      issueDateFrom: params?.issueDateFrom,
      issueDateTo: params?.issueDateTo,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
    };
    const res = await apiClient.get<ListEnvelope>("/api/credit-notes", { params: queryParams });
    return {
      totalPages: res?.totalPages ?? 0,
      totalElements: res?.totalElements ?? (res?.data?.length ?? 0),
      pageOffset: res?.pageOffset ?? 1,
      pageSize: res?.pageSize ?? 100,
      data: Array.isArray(res?.data) ? res.data : [],
    };
  }

  async getOverview(): Promise<{
    totalNotes: number;
    totalAdvanceHeld: number;
    totalAdjustedToInvoice: number;
    pendingConversion: number;
  }> {
    const res = await apiClient.get<
      | ApiEnvelope<{
          totalNotes: number;
          totalAdvanceHeld: number;
          totalAdjustedToInvoice: number;
          pendingConversion: number;
        }>
      | {
          totalNotes: number;
          totalAdvanceHeld: number;
          totalAdjustedToInvoice: number;
          pendingConversion: number;
        }
    >("/api/credit-notes/overview");
    return (
      unwrapData(res) ?? {
        totalNotes: 0,
        totalAdvanceHeld: 0,
        totalAdjustedToInvoice: 0,
        pendingConversion: 0,
      }
    );
  }

  async getStats(): Promise<CreditNoteStats> {
    const res = await apiClient.get<ApiEnvelope<CreditNoteStats> | CreditNoteStats>("/api/credit-notes/stats");
    return unwrapData(res) ?? EMPTY_STATS;
  }

  async getByCustomer(customerId: string): Promise<CustomerCreditNotesResult> {
    try {
      const res = await apiClient.get<ApiEnvelope<CustomerCreditNotesResult> | CustomerCreditNotesResult>(
        `/api/credit-notes/customer/${encodeURIComponent(customerId)}`
      );
      return unwrapData(res);
    } catch (err) {
      if (ApiError.isApiError(err) && err.status === 404) {
        return {
          customerId,
          summary: {
            totalCreditNotes: 0,
            productNotesCount: 0,
            directNotesCount: 0,
            activeCreditNotesCount: 0,
            draftCount: 0,
            invoicedCount: 0,
            adjustedCount: 0,
            totalOrderValue: 0,
            totalCreditAmount: 0,
            availableCreditAmount: 0,
            adjustedCreditAmount: 0,
            totalRefundedAmount: 0,
            totalRetainedAdvanceAmount: 0,
            totalUnsettledAmount: 0,
          },
          creditNotes: [],
        };
      }
      throw err;
    }
  }

  async getById(idOrCode: string): Promise<CreditNoteRecord> {
    const res = await apiClient.get<ApiEnvelope<CreditNoteRecord> | CreditNoteRecord>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}`
    );
    return unwrapData(res);
  }

  async create(payload: CreateCreditNotePayload): Promise<CreditNoteRecord> {
    const res = await apiClient.post<ApiEnvelope<CreditNoteRecord> | CreditNoteRecord>(
      "/api/credit-notes",
      payload
    );
    return unwrapData(res);
  }

  async update(idOrCode: string, payload: UpdateCreditNotePayload): Promise<CreditNoteRecord> {
    const res = await apiClient.put<ApiEnvelope<CreditNoteRecord> | CreditNoteRecord>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}`,
      payload
    );
    return unwrapData(res);
  }

  async issue(idOrCode: string): Promise<CreditNoteRecord> {
    const res = await apiClient.post<ApiEnvelope<CreditNoteRecord> | CreditNoteRecord>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/issue`,
      {}
    );
    return unwrapData(res);
  }

  async cancel(idOrCode: string): Promise<CreditNoteRecord> {
    const res = await apiClient.post<ApiEnvelope<CreditNoteRecord> | CreditNoteRecord>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/cancel`,
      {}
    );
    return unwrapData(res);
  }

  async getPayments(idOrCode: string): Promise<CreditNotePayment[]> {
    const res = await apiClient.get<ApiEnvelope<CreditNotePayment[]> | CreditNotePayment[]>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/payments`
    );
    const data = unwrapData(res);
    return Array.isArray(data) ? data : [];
  }

  async addPayment(
    idOrCode: string,
    payload: AddCreditNotePaymentPayload
  ): Promise<{ creditNote: CreditNoteRecord; payment: CreditNotePayment }> {
    const res = await apiClient.post<
      | ApiEnvelope<{ creditNote: CreditNoteRecord; payment: CreditNotePayment }>
      | { creditNote: CreditNoteRecord; payment: CreditNotePayment }
    >(`/api/credit-notes/${encodeURIComponent(idOrCode)}/payments`, payload);
    return unwrapData(res);
  }

  async refund(
    idOrCode: string,
    payload: RefundCreditNotePayload
  ): Promise<RefundCreditNoteResponse> {
    const res = await apiClient.post<ApiEnvelope<RefundCreditNoteResponse> | RefundCreditNoteResponse>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/refund`,
      payload
    );
    return unwrapData(res);
  }

  async getRefundHistory(idOrCode: string): Promise<CustomerRefundRecord[]> {
    const res = await apiClient.get<ApiEnvelope<CustomerRefundRecord[]> | CustomerRefundRecord[]>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/refunds`
    );
    const data = unwrapData(res);
    return Array.isArray(data) ? data : [];
  }

  async convertToInvoice(
    idOrCode: string,
    payload: ConvertCreditNotePayload = {}
  ): Promise<ConvertToInvoiceResponse> {
    const res = await apiClient.post<ApiEnvelope<ConvertToInvoiceResponse> | ConvertToInvoiceResponse>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/convert-to-invoice`,
      payload
    );
    return unwrapData(res);
  }

  async applyToInvoice(
    idOrCode: string,
    payload: ApplyCreditNotePayload
  ): Promise<ApplyCreditNoteResponse> {
    const res = await apiClient.post<ApiEnvelope<ApplyCreditNoteResponse> | ApplyCreditNoteResponse>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}/apply`,
      payload
    );
    return unwrapData(res);
  }

  async remove(idOrCode: string): Promise<boolean> {
    const res = await apiClient.delete<{ success?: boolean }>(
      `/api/credit-notes/${encodeURIComponent(idOrCode)}`
    );
    return Boolean(res?.success ?? true);
  }
}

export const creditNoteService = new CreditNoteService();
