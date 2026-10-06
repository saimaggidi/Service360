import { apiClient } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import type {
  Quotation,
  CreateQuotationInput,
  QuotationDetailDto,
  UpdateQuotationInput,
  QuotationListResult,
  QuotationQueryParams,
  QuotationStats,
} from "@/types/quotation.types";

const initialQuotations: Quotation[] = [
  {
    id: "QT-8091",
    sl: "01",
    quotationNo: "QT-8091",
    customerName: "Ramesh Kumar",
    customerPhone: "9848012345",
    date: "2025-12-24",
    expiryDate: "2026-01-24",
    status: "Sent",
    subtotal: 16000,
    taxAmount: 2500,
    totalAmount: 18500,
  },
  {
    id: "QT-8092",
    sl: "02",
    quotationNo: "QT-8092",
    customerName: "Krishna",
    customerPhone: "9182029042",
    date: "2025-12-28",
    expiryDate: "2026-01-28",
    status: "Draft",
    subtotal: 21000,
    taxAmount: 3000,
    totalAmount: 24000,
  },
  {
    id: "QT-8093",
    sl: "03",
    quotationNo: "QT-8093",
    customerName: "Suresh Reddy",
    customerPhone: "9701234567",
    date: "2026-01-02",
    expiryDate: "2026-02-02",
    status: "Approved",
    subtotal: 45000,
    taxAmount: 8100,
    totalAmount: 53100,
  },
];

class QuotationService {
  private repo = new StorageRepository<Quotation>("quotations", initialQuotations);

  /**
   * POST /api/quotations
   * Creates a quotation on the backend with client-computed item lines & tax distribution
   */
  public async createQuotation(input: CreateQuotationInput): Promise<QuotationDetailDto> {
    return apiClient.post<QuotationDetailDto>("/api/quotations", input);
  }

  /**
   * GET /api/quotations
   * Lists quotations with pagination, filtering, and sorting
   */
  public async listQuotations(params?: QuotationQueryParams): Promise<QuotationListResult> {
    return apiClient.get<QuotationListResult>("/api/quotations", params);
  }

  /**
   * GET /api/quotations/stats
   * Returns dashboard stat aggregates (total, byStatus, totalQuotedValue, etc.)
   */
  public async getStats(): Promise<QuotationStats> {
    return apiClient.get<QuotationStats>("/api/quotations/stats");
  }

  /**
   * GET /api/quotations/:id
   * Fetches full quotation detail by id or code
   */
  public async getQuotationById(id: string): Promise<QuotationDetailDto> {
    try {
      return await apiClient.get<QuotationDetailDto>(`/api/quotations/${encodeURIComponent(id)}`);
    } catch (err: unknown) {
      try {
        const list = await this.listQuotations({ search: id, limit: 10 });
        const found = list.data?.find((q) => q.id === id || q.code === id);
        if (found) {
          return {
            id: found.id,
            code: found.code,
            customerId: found.customerId,
            customerName: found.customerName,
            customerPhone: found.customerPhone,
            leadSource: found.leadSource,
            quoteDate: found.quoteDate,
            validUntil: found.validUntil,
            gstOption: "included",
            extraDiscountType: "percent",
            extraDiscountValue: 0,
            grossMrp: found.grandTotal,
            itemDiscountAmount: 0,
            overallDiscountAmount: 0,
            netTaxableAmount: found.netTaxableAmount,
            taxAmount: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            igstAmount: 0,
            roundOff: 0,
            grandTotal: found.grandTotal,
            status: found.status,
            items: [],
            createdAt: found.createdAt,
            updatedAt: found.createdAt,
          };
        }
      } catch {
        // ignore fallback search error
      }
      throw err;
    }
  }

  /**
   * PUT /api/quotations/:id
   * Corrects / updates a quotation before it is accepted or rejected
   */
  public async updateQuotation(id: string, input: UpdateQuotationInput): Promise<QuotationDetailDto> {
    return apiClient.put<QuotationDetailDto>(`/api/quotations/${encodeURIComponent(id)}`, input);
  }

  /**
   * PATCH /api/quotations/:id/status
   * Updates quotation status
   */
  public async updateStatus(id: string, quotationStatusId: string): Promise<QuotationDetailDto> {
    return apiClient.patch<QuotationDetailDto>(
      `/api/quotations/${encodeURIComponent(id)}/status`,
      { quotationStatusId }
    );
  }

  // --- Legacy Storage Methods for Offline / Local State Compatibility ---

  public getQuotations(): Quotation[] {
    return this.repo.getAll();
  }

  public getQuotationByIdLocal(id: string): Quotation | undefined {
    return this.repo.getById(id);
  }

  public createQuotationLocal(q: Omit<Quotation, "id"> & { id?: string }): Quotation {
    const id = q.id || `QT-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.repo.create({ ...q, id, quotationNo: id });
  }

  public updateQuotationLocal(id: string, updates: Partial<Quotation>): Quotation | undefined {
    return this.repo.update(id, updates);
  }

  public deleteQuotation(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: Quotation[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const quotationService = new QuotationService();
