import { StorageRepository } from "@/services/storage/repository.service";
import type { InvoiceItem } from "@/types/billing.types";

const initialInvoices: InvoiceItem[] = [
  { id: "INV-9001", invoiceNo: "INV-9001", customerName: "Acme Manufacturing", customerPhone: "+91 98450 12345", amount: 42000, paidAmount: 42000, dueAmount: 0, date: "2026-08-01", dueDate: "2026-08-15", status: "Paid" },
  { id: "INV-9002", invoiceNo: "INV-9002", customerName: "Green Valley Apartments", customerPhone: "+91 98765 43210", amount: 18500, paidAmount: 10000, dueAmount: 8500, date: "2026-08-03", dueDate: "2026-08-17", status: "Partially Paid" },
  { id: "INV-9003", invoiceNo: "INV-9003", customerName: "Sunrise Hospital", customerPhone: "+91 99887 65432", amount: 125000, paidAmount: 0, dueAmount: 125000, date: "2026-07-20", dueDate: "2026-08-04", status: "Overdue" },
];

class BillingService {
  private repo = new StorageRepository<InvoiceItem>("invoices", initialInvoices);

  public getInvoices(): InvoiceItem[] {
    return this.repo.getAll();
  }

  public getInvoiceById(id: string): InvoiceItem | undefined {
    return this.repo.getById(id);
  }

  public createInvoice(item: Omit<InvoiceItem, "id"> & { id?: string }): InvoiceItem {
    const id = item.id || `INV-${Math.floor(9000 + Math.random() * 900)}`;
    return this.repo.create({ ...item, id, invoiceNo: id });
  }

  public updateInvoice(id: string, updates: Partial<InvoiceItem>): InvoiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteInvoice(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: InvoiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const billingService = new BillingService();
