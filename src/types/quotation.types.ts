export type QuotationStatus = "Draft" | "Sent" | "Approved" | "Rejected" | "Expired";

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
