import { apiClient } from '@/services/api/api-client';
import { ApiError } from '@/services/api/api-error';
import type {
  CollectPaymentPayload,
  CollectPaymentResult,
  ReversePaymentResult,
  PaymentTransactionRecord,
  PaymentReceiptData,
  CustomerLedgerData,
  CustomerAdvanceSummary,
  PayCustomerAdvancePayload,
  PayCustomerAdvanceResult,
  CustomerAdvanceRefundRecord,
  RefundReceiptData,
  InvoicePaymentHistoryItem,
  DueCustomerSummaryRecord,
} from '@/types/payment.types';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  total?: number;
}

function isNotFoundError(err: unknown): boolean {
  return ApiError.isApiError(err) && err.status === 404;
}

class PaymentService {
  /**
   * Collect payment against one or multiple invoices atomically.
   * Generates sequential receipt number and creates transactional allocations.
   */
  async collectPayment(payload: CollectPaymentPayload): Promise<CollectPaymentResult> {
    const res = await apiClient.post<ApiResponse<CollectPaymentResult> | CollectPaymentResult>(
      '/api/payments/collect',
      payload
    );

    if ('success' in res && 'data' in res && res.data) {
      return res.data;
    }
    return res as CollectPaymentResult;
  }

  /**
   * Atomically reverse a completed payment transaction and revert affected invoice balances.
   */
  async reversePayment(receiptNumberOrId: string, reason: string): Promise<ReversePaymentResult> {
    const res = await apiClient.post<ApiResponse<ReversePaymentResult> | ReversePaymentResult>(
      `/api/payments/${encodeURIComponent(receiptNumberOrId)}/reverse`,
      { reason }
    );

    if ('success' in res && 'data' in res && res.data) {
      return res.data;
    }
    return res as ReversePaymentResult;
  }

  /**
   * Retrieve full printable receipt data with allocations breakdown and customer profile.
   * Returns null only on 404; propagates network or server errors.
   */
  async getReceipt(receiptNumberOrId: string): Promise<PaymentReceiptData | null> {
    try {
      const res = await apiClient.get<ApiResponse<PaymentReceiptData>>(
        `/api/payments/receipt/${encodeURIComponent(receiptNumberOrId)}`
      );
      return res?.data || null;
    } catch (err: unknown) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  /**
   * List all payments collected for a given customer.
   */
  async getCustomerPayments(customerId: string): Promise<PaymentTransactionRecord[]> {
    try {
      const res = await apiClient.get<ApiResponse<PaymentTransactionRecord[]>>(
        `/api/payments/customer/${encodeURIComponent(customerId)}`
      );
      return res?.data || [];
    } catch (err: unknown) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  /**
   * GET /api/invoices/due-payments/overview
   * Lightweight SQL-aggregated KPIs for Due Payments overview cards.
   */
  async getDuePaymentsOverview(): Promise<{
    totalDueCustomersCount: number;
    totalDueValue: number;
    totalOverdueValue: number;
  }> {
    const res = await apiClient.get<
      ApiResponse<{
        totalDueCustomersCount: number;
        totalDueValue: number;
        totalOverdueValue: number;
      }>
    >('/api/invoices/due-payments/overview');
    return res.data;
  }

  /**
   * Retrieve all active & settled due accounts grouped by customer or walk-in billing buyer.
   * Defaults to excluding already-settled historical invoices from embedded arrays to keep payload small.
   */
  async getDueCustomers(opts?: { includeSettled?: boolean }): Promise<DueCustomerSummaryRecord[]> {
    try {
      const includeSettled = opts?.includeSettled === true;
      const url = includeSettled
        ? '/api/payments/due-customers?includeSettled=true'
        : '/api/payments/due-customers?includeSettled=false';
      const res = await apiClient.get<ApiResponse<DueCustomerSummaryRecord[]>>(url);
      return res?.data || [];
    } catch (err: unknown) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  /**
   * Retrieve invoice IDs for a customer that have due tracking or payment collection history
   * (Pending, Partially Paid, Overdue, or Settled/Received).
   */
  async getCustomerDueInvoiceIds(customerId: string): Promise<string[]> {
    try {
      const res = await apiClient.get<ApiResponse<string[]>>(
        `/api/payments/customer/${encodeURIComponent(customerId)}/due-invoices`
      );
      return res?.data || [];
    } catch (err: unknown) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  /**
   * Retrieve complete Statement of Accounts (Ledger) with running balances.
   */
  async getCustomerLedger(customerId: string): Promise<CustomerLedgerData | null> {
    try {
      const res = await apiClient.get<ApiResponse<CustomerLedgerData>>(
        `/api/payments/customer/${encodeURIComponent(customerId)}/ledger`
      );
      return res?.data || null;
    } catch (err: unknown) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  /**
   * Retrieve payment allocation history for a specific invoice.
   */
  async getInvoicePaymentHistory(invoiceId: string): Promise<InvoicePaymentHistoryItem[]> {
    try {
      const res = await apiClient.get<ApiResponse<InvoicePaymentHistoryItem[]>>(
        `/api/payments/invoice/${encodeURIComponent(invoiceId)}`
      );
      return res?.data || [];
    } catch (err: unknown) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  /**
   * Fetch customer's eligible refundable advance summary (strictly excluding active Product-Linked CNs).
   */
  async getCustomerAdvanceSummary(customerId: string): Promise<CustomerAdvanceSummary> {
    const res = await apiClient.get<ApiResponse<CustomerAdvanceSummary>>(
      `/api/payments/customer/${encodeURIComponent(customerId)}/advance-summary`
    );
    return res.data;
  }

  /**
   * Pay out full or partial eligible customer advance (`Pay to Customer`).
   */
  async refundCustomerAdvance(
    customerId: string,
    payload: PayCustomerAdvancePayload
  ): Promise<PayCustomerAdvanceResult> {
    const res = await apiClient.post<ApiResponse<PayCustomerAdvanceResult>>(
      `/api/payments/customer/${encodeURIComponent(customerId)}/refund-advance`,
      payload
    );
    return res.data;
  }

  /**
   * Fetch printable refund receipt (`RFD-xxxxx`) with source allocation breakdown.
   */
  async getRefundReceipt(refundIdOrCode: string): Promise<RefundReceiptData | null> {
    try {
      const res = await apiClient.get<ApiResponse<RefundReceiptData>>(
        `/api/payments/refund-receipt/${encodeURIComponent(refundIdOrCode)}`
      );
      return res?.data || null;
    } catch (err: unknown) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  /**
   * Atomically reverse a Completed customer refund (`RFD-xxxxx`) and restore Credit Note / Advance balances.
   */
  async reverseRefund(
    refundIdOrCode: string,
    reason: string
  ): Promise<CustomerAdvanceRefundRecord> {
    const res = await apiClient.post<ApiResponse<CustomerAdvanceRefundRecord>>(
      `/api/payments/refund-receipt/${encodeURIComponent(refundIdOrCode)}/reverse`,
      { reason }
    );
    return res.data;
  }
}

export const paymentService = new PaymentService();
