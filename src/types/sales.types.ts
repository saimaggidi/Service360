export type SaleStatus = "Completed" | "Pending" | "Cancelled" | "Refunded";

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
  status: SaleStatus;
}
