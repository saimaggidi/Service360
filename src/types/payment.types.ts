export type PaymentMode =
  "Cash" | "UPI" | "Bank Transfer" | "Cheque" | "Card" | "Online";

export interface PaymentAllocationItem {
  invoiceId: string;
  amount: number;
  notes?: string | null;
}

export interface CollectPaymentPayload {
  customerId: string | null;
  paymentDate?: number | string;
  paymentMode: PaymentMode;
  transactionReference?: string | null;
  totalAmount: number;
  advanceAppliedAmount?: number;
  allowUnallocatedAdvance?: boolean;
  allocations: PaymentAllocationItem[];
  nextPromisedDate?: number | string | null;
  collectedBy?: string | null;
  collectedByName?: string | null;
  notes?: string | null;
}

export interface CollectPaymentResult {
  paymentTransaction: PaymentTransactionRecord;
  allocations: PaymentAllocationRecord[];
  receiptNumber: string;
}

export interface ReversePaymentResult {
  paymentTransaction: PaymentTransactionRecord;
  revertedInvoices: Array<{
    invoiceId: string;
    invoiceNumber: string;
    newAmountPaid: number;
    newBalanceDue: number;
    newStatus: string;
  }>;
}

export interface PaymentTransactionRecord {
  paymentTransactionId: string;
  organizationId: string;
  receiptNumber: string;
  customerId: string | null;
  customerName: string;
  customerPhone?: string | null;
  paymentDate: number;
  paymentMode: string;
  transactionReference?: string | null;
  totalAmount: number;
  allocatedAmount: number;
  unallocatedAmount: number;
  nextPromisedDate?: number | null;
  collectedBy?: string | null;
  collectedByName?: string | null;
  cashHandedOver?: number | null;
  officeVerifiedCash?: number | null;
  cashShortfall?: number | null;
  shortfallReason?: string | null;
  notes?: string | null;
  status: string;
  reversalReason?: string | null;
  reversalDate?: number | null;
  createdDate: number;
  allocations?: PaymentAllocationRecord[];
}

export interface PaymentAllocationRecord {
  allocationId: string;
  invoiceId: string;
  invoiceNumber?: string;
  invoiceCategory?: string;
  grandTotal?: number;
  dueDate?: number | null;
  allocatedAmount: number;
  previousBalanceDue: number;
  newBalanceDue: number;
  notes?: string | null;
  createdDate?: number;
}

export interface PaymentReceiptData {
  transaction: PaymentTransactionRecord;
  allocations: PaymentAllocationRecord[];
  customer: {
    customerId: string | null;
    code: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    gstin?: string | null;
  } | null;
}

export interface LedgerEntry {
  id: string;
  date: number;
  type: "INVOICE" | "PAYMENT" | "CREDIT_NOTE" | "REFUND";
  referenceNumber: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface CustomerLedgerCreditNotesSummary {
  totalIssuedCount: number;
  activeAdvanceCount: number;
  totalCreditAmount: number;
  availableCreditAmount: number;
  adjustedCreditAmount: number;
}

export interface CustomerLedgerData {
  customer: {
    customerId: string;
    code: string;
    name: string;
    phone?: string | null;
    email?: string | null;
  } | null;
  summary: {
    totalInvoiced: number;
    totalPaid: number;
    totalAllocated?: number;
    totalUnallocatedAdvance?: number;
    currentOutstanding: number;
    ledgerCount: number;
    creditNotes?: CustomerLedgerCreditNotesSummary;
    totalAvailableAdvanceAndCredit?: number;
    eligibleGeneralAdvanceBalance?: number;
    lockedProductCreditBalance?: number;
  };
  entries: LedgerEntry[];
}

export interface AdvanceSourceItem {
  sourceType:
    "direct_credit_note" | "retained_product_cn" | "unallocated_payment_txn";
  sourceId: string;
  code: string;
  date: number;
  availableAmount: number;
  description: string;
}

export interface LockedProductCreditNote {
  creditNoteId: string;
  code: string;
  issueDate: number;
  reason: string;
  creditAmount: number;
  remainingCredit: number;
  remainingUnsettledAmount: number;
  status: string;
}

export interface CustomerAdvanceRefundRecord {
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

export interface CustomerAdvanceSummary {
  customerId: string;
  eligibleAdvanceBalance: number;
  breakdown: {
    directCreditNotesBalance: number;
    retainedFromProductCnsBalance: number;
    unallocatedPaymentsBalance: number;
  };
  lockedProductCreditBalance: number;
  lockedProductCreditNotes: LockedProductCreditNote[];
  eligibleSources: AdvanceSourceItem[];
  advanceRefundHistory: CustomerAdvanceRefundRecord[];
  allRefundHistory: CustomerAdvanceRefundRecord[];
}

export interface RefundReceiptAllocation {
  allocationId: string;
  sourceType:
    "direct_credit_note" | "retained_product_cn" | "unallocated_payment_txn";
  creditNoteId: string | null;
  paymentTransactionId: string | null;
  sourceCode: string | null;
  allocatedAmount: number;
}

export interface RefundReceiptData {
  refund: CustomerAdvanceRefundRecord;
  customer: {
    customerId: string;
    code: string;
    name: string;
    phone: string | null;
    email: string | null;
  } | null;
  allocations: RefundReceiptAllocation[];
}

export interface PayCustomerAdvancePayload {
  refundAmount: number;
  paymentModeId?: string | null;
  paymentMode: string;
  referenceNo?: string | null;
  refundDate?: number | string;
  notes?: string | null;
  idempotencyKey?: string | null;
}

export interface PayCustomerAdvanceResult {
  refund: CustomerAdvanceRefundRecord;
  receipt: RefundReceiptData;
  updatedSummary: CustomerAdvanceSummary;
}

export interface InvoicePaymentHistoryItem {
  allocationId: string;
  allocatedAmount: number;
  previousBalanceDue: number;
  newBalanceDue: number;
  createdDate: number;
  receiptNumber: string;
  paymentDate: number;
  paymentMode: string;
  transactionReference?: string | null;
  collectedByName?: string | null;
  status?: string;
  reversalReason?: string | null;
  notes?: string | null;
}

export type DueCustomerType = "regular" | "service_guest" | "walkin";

export interface DueCustomerInvoiceItem {
  invoiceId: string;
  invoiceNumber: string;
  invoiceCategory: string;
  sourceType: string;
  invoiceDate: number;
  createdDate?: number;
  dueDate: number | null;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  status: string;
  notes: string | null;
  dueNote?: string | null;
}

export interface DueCustomerSummaryRecord {
  customerKey: string;
  customerId: string | null;
  customerCode: string;
  customerType: DueCustomerType;
  isGuest: boolean;
  customerName: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  totalBilled: number;
  totalPaid: number;
  totalDueAmount: number;
  overdueAmount: number;
  activeDueInvoicesCount: number;
  clearedDueInvoicesCount: number;
  earliestDueDate: number | null;
  latestCreatedDate?: number;
  invoices: DueCustomerInvoiceItem[];
}

export type OrgTransactionDirection = "Credit" | "Debit";

export type OrgTransactionCategory =
  | "Sale Payment"
  | "Product Sale"
  | "Service Payment"
  | "AMC Subscription"
  | "Due Collection"
  | "Due Cleared"
  | "Advance Payment"
  | "Credit Note Advance"
  | "Supplier Purchase"
  | "Operating Expense"
  | "Customer Refund"
  | "Sales Return Refund"
  | "Referral Payout";

export type OrgModuleGroup =
  | "sales"
  | "product"
  | "service"
  | "due"
  | "advance"
  | "purchase"
  | "expense"
  | "refund"
  | "referral";

export type OrgTransactionSourceModule =
  | "payment_transaction"
  | "invoice_payment"
  | "sales_order_payment"
  | "credit_note"
  | "purchase_order_payment"
  | "expense"
  | "customer_refund"
  | "sales_return"
  | "referral_commission";

export type NormalizedPaymentChannel =
  "Cash" | "UPI" | "Card" | "Bank Transfer" | "Cheque" | "Other";

export interface ServiceAgentHandover {
  technicianId: string | null;
  technicianName: string;
  collectedAmount: number;
  submittedAmount: number;
  remainingAmount: number;
  shortfallReason: string | null;
  settlementNotes: string | null;
}

export interface StaffCashHoldingSummary {
  staffId: string | null;
  staffName: string;
  collectedAmount: number;
  submittedAmount: number;
  remainingAmount: number;
  serviceCount: number;
}

export interface OrgUnifiedTransaction {
  id: string;
  code: string;
  direction: OrgTransactionDirection;
  category: OrgTransactionCategory;
  moduleGroup: OrgModuleGroup;
  sourceModule: OrgTransactionSourceModule;
  partyType: "Customer" | "Supplier" | "Staff" | "Expense" | "Referral";
  partyId: string | null;
  partyName: string;
  customerSegment?: "B2B" | "B2C" | null;
  partyPhone: string | null;
  documentType:
    | "receipt"
    | "invoice"
    | "credit_note"
    | "purchase_order"
    | "expense"
    | "refund"
    | "sales_return"
    | "referral_payout";
  documentId: string;
  documentNumber: string;
  receiptNumber: string | null;
  paymentMode: string;
  channel: NormalizedPaymentChannel;
  referenceNo: string | null;
  amount: number;
  transactionDate: number;
  dateKey: string;
  status: "Completed" | "Reversed" | "Cancelled";
  isRealized: boolean;
  isDueCleared: boolean;
  clearedInvoicesCount: number;
  allocatedInvoiceNumbers: string[];
  remarks: string | null;
  attachmentUrl: string | null;
  documentTotal?: number | null;
  remainingDue?: number | null;
  documentStatus?: "Paid" | "Partially Paid" | "Due" | "Completed" | "Reversed" | "Pending";
  serviceRequestId?: string | null;
  serviceScheduledDate?: string | null;
  serviceCompletedDate?: string | null;
  complaintId?: string | null;
  complaintNumber?: string | null;
  coverageType?: "AMC" | "Warranty" | null;
  coverageWaiverAmount?: number | null;
  isFullCoverage?: boolean;
  agentHandover?: ServiceAgentHandover | null;
  channelSplit?: Array<{ channel: NormalizedPaymentChannel; amount: number }> | null;
}

export interface OrgChannelSummary {
  channel: NormalizedPaymentChannel;
  creditAmount: number;
  debitAmount: number;
  netAmount: number;
  count: number;
}

export interface OrgPaymentsOverview {
  totalCredit: number;
  totalDebit: number;
  netCashflow: number;
  realizedCreditCount: number;
  realizedDebitCount: number;
  monthCollected: number;
  monthOutflow: number;
  monthNetCashflow: number;
  dueClearedCount: number;
  totalCoveredValueGiven?: number;
  dueClearedAmount: number;
  pendingCustomerDueAmount: number;
  pendingCustomerDueCount: number;
  overdueCustomerDueAmount: number;
  overdueCustomerDueCount: number;
  pendingSupplierPayableAmount: number;
  pendingSupplierPayableCount: number;
  reversedCount: number;
  serviceCollectedAmount: number;
  productCollectedAmount: number;
  purchasePaidAmount: number;
  expensePaidAmount: number;
  referralPayoutAmount?: number;
  periodSales?: number;
  todaySummary?: {
    openingCash: number;
    salesToday: number;
    collectedToday: number;
    dueToday: number;
    expensesToday: number;
    outgoingToday?: number;
    closingCash: number;
    staffCashInHandToday?: number;
    staffCashHoldingList?: StaffCashHoldingSummary[];
  };
  todayChannels?: OrgChannelSummary[];
  todayBreakdown?: OrgTodayBreakdownDto;
  channels: OrgChannelSummary[];
}

export interface OrgTodayBreakdownDto {
  fromDateKey: string;
  toDateKey: string;
  netToday: number;
  receivedToday: number;
  paidOutToday: number;
  officeCollectedToday: number;
  channels: OrgChannelSummary[];
  services: {
    completedCount: number;
    billedAmount: number;
    customerPaidAmount: number;
    customerDueAmount: number;
    staffHeldAmount: number;
    officeCollectedAmount: number;
    paidServiceCount: number;
    zeroBillingCount: number;
    warrantyCount: number;
    warrantyValueGiven: number;
    amcCount: number;
    amcValueGiven: number;
    openInvoiceCount?: number;
    openInvoiceDueAmount?: number;
    complaintsCount?: number;
    remarksCount?: number;
    byProductCategory?: Array<{
      category: string;
      callCount: number;
      paidCount: number;
      zeroBillingCount: number;
      billedAmount: number;
      collectedAmount: number;
      dueAmount: number;
      coveredValue: number;
    }>;
    byCategory?: Array<{
      category: string;
      callCount: number;
      paidCount: number;
      zeroBillingCount: number;
      billedAmount: number;
      collectedAmount: number;
      dueAmount: number;
      coveredValue: number;
    }>;
    items?: Array<{
      id: string;
      requestNumber: string | null;
      invoiceNumber: string;
      customerName: string;
      category: string;
      serviceType: "Warranty" | "AMC" | "Paid" | "Open";
      billedAmount: number;
      paidAmount: number;
      dueAmount: number;
      coveredValue: number;
    }>;
  };
  salesBySegment: {
    b2b: { count: number; billedAmount: number; collectedAmount: number; dueAmount: number };
    b2c: { count: number; billedAmount: number; collectedAmount: number; dueAmount: number };
  };
  salesByProductCategory?: Array<{
    category: string;
    count: number;
    billedAmount: number;
    collectedAmount: number;
    dueAmount: number;
  }>;
  salesByCategory: Array<{
    category: string;
    count: number;
    billedAmount: number;
    collectedAmount: number;
    dueAmount: number;
  }>;
  advancesAndDues: {
    productCreditNoteCount: number;
    productCreditNoteAmount: number;
    directAdvanceCount: number;
    directAdvanceAmount: number;
    refundReturnCount: number;
    refundReturnAmount: number;
    dueClearedCount: number;
    dueClearedAmount: number;
    dueCollectionCount: number;
    dueCollectionAmount: number;
  };
  outflows: {
    expenseCount: number;
    expenseAmount: number;
    purchaseOrderCount: number;
    purchaseOrderAmount: number;
    refundAmount: number;
    salesReturnRefundAmount: number;
    referralPayoutAmount: number;
    totalOutflowAmount: number;
    items?: Array<{
      id: string;
      code: string;
      category: string;
      partyName: string;
      documentNumber: string;
      paymentMode: string;
      amount: number;
      remarks: string | null;
      transactionDate: number;
    }>;
  };
}

export interface OrgDayWiseLedgerRow {
  dateKey: string;
  openingBalance: number;
  totalCredit: number;
  totalDebit: number;
  netChange: number;
  closingBalance: number;
  transactionCount: number;
  transactions: OrgUnifiedTransaction[];
}

export interface OrgLedgerResponse {
  openingBalanceBeforeRange: number;
  totalCredit: number;
  totalDebit: number;
  netChange: number;
  finalClosingBalance: number;
  days: OrgDayWiseLedgerRow[];
  page?: number;
  limit?: number;
  total?: number;
  totalElements?: number;
  totalPages?: number;
}

export interface OrgPendingDueItem {
  id: string;
  dueType: "customer_due" | "supplier_payable";
  documentId: string;
  documentNumber: string;
  partyKey: string;
  partyId: string | null;
  partyName: string;
  partyPhone: string | null;
  category: string;
  originalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  issueDate: number;
  dueDate: number | null;
  status: "Overdue" | "Pending" | "Partially Paid" | "Settled";
  notes: string | null;
}

export interface OrgTransactionsQueryParams {
  search?: string;
  direction?: "all" | OrgTransactionDirection;
  category?: string;
  source?: "all" | OrgTransactionSourceModule;
  paymentMode?: string;
  status?: "all" | "Completed" | "Reversed" | "Cancelled";
  paymentStatus?: "all" | "paid" | "due";
  customerSegment?: "all" | "B2B" | "B2C";
  fromDate?: string;
  toDate?: string;
  tzOffsetMinutes?: number;
  page?: number;
  limit?: number;
  sortOrder?: "asc" | "desc";
}

export interface OrgLedgerQueryParams {
  fromDate?: string;
  toDate?: string;
  direction?: "all" | OrgTransactionDirection;
  category?: string;
  tzOffsetMinutes?: number;
  page?: number;
  limit?: number;
  includeTransactions?: boolean;
}

export interface OrgDuesQueryParams {
  search?: string;
  dueType?: "all" | "customer_due" | "supplier_payable";
  status?: "active" | "overdue" | "settled" | "all";
  category?: string;
}

export interface OrgTransactionsPageResponse {
  data: OrgUnifiedTransaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
