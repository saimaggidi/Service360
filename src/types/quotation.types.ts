export type QuotationStatus =
  | "Draft"
  | "Sent"
  | "Approved"
  | "Rejected"
  | "Expired"
  | string;

export type GstOption = "included" | "excluded";
export type DiscountType = "percent" | "amount";

export interface QuotationSourceRef {
  id: string;
  name: string;
  color?: string | null;
}

export interface QuotationStatusRef {
  id: string;
  name: string;
  color?: string | null;
}

/**
 * Line item input for creating / updating quotations
 * Matches Swagger QuotationItemInput
 */
export interface QuotationItemInput {
  productId?: string | null;
  productName: string;
  hsn: string;
  taxId?: string | null;
  quantity: number;
  mrp: number;
  discountType: DiscountType;
  discountValue: number;
  offerPrice: number;
  discountAmount: number;
  discountPercent: number;
  gstRate: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

/**
 * Request payload for POST /api/quotations
 * Matches Swagger CreateQuotationInput
 */
export interface CreateQuotationInput {
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  address?: string | null;
  sourceType?: "lead_source" | "referral";
  leadSourceId?: string | null;
  referralId?: string | null;
  referrerName?: string | null;
  referrerPhone?: string | null;
  leadId?: string | null;
  quoteDate: number; // unix seconds
  validUntil: number; // unix seconds
  gstOption: GstOption;
  extraDiscountType: DiscountType;
  extraDiscountValue: number;
  grossMrp: number;
  itemDiscountAmount: number;
  overallDiscountAmount: number;
  netTaxableAmount: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOff: number;
  grandTotal: number;
  quotationStatusId?: string;
  items: QuotationItemInput[];
}

/**
 * Request payload for PUT /api/quotations/:id
 * Matches Swagger UpdateQuotationInput
 */
export type UpdateQuotationInput = Partial<CreateQuotationInput>;

/**
 * Line item returned inside QuotationDetailDto
 * Matches Swagger QuotationItemDto
 */
export interface QuotationItemDto {
  id: string;
  lineNo: number;
  productId?: string | null;
  productName: string;
  hsn: string;
  taxId?: string | null;
  quantity: number;
  mrp: number;
  discountType: DiscountType;
  discountValue: number;
  offerPrice: number;
  discountAmount: number;
  discountPercent: number;
  gstRate: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

/**
 * Detail response payload from create/update/changeStatus
 * Matches Swagger QuotationDetailDto
 */
export interface QuotationDetailDto {
  id: string;
  code: string;
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  address?: string | null;
  sourceType?: "lead_source" | "referral";
  leadSource: QuotationSourceRef | null;
  referral?: { id: string; code: string; name: string } | null;
  referrerName?: string | null;
  referrerPhone?: string | null;
  leadId?: string | null;
  quoteDate: number;
  validUntil: number;
  gstOption: GstOption;
  extraDiscountType: DiscountType;
  extraDiscountValue: number;
  grossMrp: number;
  itemDiscountAmount: number;
  overallDiscountAmount: number;
  netTaxableAmount: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOff: number;
  grandTotal: number;
  status: QuotationStatusRef;
  items: QuotationItemDto[];
  createdAt: number;
  updatedAt: number;
}

/**
 * Row returned by GET /api/quotations
 * Matches Swagger QuotationListDto
 */
export interface QuotationListDto {
  id: string;
  code: string;
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  sourceType?: "lead_source" | "referral";
  leadSource: QuotationSourceRef | null;
  referral?: { id: string; code: string; name: string } | null;
  quoteDate: number;
  validUntil: number;
  netTaxableAmount: number;
  grandTotal: number;
  status: QuotationStatusRef;
  itemsCount: number;
  createdAt: number;
}

/**
 * Paginated response from GET /api/quotations
 * Matches Swagger QuotationListResult
 */
export interface QuotationListResult {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: QuotationListDto[];
}

/**
 * Query parameters for GET /api/quotations
 */
export interface QuotationQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  statusId?: string;
  customerId?: string;
  leadId?: string;
  sourceId?: string;
  productId?: string;
  quoteDateFrom?: number;
  quoteDateTo?: number;
  sortBy?: "code" | "customerName" | "quoteDate" | "grandTotal" | "createdAt";
  sortOrder?: "asc" | "desc";
  [key: string]: string | number | undefined;
}

export interface QuotationStatusCount {
  id: string;
  name: string;
  color?: string | null;
  count: number;
}

export interface QuotationStats {
  total: number;
  byStatus: QuotationStatusCount[];
  totalQuotedValue: number;
  acceptedValue: number;
  newThisMonth: number;
}

/**
 * Legacy UI types for backwards compatibility
 */
export type QuotationItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  totalAmount: number;
};

export type Quotation = {
  id: string;
  sl?: string;
  quotationNo: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  date: string;
  expiryDate: string;
  status: QuotationStatus;
  subtotal: number;
  taxAmount: number;
  discountAmount?: number;
  totalAmount: number;
  items?: QuotationItem[];
  notes?: string;
};
