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
  type: 'INVOICE' | 'PAYMENT';
  referenceNumber: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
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
  };
  entries: LedgerEntry[];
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
