export type CreditNoteStatus = "Draft" | "Issued" | "Adjusted" | "Invoiced" | "Cancelled";

export interface CreditNoteItem {
  id: string;
  customer: string;
  phone: string;
  product: string;
  date: string;
  amount: number;
  advance: number;
  reason: string;
  status: CreditNoteStatus;
}
