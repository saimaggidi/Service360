/**
 * Sales Order Types strictly matching Swagger OpenAPI schema:
 * - POST /api/sales-orders
 * - GET  /api/sales-orders
 */

export type SalesOrderStatus = "Draft" | "Completed";

export type SalesOrderItemType = "product" | "spare_part" | "service";

export interface SalesOrderItemInput {
  salesOrderItemId?: string | null;
  itemType: SalesOrderItemType;
  productId?: string | null;
  sparePartId?: string | null;
  serviceTypeId?: string | null;
  itemName: string;
  sku?: string | null;
  hsn?: string | null;
  taxId?: string | null;
  quantity: number;
  unitPrice: number;
  unitMrp: number;
  discountAmount: number;
  gstRate: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
  addToCustomerProfile?: boolean;
  batchAllocationMode?: "FEFO" | "MANUAL";
  batchAllocations?: Array<{
    batchId: string;
    quantity: number;
  }>;
  id?: string;
  returnedQuantity?: number;
  availableReturnQuantity?: number;
}

export interface SalesOrderPaymentInput {
  paymentModeId: string;
  amount: number;
  paymentDate: number; // Unix seconds
  referenceNo?: string | null;
  notes?: string | null;
}

export interface CreateSalesOrderInput {
  customerId?: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerGstin?: string | null;
  customerSegment?: "B2B" | "B2C" | null;
  orderDate: number; // Unix seconds
  grossAmount?: number;
  discountAmount?: number;
  taxableAmount?: number;
  taxAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  otherCharges?: number;
  roundOff?: number;
  grandTotal: number;
  advanceAppliedAmount?: number;
  status: SalesOrderStatus;
  notes?: string | null;
  items: SalesOrderItemInput[];
  payments?: SalesOrderPaymentInput[];
  returns?: SalesReturnDto[];
}

export type UpdateSalesOrderInput = Partial<CreateSalesOrderInput>;

export interface SalesOrderListDto {
  id: string;
  code: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerSegment?: "B2B" | "B2C";
  orderDate: number; // Unix seconds
  taxableAmount: number;
  taxAmount: number;
  otherCharges: number;
  grandTotal: number;
  amountPaid: number;
  advanceAppliedAmount?: number;
  balanceDue: number;
  status: SalesOrderStatus;
  completedAt: number | null;
  itemsCount: number;
  createdAt: number; // Unix seconds
}

export interface SalesOrderDetailDto extends SalesOrderListDto {
  customerGstin?: string | null;
  customerAddress?: string | null;
  customerEmail?: string | null;
  grossAmount?: number;
  discountAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  roundOff?: number;
  notes?: string | null;
  items?: SalesOrderItemInput[];
  payments?: SalesOrderPaymentInput[];
  returns?: SalesReturnDto[];
}

export interface SalesOrderListResult {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: SalesOrderListDto[];
}

export interface SalesOrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SalesOrderStatus | string;
  paymentStatus?: "paid" | "due" | string;
  customerSegment?: "B2B" | "B2C" | string;
  categoryId?: string;
  customerId?: string;
  orderDateFrom?: number;
  orderDateTo?: number;
  sortBy?: "orderDate" | "grandTotal" | "createdAt" | string;
  sortOrder?: "asc" | "desc";
}

// Legacy UI Compatibility Interface
export interface SaleItem {
  id: string;
  sl?: string;
  orderNo: string;
  customerName: string;
  customerPhone?: string;
  productName: string;
  amount: number;
  paymentMode: string;
  date: string;
  salesExecutive?: string;
  status: "Completed" | "Pending" | "Cancelled" | "Refunded" | "Draft";
}

export type SalesReturnResolution = 'Refund' | 'Replacement' | 'Repair' | 'Store Credit';

export interface CreateSalesReturnItemInput {
  salesOrderItemId: string;
  quantity: number;
  returnReason: string;
  productCondition: string;
  serialNumber?: string | null;
  inspectionRemarks?: string | null;
}

export interface CreateSalesReturnInput {
  returnDate?: number;
  resolution: SalesReturnResolution;
  paymentModeId?: string | null;
  refundReference?: string | null;
  notes?: string | null;
  items: CreateSalesReturnItemInput[];
}

export interface SalesReturnItemDto {
  id: string;
  salesReturnId: string;
  salesOrderItemId: string;
  itemType: string;
  productId: string | null;
  sparePartId: string | null;
  serviceTypeId: string | null;
  itemName: string;
  sku: string | null;
  hsn: string | null;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  taxableAmount: number;
  taxAmount: number;
  returnTotal: number;
  returnReason: string;
  productCondition: string;
  serialNumber: string | null;
  inspectionRemarks: string | null;
  inventoryRestocked: boolean;
  createdDate: number;
}

export interface SalesReturnDto {
  id: string;
  code: string;
  salesOrderId: string;
  salesOrderCode: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  returnDate: number;
  resolution: SalesReturnResolution;
  paymentModeId: string | null;
  refundReference: string | null;
  totalTaxableAmount: number;
  totalTaxAmount: number;
  totalReturnAmount: number;
  status: string;
  notes: string | null;
  createdDate: number;
  items: SalesReturnItemDto[];
}

export interface SalesAnalyticsQuery {
  fromDate?: number;
  toDate?: number;
}

export interface SalesAnalyticsKpisDto {
  periodInvoiced: number;
  periodCollected: number;
  periodOutstanding: number;
  periodOrders: number;
  completedOrders: number;
  avgOrderValue: number;
  collectionRatePct: number;
  returnsTotal: number;
  netRevenue: number;
  previousPeriodInvoiced: number;
  invoicedDeltaPct: number;
  totalQuotesCount: number;
  totalQuotedValue: number;
  acceptedQuotedValue: number;
  quoteAcceptancePct: number;
  overallOutstanding: number;
}

export interface SalesAnalyticsFunnelDto {
  leadsCount: number;
  quotationSharedLeads: number;
  quotationsCount: number;
  quotedValue: number;
  acceptedQuotesCount: number;
  acceptedValue: number;
  ordersCount: number;
  invoicedValue: number;
  collectedOrdersCount: number;
  collectedValue: number;
}

export interface SalesAnalyticsTrendPointDto {
  date: string;
  invoiced: number;
  collected: number;
  orders: number;
}

export interface SalesTopProductDto {
  itemName: string;
  itemType: string;
  quantity: number;
  revenue: number;
}

export interface SalesTopExecutiveDto {
  userId: string | null;
  name: string;
  ordersCount: number;
  invoiced: number;
  collected: number;
}

export interface SalesTopCustomerDto {
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  ordersCount: number;
  invoiced: number;
  collected: number;
  outstanding: number;
}

export interface SalesStatusBreakdownDto {
  status: string;
  count: number;
  amount: number;
}

export interface SalesActionQuotationDto {
  id: string;
  code: string;
  customerName: string;
  grandTotal: number;
  validUntil: number;
  itemsCount: number;
  statusName: string;
}

export interface SalesActionInvoiceDto {
  id: string;
  code: string;
  customerName: string;
  grandTotal: number;
  balanceDue: number;
  orderDate: number;
  status: string;
}

export interface SalesAnalyticsDto {
  fromDate: number;
  toDate: number;
  kpis: SalesAnalyticsKpisDto;
  funnel: SalesAnalyticsFunnelDto;
  trend: SalesAnalyticsTrendPointDto[];
  topProducts: SalesTopProductDto[];
  topExecutives: SalesTopExecutiveDto[];
  topCustomers: SalesTopCustomerDto[];
  statusBreakdown: SalesStatusBreakdownDto[];
  actionItems: {
    pendingQuotations: SalesActionQuotationDto[];
    unpaidInvoices: SalesActionInvoiceDto[];
  };
}
