export type PaymentMethod = "UPI" | "Cash" | "Bank Transfer" | "Credit Card" | "Cheque";

export interface PaymentItem {
  id: string;
  paymentNo: string;
  customerName: string;
  customerPhone?: string;
  amount: number;
  paymentMode: PaymentMethod;
  date: string;
  referenceNo?: string;
  status: "Completed" | "Pending" | "Failed";
}

export interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  paidTo: string;
  date: string;
  approvedBy?: string;
  status: "Approved" | "Pending Approval" | "Rejected";
}
