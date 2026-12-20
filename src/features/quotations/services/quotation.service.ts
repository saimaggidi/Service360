import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { StorageRepository, getOrgScopedStorageKey } from "@/services/storage/repository.service";
import type {
  Quotation,
  CreateQuotationInput,
  QuotationDetailDto,
  QuotationListDto,
  UpdateQuotationInput,
  QuotationListResult,
  QuotationQueryParams,
  QuotationStats,
} from "@/types/quotation.types";

class QuotationService {
  private repo = new StorageRepository<Quotation>("quotations", []);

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
   * GET /api/quotations/overview
   * Lightweight KPIs for Quotations overview cards
   */
  public async getOverview(): Promise<{
    totalCount: number;
    totalQuotedValue: number;
    acceptedValue: number;
    newThisMonth: number;
  }> {
    type QuotationOverviewPayload = {
      totalCount: number;
      totalQuotedValue: number;
      acceptedValue: number;
      newThisMonth: number;
    };
    const res = await apiClient.get<QuotationOverviewPayload | { data?: QuotationOverviewPayload | null }>(
      "/api/quotations/overview"
    );
    const data = unwrapApiData(res);
    return {
      totalCount: Number(data?.totalCount ?? 0),
      totalQuotedValue: Number(data?.totalQuotedValue ?? 0),
      acceptedValue: Number(data?.acceptedValue ?? 0),
      newThisMonth: Number(data?.newThisMonth ?? 0),
    };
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
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    // 1. If it is a valid UUID, query backend direct endpoint
    if (isUuid) {
      try {
        return await apiClient.get<QuotationDetailDto>(`/api/quotations/${encodeURIComponent(id)}`);
      } catch {
        // Fall back to cached or searched data below
      }
    }

    // 2. Check cached quotations list or single quote in storage
    if (typeof window !== "undefined") {
      const quotationsListKey = getOrgScopedStorageKey("quotations_list");
      const savedList = quotationsListKey ? localStorage.getItem(quotationsListKey) : null;
      if (savedList) {
        try {
          const list: QuotationListDto[] = JSON.parse(savedList);
          const found = list.find((q) => q.id === id || q.code === id);
          if (found) {
            // If found has a valid UUID, fetch full quotation details (including items) from backend
            if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(found.id)) {
              try {
                return await apiClient.get<QuotationDetailDto>(`/api/quotations/${encodeURIComponent(found.id)}`);
              } catch {
                // Fall back to mapped list row if network/offline
              }
            }
            return this.mapListDtoToDetailDto(found);
          }
        } catch {
          // ignore parse error
        }
      }
    }

    // 3. If not found locally, query live quotations list using search parameter (never calls /api/quotations/CODE)
    try {
      const list = await this.listQuotations({ search: id, limit: 10 });
      const found = list.data?.find((q) => q.id === id || q.code === id);
      if (found) {
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(found.id)) {
          try {
            return await apiClient.get<QuotationDetailDto>(`/api/quotations/${encodeURIComponent(found.id)}`);
          } catch {
            // Fall back to mapped list row
          }
        }
        return this.mapListDtoToDetailDto(found);
      }
    } catch {
      // ignore search error
    }

    throw new Error(`Quotation not found: ${id}`);
  }

  /**
   * Helper mapper to convert a QuotationListDto row into a complete QuotationDetailDto
   */
  private mapListDtoToDetailDto(found: QuotationListDto): QuotationDetailDto {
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
