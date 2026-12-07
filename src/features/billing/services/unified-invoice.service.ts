import { apiClient } from "@/services/api/api-client";
import type {
  UnifiedInvoice,
  CreateUnifiedInvoiceInput,
  RecordPaymentInput,
  InvoicePaymentRecord,
} from "@/types/invoice.types";

class UnifiedInvoiceService {
  private getCustomerStorageKey(customerId: string): string {
    return `invoices_${customerId}`;
  }

  private getLocalCustomerInvoices(customerId: string): UnifiedInvoice[] {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(this.getCustomerStorageKey(customerId));
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  private saveLocalCustomerInvoices(customerId: string, list: UnifiedInvoice[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.getCustomerStorageKey(customerId), JSON.stringify(list));
    } catch (e) {
      console.warn("[UnifiedInvoiceService] LocalStorage error:", e);
    }
  }

  /**
   * Create a new unified invoice across any business category
   * (Product Sale, Spare Part Sale, Combined Sale, AMC, Service Booking, etc.)
   * POST /api/invoices
   */
  async createInvoice(input: CreateUnifiedInvoiceInput): Promise<UnifiedInvoice> {
    const effPaid = Number(input.amountPaid ?? input.initialPayment ?? 0);
    const effTotal = Number(input.grandTotal) || 0;
    const balanceDue = Math.max(0, effTotal - effPaid);

    let status: 'Pending' | 'Partially Paid' | 'Paid' = 'Pending';
    if (balanceDue === 0 && effTotal > 0) {
      status = 'Paid';
    } else if (effPaid > 0 && balanceDue > 0) {
      status = 'Partially Paid';
    }

    const localInvoice: UnifiedInvoice = {
      id: input.invoiceNumber || `INV-${Math.floor(10000 + Math.random() * 90000)}`,
      invoiceNumber: input.invoiceNumber || `INV-${Math.floor(10000 + Math.random() * 90000)}`,
      customerId: input.customerId,
      customerName: input.customerName,
      customerPhone: input.customerPhone || null,
      customerEmail: input.customerEmail || null,
      customerAddress: input.customerAddress || null,
      invoiceCategory: input.invoiceCategory || 'General',
      sourceType: input.sourceType || 'sales_order',
      sourceId: input.sourceId || null,
      invoiceDate: Math.floor(Date.now() / 1000),
      dueDate: input.dueDate ? (typeof input.dueDate === 'number' ? input.dueDate : Math.floor(new Date(input.dueDate).getTime() / 1000)) : null,
      subtotal: Number(input.subtotal) || 0,
      taxAmount: Number(input.taxAmount) || 0,
      discountAmount: Number(input.discountAmount) || 0,
      grandTotal: effTotal,
      amountPaid: effPaid,
      balanceDue,
      status,
      notes: input.notes || null,
      dueNote: input.dueNote || null,
      createdDate: Math.floor(Date.now() / 1000),
    };

    try {
      const res = await apiClient.post<{ success: boolean; data: UnifiedInvoice } | UnifiedInvoice>(
        "/api/invoices",
        input
      );
      const saved = (res && "data" in res && res.data) ? res.data : (res as UnifiedInvoice);
      const unified: UnifiedInvoice = {
        ...localInvoice,
        ...saved,
        id: saved.id || (saved as { invoiceId?: string }).invoiceId || localInvoice.id,
      };

      if (input.customerId) {
        const existing = this.getLocalCustomerInvoices(input.customerId);
        this.saveLocalCustomerInvoices(input.customerId, [unified, ...existing.filter((i) => i.id !== unified.id)]);
      }

      return unified;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to create invoice: ${msg}`);
    }
  }

  /**
   * Update invoice due date and sync due_payments in PostgreSQL
   * PATCH /api/invoices/:id/due-date
   */
  async updateInvoiceDueDate(
    invoiceId: string,
    dueDate: string | number | null,
    dueNote?: string | null
  ): Promise<UnifiedInvoice> {
    const payload: { dueDate: string | number | null; dueNote?: string | null } = { dueDate };
    if (dueNote !== undefined) {
      payload.dueNote = dueNote;
    }
    const res = await apiClient.patch<{ success: boolean; data: UnifiedInvoice } | UnifiedInvoice>(
      `/api/invoices/${encodeURIComponent(invoiceId)}/due-date`,
      payload
    );
    const saved = (res && "data" in res && res.data) ? res.data : (res as UnifiedInvoice);
    return {
      ...saved,
      id: saved.id || (saved as { invoiceId?: string }).invoiceId || invoiceId,
    };
  }

  /**
   * List all invoices with optional category & status filters
   * GET /api/invoices
   */
  async getInvoices(params?: { category?: string; status?: string; search?: string }): Promise<UnifiedInvoice[]> {
    try {
      const res = await apiClient.get<{ success: boolean; data: UnifiedInvoice[] } | UnifiedInvoice[]>(
        "/api/invoices",
        params as Record<string, string | number | boolean | undefined>
      );
      if (res && "data" in res && Array.isArray(res.data)) {
        return res.data.map((inv) => ({
          ...inv,
          id: inv.id || (inv as { invoiceId?: string }).invoiceId || inv.invoiceNumber,
        }));
      }
      if (Array.isArray(res)) {
        return res.map((inv) => ({
          ...inv,
          id: inv.id || (inv as { invoiceId?: string }).invoiceId || inv.invoiceNumber,
        }));
      }
    } catch (err: unknown) {
      console.warn("[UnifiedInvoiceService] API fetch failed:", err);
    }
    return [];
  }

  /**
   * Fetch a single unified invoice by ID
   * GET /api/invoices/:id
   */
  async getInvoiceById(invoiceId: string): Promise<UnifiedInvoice | null> {
    if (!invoiceId) return null;
    try {
      const res = await apiClient.get<{ success: boolean; data: UnifiedInvoice } | UnifiedInvoice>(
        `/api/invoices/${encodeURIComponent(invoiceId)}`
      );
      const raw = res && "data" in res && res.data ? res.data : (res as UnifiedInvoice);
      if (!raw || typeof raw !== "object") return null;
      return {
        ...raw,
        id: raw.id || (raw as { invoiceId?: string }).invoiceId || invoiceId,
      };
    } catch (err: unknown) {
      console.warn(`[UnifiedInvoiceService] Failed to fetch invoice ${invoiceId}:`, err);
      return null;
    }
  }

  /**
   * Find an existing invoice linked to a service request (prevents duplicates)
   */
  async findByServiceRequest(
    serviceRequestId: string,
    customerId?: string | null,
    invoiceId?: string | null
  ): Promise<UnifiedInvoice | null> {
    if (invoiceId) {
      const direct = await this.getInvoiceById(invoiceId);
      if (direct) return direct;
    }
    if (customerId) {
      const customerInvoices = await this.getInvoicesByCustomer(customerId);
      const match = customerInvoices.find(
        (inv) => inv.sourceId === serviceRequestId && inv.sourceType === "service_booking"
      );
      if (match) return match;
    }
    const allServiceInvoices = await this.getInvoices({ category: "Service Booking" });
    return (
      allServiceInvoices.find(
        (inv) => inv.sourceId === serviceRequestId && inv.sourceType === "service_booking"
      ) || null
    );
  }

  /**
   * List all invoices for a specific customer
   * GET /api/invoices/customer/:customerId
   */
  async getInvoicesByCustomer(customerId: string): Promise<UnifiedInvoice[]> {
    try {
      const res = await apiClient.get<UnifiedInvoice[] | { success: boolean; data: UnifiedInvoice[] }>(
        `/api/invoices/customer/${customerId}`
      );
      const list = Array.isArray(res) ? res : (res && "data" in res && Array.isArray(res.data) ? res.data : []);
      const normalized = list.map((inv) => ({
        ...inv,
        id: inv.id || (inv as { invoiceId?: string }).invoiceId || inv.invoiceNumber,
      }));
      this.saveLocalCustomerInvoices(customerId, normalized);
      return normalized;
    } catch (err: unknown) {
      console.warn(`[UnifiedInvoiceService] Failed to load invoices for customer ${customerId}:`, err);
      return this.getLocalCustomerInvoices(customerId);
    }
  }

  /**
   * List all due / outstanding invoices across all categories
   * GET /api/invoices/due-payments
   */
  async getDueInvoices(): Promise<UnifiedInvoice[]> {
    try {
      const res = await apiClient.get<{ success: boolean; data: UnifiedInvoice[] } | UnifiedInvoice[]>(
        "/api/invoices/due-payments"
      );
      if (res && "data" in res && Array.isArray(res.data)) {
        return res.data.map((inv) => ({
          ...inv,
          id: inv.id || (inv as { invoiceId?: string }).invoiceId || inv.invoiceNumber,
        }));
      }
      if (Array.isArray(res)) {
        return res.map((inv) => ({
          ...inv,
          id: inv.id || (inv as { invoiceId?: string }).invoiceId || inv.invoiceNumber,
        }));
      }
    } catch (err: unknown) {
      console.warn("[UnifiedInvoiceService] Failed to load due payments:", err);
    }
    return [];
  }

  /**
   * Record a payment (partial or full) against an invoice
   * POST /api/invoices/:id/payments
   */
  async recordPayment(
    invoiceId: string,
    input: RecordPaymentInput
  ): Promise<{ invoice: UnifiedInvoice; payment?: InvoicePaymentRecord }> {
    try {
      const res = await apiClient.post<{
        success: boolean;
        data: UnifiedInvoice;
        payment: InvoicePaymentRecord;
      }>(`/api/invoices/${invoiceId}/payments`, input);

      const invoice = res.data;
      const normalizedInvoice: UnifiedInvoice = {
        ...invoice,
        id: invoice.id || (invoice as { invoiceId?: string }).invoiceId || invoice.invoiceNumber,
      };

      if (normalizedInvoice.customerId) {
        const existing = this.getLocalCustomerInvoices(normalizedInvoice.customerId);
        const updated = existing.map((i) => (i.id === normalizedInvoice.id ? normalizedInvoice : i));
        this.saveLocalCustomerInvoices(normalizedInvoice.customerId, updated);
      }

      return { invoice: normalizedInvoice, payment: res.payment };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to record invoice payment: ${msg}`);
    }
  }

  /**
   * Update a standalone unified invoice
   * PUT /api/invoices/:id
   */
  async updateInvoice(
    invoiceId: string,
    input: Partial<CreateUnifiedInvoiceInput>
  ): Promise<UnifiedInvoice> {
    const res = await apiClient.put<{
      success: boolean;
      data: UnifiedInvoice;
    }>(`/api/invoices/${encodeURIComponent(invoiceId)}`, input);

    const invoice = res.data;
    const normalized: UnifiedInvoice = {
      ...invoice,
      id: invoice.id || (invoice as { invoiceId?: string }).invoiceId || invoice.invoiceNumber,
    };

    if (normalized.customerId) {
      const existing = this.getLocalCustomerInvoices(normalized.customerId);
      const updated = existing.map((i) => (i.id === normalized.id ? normalized : i));
      this.saveLocalCustomerInvoices(normalized.customerId, updated);
    }

    return normalized;
  }
}

export const unifiedInvoiceService = new UnifiedInvoiceService();

