export type InvoiceStatus = "Paid" | "Unpaid" | "Overdue" | "Partially Paid" | "Draft" | "Cancelled";

export interface InvoiceItem {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerPhone?: string;
  amount: number;
  paidAmount: number;
  dueAmount: number;
  date: string;
  dueDate: string;
  status: InvoiceStatus;
}
