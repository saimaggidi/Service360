import { apiClient } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import type {
  SaleItem,
  CreateSalesOrderInput,
  SalesOrderListResult,
  SalesOrderListDto,
  SalesOrderDetailDto,
  SalesOrderQueryParams,
  SalesOrderItemInput,
  SalesOrderPaymentInput,
  UpdateSalesOrderInput,
  CreateSalesReturnInput,
  SalesReturnDto,
  SalesAnalyticsQuery,
  SalesAnalyticsDto,
} from "@/types/sales.types";

const initialSales: SaleItem[] = [
  {
    id: "SL-9001",
    sl: "01",
    orderNo: "ORD-9001",
    customerName: "Ramesh Kumar",
    customerPhone: "9848012345",
    productName: "Aqua Grand+ RO UV UF",
    amount: 18500,
    paymentMode: "UPI",
    date: "2026-01-10",
    salesExecutive: "Meera Nair",
    status: "Completed",
  },
  {
    id: "SL-9002",
    sl: "02",
    orderNo: "ORD-9002",
    customerName: "Krishna",
    customerPhone: "9182029042",
    productName: "Aqua Peral Copper RO+CAA",
    amount: 24000,
    paymentMode: "Bank Transfer",
    date: "2026-01-12",
    salesExecutive: "Anand Krishnan",
    status: "Completed",
  },
  {
    id: "SL-9003",
    sl: "03",
    orderNo: "ORD-9003",
    customerName: "Suresh Reddy",
    customerPhone: "9701234567",
    productName: "Commercial RO 50 LPH",
    amount: 53100,
    paymentMode: "Cheque",
    date: "2026-01-15",
    salesExecutive: "Rajesh Gupta",
    status: "Draft",
  },
];

function isUuid(val: unknown): boolean {
  return (
    typeof val === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim())
  );
}

export function cleanSalesOrderItem(item: SalesOrderItemInput): Record<string, unknown> {
  const rawType = String(item.itemType || "").toLowerCase();
  const isSpare = rawType.includes("spare") || Boolean(item.sparePartId);
  const isService = rawType.includes("service") || Boolean(item.serviceTypeId);
  const itemType: "product" | "spare_part" | "service" = isSpare ? "spare_part" : isService ? "service" : "product";

  const rawId = isSpare
    ? (item.sparePartId || item.productId)
    : isService
    ? (item.serviceTypeId || item.productId)
    : (item.productId || item.sparePartId);

  const validId = rawId && isUuid(rawId) ? rawId.trim() : undefined;

  return {
    itemType,
    itemName: item.itemName ? item.itemName.trim() : "Item",
    quantity: Math.max(1, Number(item.quantity || 1)),
    unitPrice: Math.max(0, Number(item.unitPrice || 0)),
    unitMrp: Math.max(0, Number(item.unitMrp || 0)),
    discountAmount: Math.max(0, Number(item.discountAmount || 0)),
    gstRate: Math.max(0, Number(item.gstRate || 0)),
    taxableAmount: Math.max(0, Number(item.taxableAmount || 0)),
    taxAmount: Math.max(0, Number(item.taxAmount || 0)),
    lineTotal: Math.max(0, Number(item.lineTotal || 0)),
    ...(itemType === "spare_part" && validId ? { sparePartId: validId } : {}),
    ...(itemType === "service" && validId ? { serviceTypeId: validId } : {}),
    ...(itemType === "product" && validId ? { productId: validId } : {}),
    ...(item.sku?.trim() ? { sku: item.sku.trim() } : {}),
    ...(item.hsn?.trim() ? { hsn: item.hsn.trim() } : {}),
    ...(item.taxId && isUuid(item.taxId) ? { taxId: item.taxId.trim() } : {}),
    ...(item.salesOrderItemId && isUuid(item.salesOrderItemId)
      ? { salesOrderItemId: item.salesOrderItemId.trim() }
      : {}),
    ...(itemType === "product" && item.addToCustomerProfile !== undefined
      ? { addToCustomerProfile: Boolean(item.addToCustomerProfile) }
      : {}),
    ...(item.batchAllocationMode === "FEFO" || item.batchAllocationMode === "MANUAL"
      ? { batchAllocationMode: item.batchAllocationMode }
      : {}),
    ...(Array.isArray(item.batchAllocations) && item.batchAllocations.length > 0
      ? {
          batchAllocations: item.batchAllocations
            .filter((a) => isUuid(a.batchId) && Number(a.quantity) > 0)
            .map((a) => ({
              batchId: a.batchId.trim(),
              quantity: Math.floor(Number(a.quantity)),
            })),
        }
      : {}),
  };
}

export function cleanSalesOrderPayment(payment: SalesOrderPaymentInput): Record<string, unknown> {
  return {
    paymentModeId: String(payment.paymentModeId || "").trim(),
    amount: Math.max(0, Number(payment.amount || 0)),
    paymentDate:
      typeof payment.paymentDate === "number" && payment.paymentDate > 0
        ? Math.floor(payment.paymentDate)
        : Math.floor(Date.now() / 1000),
    ...(payment.referenceNo?.trim() ? { referenceNo: payment.referenceNo.trim() } : {}),
    ...(payment.notes?.trim() ? { notes: payment.notes.trim() } : {}),
  };
}

export function cleanCreateSalesOrderInput(input: CreateSalesOrderInput): Record<string, unknown> {
  const cleanPayments = (input.payments || [])
    .filter((p) => p.amount > 0 && Boolean(p.paymentModeId))
    .map(cleanSalesOrderPayment);

  return {
    customerName: input.customerName.trim(),
    orderDate:
      typeof input.orderDate === "number" && input.orderDate > 0
        ? Math.floor(input.orderDate)
        : Math.floor(Date.now() / 1000),
    grossAmount: Math.max(0, Number(input.grossAmount ?? input.grandTotal ?? 0)),
    discountAmount: Math.max(0, Number(input.discountAmount ?? 0)),
    taxableAmount: Math.max(0, Number(input.taxableAmount ?? 0)),
    taxAmount: Math.max(0, Number(input.taxAmount ?? 0)),
    cgstAmount: Math.max(0, Number(input.cgstAmount ?? 0)),
    sgstAmount: Math.max(0, Number(input.sgstAmount ?? 0)),
    igstAmount: Math.max(0, Number(input.igstAmount ?? 0)),
    otherCharges: Math.max(0, Number(input.otherCharges ?? 0)),
    roundOff: Number(input.roundOff ?? 0),
    grandTotal: Math.max(0, Number(input.grandTotal ?? 0)),
    status: input.status === "Completed" ? "Completed" : "Draft",
    items: (input.items || []).map(cleanSalesOrderItem),
    ...(input.customerId && isUuid(input.customerId) ? { customerId: input.customerId.trim() } : {}),
    ...(input.customerPhone?.trim() ? { customerPhone: input.customerPhone.trim() } : {}),
    ...(input.customerGstin?.trim() ? { customerGstin: input.customerGstin.trim() } : {}),
    ...(input.customerSegment === "B2B" || input.customerSegment === "B2C"
      ? { customerSegment: input.customerSegment }
      : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
    ...(cleanPayments.length > 0 ? { payments: cleanPayments } : {}),
  };
}

export function cleanUpdateSalesOrderInput(input: UpdateSalesOrderInput): Record<string, unknown> {
  const { payments: _payments, returns: _returns, ...updatePayload } = cleanCreateSalesOrderInput(input as CreateSalesOrderInput);
  const cleanPayments =
    input.payments !== undefined
      ? input.payments
          .filter((p) => p.amount > 0 && Boolean(p.paymentModeId))
          .map(cleanSalesOrderPayment)
      : undefined;
  return {
    ...updatePayload,
    status: input.status === "Completed" ? "Completed" : "Draft",
    ...(cleanPayments !== undefined ? { payments: cleanPayments } : {}),
  };
}

function unwrapDto<T>(res: T | { data: T }): T {
  if (res && typeof res === "object" && "data" in res && (res as { data: T }).data !== undefined && (res as { data: T }).data !== null) {
    return (res as { data: T }).data;
  }
  return res as T;
}

function toFiniteNum(val: number | undefined | null): number {
  return typeof val === "number" && Number.isFinite(val) ? val : Number(val || 0) || 0;
}

function normalizeSalesAnalyticsDto(raw: Partial<SalesAnalyticsDto> | null | undefined): SalesAnalyticsDto {
  const k = raw?.kpis;
  const f = raw?.funnel;
  return {
    fromDate: toFiniteNum(raw?.fromDate),
    toDate: toFiniteNum(raw?.toDate),
    kpis: {
      periodInvoiced: toFiniteNum(k?.periodInvoiced),
      periodCollected: toFiniteNum(k?.periodCollected),
      periodOutstanding: toFiniteNum(k?.periodOutstanding),
      periodOrders: toFiniteNum(k?.periodOrders),
      completedOrders: toFiniteNum(k?.completedOrders),
      avgOrderValue: toFiniteNum(k?.avgOrderValue),
      collectionRatePct: toFiniteNum(k?.collectionRatePct),
      returnsTotal: toFiniteNum(k?.returnsTotal),
      netRevenue: toFiniteNum(k?.netRevenue),
      previousPeriodInvoiced: toFiniteNum(k?.previousPeriodInvoiced),
      invoicedDeltaPct: toFiniteNum(k?.invoicedDeltaPct),
      totalQuotesCount: toFiniteNum(k?.totalQuotesCount),
      totalQuotedValue: toFiniteNum(k?.totalQuotedValue),
      acceptedQuotedValue: toFiniteNum(k?.acceptedQuotedValue),
      quoteAcceptancePct: toFiniteNum(k?.quoteAcceptancePct),
      overallOutstanding: toFiniteNum(k?.overallOutstanding),
    },
    funnel: {
      leadsCount: toFiniteNum(f?.leadsCount),
      quotationSharedLeads: toFiniteNum(f?.quotationSharedLeads),
      quotationsCount: toFiniteNum(f?.quotationsCount),
      quotedValue: toFiniteNum(f?.quotedValue),
      acceptedQuotesCount: toFiniteNum(f?.acceptedQuotesCount),
      acceptedValue: toFiniteNum(f?.acceptedValue),
      ordersCount: toFiniteNum(f?.ordersCount),
      invoicedValue: toFiniteNum(f?.invoicedValue),
      collectedOrdersCount: toFiniteNum(f?.collectedOrdersCount),
      collectedValue: toFiniteNum(f?.collectedValue),
    },
    trend: Array.isArray(raw?.trend) ? raw.trend : [],
    topProducts: Array.isArray(raw?.topProducts) ? raw.topProducts : [],
    topExecutives: Array.isArray(raw?.topExecutives) ? raw.topExecutives : [],
    topCustomers: Array.isArray(raw?.topCustomers) ? raw.topCustomers : [],
    statusBreakdown: Array.isArray(raw?.statusBreakdown) ? raw.statusBreakdown : [],
    actionItems: {
      pendingQuotations: Array.isArray(raw?.actionItems?.pendingQuotations)
        ? raw.actionItems.pendingQuotations
        : [],
      unpaidInvoices: Array.isArray(raw?.actionItems?.unpaidInvoices)
        ? raw.actionItems.unpaidInvoices
        : [],
    },
  };
}

class SalesService {
  private repo = new StorageRepository<SaleItem>("sales", []);

  /**
   * GET /api/sales-orders/analytics
   * Fetches aggregated Quote-to-Cash analytics for the Sales Command Center
   */
  public async getAnalytics(
    params?: SalesAnalyticsQuery,
    options?: { signal?: AbortSignal }
  ): Promise<SalesAnalyticsDto> {
    const queryParams: Record<string, number> = {
      ...(params?.fromDate !== undefined ? { fromDate: params.fromDate } : {}),
      ...(params?.toDate !== undefined ? { toDate: params.toDate } : {}),
    };
    const res = await apiClient.get<SalesAnalyticsDto | { data: SalesAnalyticsDto }>(
      "/api/sales-orders/analytics",
      queryParams,
      options
    );
    return normalizeSalesAnalyticsDto(unwrapDto(res));
  }

  /**
   * GET /api/sales-orders
   * Fetches paginated sales orders list directly from live backend
   */
  public async getOrders(
    params?: SalesOrderQueryParams,
    options?: { signal?: AbortSignal }
  ): Promise<SalesOrderListResult> {
    const limit = params?.limit ?? 10;
    const page = params?.page ?? 1;
    const queryParams: Record<string, string | number> = {
      limit,
      page,
      ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
      ...(params?.status && params.status !== "all" ? { status: params.status } : {}),
      ...(params?.paymentStatus && params.paymentStatus !== "all"
        ? { paymentStatus: params.paymentStatus }
        : {}),
      ...(params?.customerSegment && params.customerSegment !== "all"
        ? { customerSegment: params.customerSegment }
        : {}),
      ...(params?.categoryId && params.categoryId !== "all"
        ? { categoryId: params.categoryId }
        : {}),
      ...(params?.customerId ? { customerId: params.customerId } : {}),
      ...(params?.orderDateFrom !== undefined ? { orderDateFrom: params.orderDateFrom } : {}),
      ...(params?.orderDateTo !== undefined ? { orderDateTo: params.orderDateTo } : {}),
      ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
      ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
    };

    try {
      const res = await apiClient.get<SalesOrderListResult>("/api/sales-orders", queryParams, options);
      if (res && typeof res === "object" && Array.isArray(res.data)) {
        return res;
      }
      return { totalPages: 0, totalElements: 0, pageOffset: page, pageSize: limit, data: [] };
    } catch (err: unknown) {
      console.warn("[SalesService] GET /api/sales-orders failed:", err);
      return { totalPages: 0, totalElements: 0, pageOffset: page, pageSize: limit, data: [] };
    }
  }

  /**
   * POST /api/sales-orders
   * Creates a new sales order with sanitized payload (additionalProperties: false)
   */
  public async createOrder(
    input: CreateSalesOrderInput,
    options?: { signal?: AbortSignal }
  ): Promise<SalesOrderListDto> {
    const payload = cleanCreateSalesOrderInput(input);
    const res = await apiClient.post<SalesOrderListDto | { data: SalesOrderListDto }>(
      "/api/sales-orders",
      payload,
      options
    );
    const unwrapped = unwrapDto(res);
    if (!unwrapped) throw new Error("Invalid response received from create sales order API");
    return unwrapped;
  }

  /**
   * PUT /api/sales-orders/:id
   * Updates an existing sales order via live backend API
   */
  public async updateOrder(
    id: string,
    input: UpdateSalesOrderInput,
    options?: { signal?: AbortSignal }
  ): Promise<SalesOrderDetailDto> {
    const payload = cleanUpdateSalesOrderInput(input);
    const res = await apiClient.put<SalesOrderDetailDto | { data: SalesOrderDetailDto }>(
      `/api/sales-orders/${encodeURIComponent(id)}`,
      payload,
      options
    );
    const unwrapped = unwrapDto(res);
    if (!unwrapped) throw new Error("Invalid response received from update sales order API");
    return unwrapped;
  }

  private async fetchDirect(targetId: string, options?: { signal?: AbortSignal }): Promise<SalesOrderDetailDto | null> {
    try {
      const res = await apiClient.get<SalesOrderDetailDto | { data: SalesOrderDetailDto }>(
        `/api/sales-orders/${encodeURIComponent(targetId)}`,
        {},
        options
      );
      return unwrapDto(res);
    } catch {
      // ignore
    }
    return null;
  }

  /**
   * GET /api/sales-orders/:id
   * Fetches full sales order details by ID (UUID), Invoice Code (e.g. INV00008), or reference.
   */
  public async getOrderById(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<SalesOrderDetailDto | null> {
    if (!id || !id.trim()) return null;
    const cleanId = id.trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);

    // 1. Direct UUID fetch
    if (isUuid) {
      const direct = await this.fetchDirect(cleanId, options);
      if (direct) return direct;
    }

    // 2. Search orders list by code or id query
    try {
      const list = await this.getOrders({ search: cleanId, limit: 10 }, options);
      const lower = cleanId.toLowerCase();
      const matched =
        list.data.find((o) => o.code?.toLowerCase() === lower || o.id?.toLowerCase() === lower) || list.data[0];

      if (matched) {
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(matched.id)) {
          const full = await this.fetchDirect(matched.id, options);
          if (full) return full;
        }
        return matched as SalesOrderDetailDto;
      }
    } catch {
      // ignore
    }

    // 3. Fallback direct GET
    return this.fetchDirect(cleanId, options);
  }

  /**
   * PATCH or POST /api/sales-orders/:id/complete
   * Marks a sales order as Completed, deducting inventory and updating customer records
   */
  public async completeOrder(id: string): Promise<SalesOrderDetailDto> {
    try {
      const res = await apiClient.patch<SalesOrderDetailDto | { data: SalesOrderDetailDto }>(
        `/api/sales-orders/${encodeURIComponent(id)}/complete`,
        {}
      );
      return unwrapDto(res);
    } catch {
      const res = await apiClient.post<SalesOrderDetailDto | { data: SalesOrderDetailDto }>(
        `/api/sales-orders/${encodeURIComponent(id)}/complete`,
        {}
      );
      return unwrapDto(res);
    }
  }

  /**
   * POST /api/sales-orders/:id/payments
   * Records a payment against a sales order
   */
  public async addPayment(
    id: string,
    payment: SalesOrderPaymentInput
  ): Promise<SalesOrderDetailDto> {
    const res = await apiClient.post<SalesOrderDetailDto | { data: SalesOrderDetailDto }>(
      `/api/sales-orders/${encodeURIComponent(id)}/payments`,
      payment
    );
    return unwrapDto(res);
  }

  /**
   * DELETE /api/sales-orders/:id
   */
  public async deleteOrder(id: string): Promise<void> {
    await apiClient.delete(`/api/sales-orders/${id}`);
  }

  // Legacy compatibility helpers
  public getSales(): SaleItem[] {
    return this.repo.getAll();
  }

  public getSaleById(id: string): SaleItem | undefined {
    return this.repo.getById(id);
  }

  public createSale(sale: Omit<SaleItem, "id"> & { id?: string }): SaleItem {
    const id = sale.id || `SL-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.repo.create({ ...sale, id, orderNo: `ORD-${id.substring(3)}` });
  }

  public updateSale(id: string, updates: Partial<SaleItem>): SaleItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteSale(id: string): boolean {
    void this.deleteOrder(id);
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: SaleItem[]) => void) {
    return this.repo.subscribe(callback);
  }

  /**
   * GET /api/sales-orders/overview
   * Lightweight KPIs for Billing & Invoices overview cards
   */
  public async getOverview(options?: { signal?: AbortSignal }): Promise<{
    totalOrders: number;
    totalInvoiced: number;
    totalCollected: number;
    totalOutstanding: number;
    completedOrders: number;
  }> {
    const res = await apiClient.get<
      | {
          totalOrders: number;
          totalInvoiced: number;
          totalCollected: number;
          totalOutstanding: number;
          completedOrders: number;
        }
      | {
          data: {
            totalOrders: number;
            totalInvoiced: number;
            totalCollected: number;
            totalOutstanding: number;
            completedOrders: number;
          };
        }
    >("/api/sales-orders/overview", undefined, options);
    return unwrapDto(res);
  }

  /**
   * GET /api/sales-orders/:id/returns
   * Fetches return history for a sales order
   */
  public async getReturns(
    salesOrderId: string,
    options?: { signal?: AbortSignal }
  ): Promise<SalesReturnDto[]> {
    try {
      const res = await apiClient.get<SalesReturnDto[]>(
        `/api/sales-orders/${encodeURIComponent(salesOrderId)}/returns`,
        undefined,
        options
      );
      return Array.isArray(res) ? res : [];
    } catch (err: unknown) {
      console.warn("[SalesService] getReturns failed:", err);
      return [];
    }
  }

  /**
   * POST /api/sales-orders/:id/returns
   * Records a product return against a completed sales order
   */
  public async createReturn(
    salesOrderId: string,
    input: CreateSalesReturnInput,
    options?: { signal?: AbortSignal }
  ): Promise<SalesReturnDto> {
    const payload = {
      ...input,
      items: input.items.map((i) => ({
        salesOrderItemId: i.salesOrderItemId,
        quantity: Math.max(1, Number(i.quantity || 1)),
        returnReason: i.returnReason.trim(),
        productCondition: i.productCondition.trim(),
        ...(i.serialNumber?.trim() ? { serialNumber: i.serialNumber.trim() } : {}),
        ...(i.inspectionRemarks?.trim() ? { inspectionRemarks: i.inspectionRemarks.trim() } : {}),
      })),
      ...(input.returnDate ? { returnDate: Math.floor(input.returnDate) } : {}),
      ...(input.paymentModeId?.trim() ? { paymentModeId: input.paymentModeId.trim() } : {}),
      ...(input.refundReference?.trim() ? { refundReference: input.refundReference.trim() } : {}),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
    };

    const res = await apiClient.post<SalesReturnDto | { data: SalesReturnDto }>(
      `/api/sales-orders/${encodeURIComponent(salesOrderId)}/returns`,
      payload,
      options
    );
    return unwrapDto(res);
  }

}

export const salesService = new SalesService();
