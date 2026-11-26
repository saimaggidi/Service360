export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Card' | 'Online';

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
  type: 'INVOICE' | 'PAYMENT' | 'CREDIT_NOTE' | 'REFUND';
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
  sourceType: 'direct_credit_note' | 'retained_product_cn' | 'unallocated_payment_txn';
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
  refundSource: 'credit_note' | 'advance_payment';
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
  status: 'Completed' | 'Reversed' | 'Cancelled';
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
  sourceType: 'direct_credit_note' | 'retained_product_cn' | 'unallocated_payment_txn';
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

export type DueCustomerType = 'regular' | 'service_guest' | 'walkin';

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
