import { StorageRepository } from "@/services/storage/repository.service";
import type { Quotation } from "@/types/quotation.types";

const initialQuotations: Quotation[] = [
  {
    id: "QT-8091",
    sl: "01",
    quotationNo: "QT-8091",
    customerName: "Ramesh Kumar",
    customerPhone: "9848012345",
    date: "2025-12-24",
    expiryDate: "2026-01-24",
    status: "Sent",
    subtotal: 16000,
    taxAmount: 2500,
    totalAmount: 18500,
  },
  {
    id: "QT-8092",
    sl: "02",
    quotationNo: "QT-8092",
    customerName: "Krishna",
    customerPhone: "9182029042",
    date: "2025-12-28",
    expiryDate: "2026-01-28",
    status: "Draft",
    subtotal: 21000,
    taxAmount: 3000,
    totalAmount: 24000,
  },
  {
    id: "QT-8093",
    sl: "03",
    quotationNo: "QT-8093",
    customerName: "Suresh Reddy",
    customerPhone: "9701234567",
    date: "2026-01-02",
    expiryDate: "2026-02-02",
    status: "Approved",
    subtotal: 45000,
    taxAmount: 8100,
    totalAmount: 53100,
  },
];

class QuotationService {
  private repo = new StorageRepository<Quotation>("quotations", initialQuotations);

  public getQuotations(): Quotation[] {
    return this.repo.getAll();
  }

  public getQuotationById(id: string): Quotation | undefined {
    return this.repo.getById(id);
  }

  public createQuotation(q: Omit<Quotation, "id"> & { id?: string }): Quotation {
    const id = q.id || `QT-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.repo.create({ ...q, id, quotationNo: id });
  }

  public updateQuotation(id: string, updates: Partial<Quotation>): Quotation | undefined {
    return this.repo.update(id, updates);
  }

  public deleteQuotation(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: Quotation[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const quotationService = new QuotationService();
