export type CreditNoteType = "product" | "direct";
export type CreditNoteStatus =
  | "Draft"
  | "Issued"
  | "Adjusted"
  | "Partially Refunded"
  | "Refunded"
  | "Refund Issued"
  | "Partially Settled"
  | "Invoiced"
  | "Cancelled";
export type CreditNoteRefundStatus = "None" | "Partially Refunded" | "Refunded" | "Settled to Advance";
export type CreditNoteGstOption = "Included" | "Excluded";
export type CreditNoteDiscountType = "amount" | "percent";
export type CreditNoteItemType = "product" | "spare_part" | "service";
export type CreditNoteTabFilter = "all" | "advance" | "invoiced";

export interface CreditNoteLineItemInput {
  itemType: CreditNoteItemType;
  productId?: string | null;
  sparePartId?: string | null;
  serviceTypeId?: string | null;
  itemName: string;
  sku?: string | null;
  hsn?: string | null;
  taxId?: string | null;
  quantity: number;
  unitMrp: number;
  discountType: CreditNoteDiscountType;
  discountValue: number;
  offerPrice?: number;
  gstRate: number;
}

export interface CreditNoteLineItem {
  id: string;
  creditNoteItemId: string;
  lineNo: number;
  itemType: CreditNoteItemType;
  productId: string | null;
  sparePartId: string | null;
  serviceTypeId: string | null;
  itemName: string;
  sku: string | null;
  hsn: string | null;
  taxId: string | null;
  quantity: number;
  unitMrp: number;
  discountType: CreditNoteDiscountType;
  discountValue: number;
  offerPrice: number;
  discountAmount: number;
  gstRate: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface CreditNotePayment {
  paymentId: string;
  creditNoteId: string;
  receiptNumber: string;
  amount: number;
  paymentModeId: string | null;
  paymentMode: string;
  referenceNo: string | null;
  paymentDate: number;
  notes: string | null;
  createdDate: number;
}

export interface AddCreditNotePaymentPayload {
  amount: number;
  paymentModeId?: string | null;
  paymentMode?: string | null;
  referenceNo?: string | null;
  paymentDate?: number | string | null;
  notes?: string | null;
}

export interface CustomerRefundRecord {
  refundId: string;
  code: string;
  customerId: string | null;
  refundSource: "credit_note" | "advance_payment";
  creditNoteId: string | null;
  requestedAmount: number;
  refundAmount: number;
  retainedToAdvanceAmount: number;
  unsettledBalanceSnapshot: number;
  eligibleBefore: number;
  eligibleAfter: number;
  paymentModeId: string | null;
  paymentMode: string;
  referenceNo: string | null;
  refundDate: number;
  notes: string | null;
  status: "Completed" | "Reversed" | "Cancelled";
  createdDate: number;
}

export interface LinkedCustomerProductDetails {
  customerProductId: string;
  productName: string;
  brand: string | null;
  modelName: string | null;
  serialNumber: string | null;
  invoiceNumber: string | null;
  salesOrderId: string | null;
}

export interface CreditNoteRecord {
  id: string;
  creditNoteId: string;
  organizationId: string;
  code: string;
  noteType: CreditNoteType;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  customerCity: string | null;
  customerGstin: string | null;
  customerAddress: string | null;
  customerProductId: string | null;
  sourceSalesOrderId: string | null;
  customerProductDetails: LinkedCustomerProductDetails | null;
  issueDate: number;
  reason: string;
  description: string | null;
  status: CreditNoteStatus;
  refundStatus: CreditNoteRefundStatus;
  gstOption: CreditNoteGstOption;
  subtotalAmount: number;
  billDiscountType: CreditNoteDiscountType;
  billDiscountValue: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  creditAmount: number;
  adjustedAmount: number;
  remainingCredit: number;
  refundedAmount: number;
  retainedAdvanceAmount: number;
  availableRefundableBalance: number;
  remainingUnsettledAmount: number;
  balancePayable: number;
  paymentModeId: string | null;
  paymentMode: string | null;
  referenceNo: string | null;
  paymentTransactionId: string | null;
  convertedSalesOrderId: string | null;
  convertedInvoiceId: string | null;
  convertedInvoiceNumber: string | null;
  convertedDate: number | null;
  notes: string | null;
  itemsSummary: string;
  itemsCount: number;
  createdDate: number;
  updatedDate: number;
  items?: CreditNoteLineItem[];
  payments?: CreditNotePayment[];
  refundHistory?: CustomerRefundRecord[];
}

export interface CreateCreditNotePayload {
  noteType?: CreditNoteType;
  customerId?: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerCity?: string | null;
  customerGstin?: string | null;
  customerAddress?: string | null;
  customerProductId?: string | null;
  sourceSalesOrderId?: string | null;
  issueDate?: number | string | null;
  reason: string;
  description?: string | null;
  status?: "Draft" | "Issued";
  gstOption: CreditNoteGstOption;
  billDiscountType: CreditNoteDiscountType;
  billDiscountValue: number;
  creditAmount: number;
  paymentModeId?: string | null;
  paymentMode?: string | null;
  referenceNo?: string | null;
  notes?: string | null;
  items: CreditNoteLineItemInput[];
}

export interface RefundCreditNotePayload {
  requestedAmount: number;
  refundAmount: number;
  retainRemainingAsAdvance?: boolean;
  paymentModeId?: string | null;
  paymentMode: string;
  referenceNo?: string | null;
  refundDate?: number | string | null;
  notes?: string | null;
  idempotencyKey?: string | null;
}

export interface RefundCreditNoteResponse {
  creditNote: CreditNoteRecord;
  refund: CustomerRefundRecord;
  receiptNumber: string;
}

export type UpdateCreditNotePayload = Partial<Omit<CreateCreditNotePayload, "status">> & {
  status?: "Draft" | "Issued" | "Cancelled";
};

export interface ConvertCreditNotePayload {
  dueDate?: number | string | null;
  dueNote?: string | null;
  notes?: string | null;
  additionalPaymentAmount?: number;
  additionalPaymentModeId?: string | null;
  additionalPaymentMode?: string | null;
  additionalPaymentDate?: number | string | null;
  additionalReferenceNo?: string | null;
}

export interface ApplyCreditNotePayload {
  invoiceId: string;
  amount?: number;
  notes?: string | null;
}

export interface CreditNoteListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: CreditNoteStatus;
  tab?: CreditNoteTabFilter;
  customerId?: string;
  issueDateFrom?: number;
  issueDateTo?: number;
  sortBy?: "createdAt" | "issueDate" | "code" | "grandTotal" | "creditAmount" | "customerName";
  sortOrder?: "asc" | "desc";
}

export interface CreditNoteListResponse {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: CreditNoteRecord[];
}

export interface CreditNoteStats {
  totalNotes: number;
  draftCount: number;
  issuedCount: number;
  adjustedCount: number;
  partiallyRefundedCount: number;
  refundedCount: number;
  partiallySettledCount: number;
  invoicedCount: number;
  cancelledCount: number;
  pendingConversionCount: number;
  invoicedOrAdjustedCount: number;
  totalOrderValue: number;
  totalAdvanceHeld: number;
  totalAdjustedToInvoice: number;
  totalRefundedAmount: number;
  totalUnsettledAmount: number;
}

export interface CustomerCreditNoteSummary {
  totalCreditNotes: number;
  productNotesCount: number;
  directNotesCount: number;
  activeCreditNotesCount: number;
  draftCount: number;
  invoicedCount: number;
  adjustedCount: number;
  totalOrderValue: number;
  totalCreditAmount: number;
  availableCreditAmount: number;
  adjustedCreditAmount: number;
  totalRefundedAmount: number;
  totalRetainedAdvanceAmount: number;
  totalUnsettledAmount: number;
}

export interface CustomerCreditNotesResult {
  customerId: string;
  summary: CustomerCreditNoteSummary;
  creditNotes: CreditNoteRecord[];
}

export interface ConvertToInvoiceResponse {
  creditNote: CreditNoteRecord;
  invoiceId: string;
  invoiceNumber: string;
  salesOrderId: string | null;
  receiptNumber: string | null;
  additionalPaymentReceiptNumber: string | null;
  additionalPaymentAmount: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  status: string;
}

export interface ApplyCreditNoteResponse {
  creditNote: CreditNoteRecord;
  invoiceId: string;
  invoiceNumber: string;
  appliedAmount: number;
  newInvoiceBalanceDue: number;
  newInvoiceStatus: string;
}
