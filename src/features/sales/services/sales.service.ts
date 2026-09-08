import { StorageRepository } from "@/services/storage/repository.service";
import type { SaleItem } from "@/types/sales.types";

const initialSales: SaleItem[] = [
  {
    id: "SL-9001",
    sl: "01",
    orderNo: "ORD-9001",
    customerName: "Ramesh Kumar",
    customerPhone: "9848012345",
    productName: "Aqua Grand+ RO UV UF",
    amount: 18500,
    paymentMode: "UPI",
    date: "2026-01-10",
    salesExecutive: "Meera Nair",
    status: "Completed",
  },
  {
    id: "SL-9002",
    sl: "02",
    orderNo: "ORD-9002",
    customerName: "Krishna",
    customerPhone: "9182029042",
    productName: "Aqua Peral Copper RO+CAA",
    amount: 24000,
    paymentMode: "Bank Transfer",
    date: "2026-01-12",
    salesExecutive: "Anand Krishnan",
    status: "Completed",
  },
  {
    id: "SL-9003",
    sl: "03",
    orderNo: "ORD-9003",
    customerName: "Suresh Reddy",
    customerPhone: "9701234567",
    productName: "Commercial RO 50 LPH",
    amount: 53100,
    paymentMode: "Cheque",
    date: "2026-01-15",
    salesExecutive: "Rajesh Gupta",
    status: "Pending",
  },
];

class SalesService {
  private repo = new StorageRepository<SaleItem>("sales", initialSales);

  public getSales(): SaleItem[] {
    return this.repo.getAll();
  }

  public getSaleById(id: string): SaleItem | undefined {
    return this.repo.getById(id);
  }

  public createSale(sale: Omit<SaleItem, "id"> & { id?: string }): SaleItem {
    const id = sale.id || `SL-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.repo.create({ ...sale, id, orderNo: `ORD-${id.substring(3)}` });
  }

  public updateSale(id: string, updates: Partial<SaleItem>): SaleItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteSale(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: SaleItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const salesService = new SalesService();
