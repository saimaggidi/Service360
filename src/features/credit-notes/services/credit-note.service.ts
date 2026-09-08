import { StorageRepository } from "@/services/storage/repository.service";
import type { CreditNoteItem } from "@/types/credit-note.types";

const initialCreditNotes: CreditNoteItem[] = [
  { id: "CN-3301", customer: "Acme Manufacturing", phone: "+91 98450 12345", product: "CoolBreeze 2 Ton Split AC", date: "2026-08-02", amount: 42000, advance: 15000, reason: "Advance received", status: "Issued" },
  { id: "CN-3302", customer: "Green Valley Apartments", phone: "+91 98765 43210", product: "AquaPure RO Purifier X7", date: "2026-08-01", amount: 18500, advance: 5000, reason: "Sales return", status: "Adjusted" },
  { id: "CN-3303", customer: "Sunrise Hospital", phone: "+91 99887 65432", product: "MediScan Ultrasound Pro", date: "2026-07-29", amount: 1250000, advance: 300000, reason: "Booking advance", status: "Invoiced" },
  { id: "CN-3304", customer: "Metro Residency", phone: "+91 98450 99876", product: "SolarMax 5kW Panel Kit", date: "2026-07-27", amount: 285000, advance: 50000, reason: "Advance received", status: "Draft" },
  { id: "CN-3305", customer: "Prakash Industries", phone: "+91 98765 11122", product: "PowerSafe 5KVA UPS", date: "2026-07-25", amount: 68000, advance: 68000, reason: "Price adjustment", status: "Cancelled" },
];

class CreditNoteService {
  private repo = new StorageRepository<CreditNoteItem>("credit_notes", initialCreditNotes);

  public getCreditNotes(): CreditNoteItem[] {
    return this.repo.getAll();
  }

  public getCreditNoteById(id: string): CreditNoteItem | undefined {
    return this.repo.getById(id);
  }

  public createCreditNote(item: Omit<CreditNoteItem, "id"> & { id?: string }): CreditNoteItem {
    const id = item.id || `CN-${Math.floor(3300 + Math.random() * 900)}`;
    return this.repo.create({ ...item, id });
  }

  public updateCreditNote(id: string, updates: Partial<CreditNoteItem>): CreditNoteItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteCreditNote(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: CreditNoteItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const creditNoteService = new CreditNoteService();
