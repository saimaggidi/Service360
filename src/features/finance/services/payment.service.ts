import { apiClient } from '@/services/api/api-client';
import type {
  CollectPaymentPayload,
  CollectPaymentResult,
  ReversePaymentResult,
  PaymentTransactionRecord,
  PaymentReceiptData,
  CustomerLedgerData,
  InvoicePaymentHistoryItem,
} from '@/types/payment.types';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  total?: number;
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
   */
  async getReceipt(receiptNumberOrId: string): Promise<PaymentReceiptData | null> {
    try {
      const res = await apiClient.get<ApiResponse<PaymentReceiptData>>(
        `/api/payments/receipt/${encodeURIComponent(receiptNumberOrId)}`
      );
      return res?.data || null;
    } catch (err: unknown) {
      console.warn('[PaymentService] Failed to fetch receipt:', err instanceof Error ? err.message : String(err));
      return null;
    }
  }

  /**
   * List all payment receipts recorded for a given customer.
   */
  async getCustomerPayments(customerId: string): Promise<PaymentTransactionRecord[]> {
    try {
      const res = await apiClient.get<ApiResponse<PaymentTransactionRecord[]>>(
        `/api/payments/customer/${encodeURIComponent(customerId)}`
      );
      return res?.data || [];
    } catch (err: unknown) {
      console.warn('[PaymentService] Failed to fetch customer payments:', err instanceof Error ? err.message : String(err));
      return [];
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
      console.warn('[PaymentService] Failed to fetch customer due invoice IDs:', err instanceof Error ? err.message : String(err));
      return [];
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
      console.warn('[PaymentService] Failed to fetch customer ledger:', err instanceof Error ? err.message : String(err));
      return null;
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
      console.warn('[PaymentService] Failed to fetch invoice payment history:', err instanceof Error ? err.message : String(err));
      return [];
    }
  }
}

export const paymentService = new PaymentService();
