import { StorageRepository } from "@/services/storage/repository.service";
import type { PaymentItem, ExpenseItem } from "@/types/finance.types";

const initialPayments: PaymentItem[] = [
  { id: "PAY-1001", paymentNo: "PAY-1001", customerName: "Acme Manufacturing", amount: 42000, paymentMode: "UPI", date: "2026-08-05", referenceNo: "UPI/628192019", status: "Completed" },
  { id: "PAY-1002", paymentNo: "PAY-1002", customerName: "Green Valley Apartments", amount: 10000, paymentMode: "Bank Transfer", date: "2026-08-06", referenceNo: "NEFT/881920", status: "Completed" },
  { id: "PAY-1003", paymentNo: "PAY-1003", customerName: "Sunrise Hospital", amount: 125000, paymentMode: "Cheque", date: "2026-08-08", referenceNo: "CHQ/001928", status: "Pending" },
];

class FinanceService {
  private repo = new StorageRepository<PaymentItem>("payments", initialPayments);

  public getPayments(): PaymentItem[] {
    return this.repo.getAll();
  }

  public getPaymentById(id: string): PaymentItem | undefined {
    return this.repo.getById(id);
  }

  public createPayment(item: Omit<PaymentItem, "id"> & { id?: string }): PaymentItem {
    const id = item.id || `PAY-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.repo.create({ ...item, id, paymentNo: id });
  }

  public updatePayment(id: string, updates: Partial<PaymentItem>): PaymentItem | undefined {
    return this.repo.update(id, updates);
  }

  public deletePayment(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: PaymentItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const financeService = new FinanceService();
