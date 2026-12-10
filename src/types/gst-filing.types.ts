export type GstSegment = "B2B" | "B2C" | "MIXED";
export type GstFilingStatus = "Draft" | "Filed";
export type GstInvoiceFilingStatus = "Unfiled" | "Draft" | "Filed";
export type GstDueStatus = "Due" | "Completed";

export interface GstInvoiceRowDto {
  salesOrderId: string;
  code: string;
  orderDate: number;
  customerName: string;
  customerPhone: string;
  customerGstin: string | null;
  segment: "B2B" | "B2C";
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  dueStatus: GstDueStatus;
  filingStatus: GstInvoiceFilingStatus;
  bundleId: string | null;
  bundleCode: string | null;
  bundleTitle: string | null;
}

export interface GstMonthSummaryDto {
  month: string;
  totalInvoices: number;
  b2bInvoices: number;
  b2bTax: number;
  b2cInvoices: number;
  b2cTax: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  filedInvoices: number;
  unfiledInvoices: number;
  dueInvoices: number;
  children: GstInvoiceRowDto[];
}

export interface GstB2cRateRowDto {
  gstRate: number;
  invoiceCount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  grandTotal: number;
}

export interface GstInvoicesSummaryDto {
  totalInvoices: number;
  b2bCount: number;
  b2cCount: number;
  dueCount: number;
  unfiledCount: number;
  filedCount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  grandTotal: number;
  totalDueAmount: number;
}

export interface GstInvoicesResponseDto {
  gstStartDate: number | null;
  rows: GstInvoiceRowDto[];
  totalElements: number;
  totalPages: number;
  page: number;
  limit: number;
  summary: GstInvoicesSummaryDto;
  monthlySummary: GstMonthSummaryDto[];
  b2cRateSummary: GstB2cRateRowDto[];
}

export interface GstBundleDto {
  bundleId: string;
  bundleCode: string;
  title: string;
  segment: GstSegment;
  returnPeriod: string;
  filingStatus: GstFilingStatus;
  filingDate: number | null;
  arnReference: string | null;
  notes: string | null;
  invoiceCount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  grandTotal: number;
  createdDate: number;
  updatedDate: number;
}

export interface GstBundleDetailDto {
  bundle: GstBundleDto;
  invoices: GstInvoiceRowDto[];
}

export interface GstInvoicesQueryParams {
  fromDate?: number;
  toDate?: number;
  segment?: "all" | "B2B" | "B2C";
  dueStatus?: "all" | "Due" | "Completed";
  filingStatus?: "all" | "Unfiled" | "Draft" | "Filed";
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateGstBundlePayload {
  title: string;
  segment: GstSegment;
  returnPeriod: string;
  filingStatus: GstFilingStatus;
  filingDate?: number | null;
  arnReference?: string | null;
  notes?: string | null;
  salesOrderIds: string[];
}

export interface UpdateGstBundlePayload {
  title?: string;
  returnPeriod?: string;
  filingStatus?: GstFilingStatus;
  filingDate?: number | null;
  arnReference?: string | null;
  notes?: string | null;
  addSalesOrderIds?: string[];
  removeSalesOrderIds?: string[];
}
