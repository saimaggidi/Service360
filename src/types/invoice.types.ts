export type InvoiceCategory =
  | 'Product Sale'
  | 'Spare Part Sale'
  | 'Combined Sale'
  | 'AMC Subscription'
  | 'AMC Renewal'
  | 'Warranty Service'
  | 'Service Booking'
  | 'Service Charge'
  | 'General';

export type InvoiceSourceType =
  | 'sales_order'
  | 'service_booking'
  | 'amc_contract'
  | 'warranty_claim'
  | 'manual';

export type InvoicePaymentStatus = 'Pending' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';

export interface InvoicePaymentRecord {
  id: string;
  invoiceId: string;
  customerId: string | null;
  paymentMode: string;
  amount: number;
  paymentDate: number;
  referenceNo?: string | null;
  notes?: string | null;
  createdDate?: number;
}

export interface UnifiedInvoice {
  id: string;
  invoiceId?: string;
  invoiceNumber: string;
  customerId: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  invoiceCategory: InvoiceCategory;
  sourceType: InvoiceSourceType;
  sourceId?: string | null;
  invoiceDate: number;
  dueDate?: number | null;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  exchangeAmount?: number;
  exchangeDetails?: {
    id: string;
    exchangeProductName: string;
    offerPrice: number;
    exchangeImageUrl?: string | null;
    status: string;
  } | null;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  status: InvoicePaymentStatus;
  notes?: string | null;
  dueNote?: string | null;
  payments?: InvoicePaymentRecord[];
  createdDate?: number;
  updatedDate?: number;
}

export interface CreateUnifiedInvoiceInput {
  invoiceNumber?: string;
  customerId: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  invoiceCategory?: InvoiceCategory;
  sourceType?: InvoiceSourceType;
  sourceId?: string | null;
  dueDate?: string | number | null;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  exchangeAmount?: number;
  exchangeDetails?: {
    exchangeProductName: string;
    offerPrice: number;
    exchangeImageUrl?: string | null;
    status?: string;
    newProductId?: string | null;
    brand?: string | null;
    modelNumber?: string | null;
    serialNumber?: string | null;
    productCondition?: string | null;
    notes?: string | null;
  } | null;
  grandTotal: number;
  amountPaid?: number;
  initialPayment?: number;
  paymentMode?: string;
  dueNote?: string | null;
  notes?: string | null;
  salesSourceType?: "lead_source" | "referral";
  salesLeadSourceId?: string | null;
  salesReferralId?: string | null;
  salesSourceName?: string | null;
  commissionItems?: Array<{
    productId?: string | null;
    productName?: string | null;
    sku?: string | null;
    quantity: number;
    unitPrice: number;
    taxableAmount: number;
    gstAmount?: number;
    totalAmount?: number;
    customerProductId?: string | null;
  }>;
}

export interface RecordPaymentInput {
  amount: number;
  paymentMode?: string;
  referenceNo?: string;
  notes?: string;
}

