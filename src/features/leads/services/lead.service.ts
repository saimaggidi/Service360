import { StorageRepository } from "@/services/storage/repository.service";
import type { LeadItem, LeadStatus } from "@/types/lead.types";

export const initialLeads: LeadItem[] = [
  {
    id: "L1",
    sl: "01",
    customerName: "Krishna",
    phone: "9182029042",
    address: "F-NO: 101, SAI SHAKTI TOWERS, GOWTHAM NAGAR, GOWTHAM NAGAR, NIZAMABAD, 503165 Gowtham Nagar",
    productInterest: "Aqua Peral Copper RO+CAA",
    followUpDate: "01/01/2026",
    status: "New",
    source: "WhatsApp",
  },
  {
    id: "L2",
    sl: "02",
    customerName: "Ramesh Kumar",
    phone: "9848012345",
    address: "H-NO: 4-2-88, HANUMAN NAGAR, KHAMMAM, 507002 Hanuman Nagar",
    productInterest: "Aqua Grand+ RO UV UF",
    followUpDate: "05/01/2026",
    status: "Quotation Shared",
    source: "Walk-in",
  },
  {
    id: "L3",
    sl: "03",
    customerName: "Suresh Reddy",
    phone: "9701234567",
    address: "PLOT 12, JUBILEE HILLS, ROAD NO 5, HYDERABAD, 500033 Jubilee Hills",
    productInterest: "Aqua Peral Copper RO+CAA",
    followUpDate: "08/01/2026",
    status: "Follow-up",
    source: "Facebook",
  },
  {
    id: "L4",
    sl: "04",
    customerName: "Lakshmi Devi",
    phone: "9963321100",
    address: "D.NO 22-15, GANDHI STREET, WARANGAL, 506002 Gandhi Nagar",
    productInterest: "Aqua Bliss RO+UV",
    followUpDate: "10/01/2026",
    status: "Converted",
    source: "Website",
  },
  {
    id: "L5",
    sl: "05",
    customerName: "Ravi Teja",
    phone: "9885544332",
    address: "H.NO 5-6-77, SR NAGAR, KARIMNAGAR, 505001 SR Nagar",
    productInterest: "Aqua Peral Copper RO+CAA",
    followUpDate: "—",
    status: "Interested",
    source: "Instagram" as any,
  },
  {
    id: "L6",
    sl: "06",
    customerName: "Anitha Rao",
    phone: "9440011223",
    address: "FLAT 202, PRASHANTH RESIDENCY, NIZAMABAD, 503001 Khaleelwadi",
    productInterest: "Aqua Grand+ RO UV UF",
    followUpDate: "15/01/2026",
    status: "Lost",
    source: "Phone Inquiry",
  },
  {
    id: "L7",
    sl: "07",
    customerName: "Prakash M.",
    phone: "9391122334",
    address: "PLOT 45, INDUSTRIAL AREA, MEDAK, 502110 IDA Medak",
    productInterest: "Aqua Peral Copper RO+CAA",
    followUpDate: "18/01/2026",
    status: "New",
    source: "Referral",
  },
  {
    id: "L8",
    sl: "08",
    customerName: "Sridevi",
    phone: "9866778899",
    address: "H.NO 12-3-45, MAIN ROAD, ADILABAD, 504001 Main Road",
    productInterest: "Aqua Bliss RO+UV",
    followUpDate: "—",
    status: "Follow-up",
    source: "Referral",
  },
];

class LeadService {
  private repo = new StorageRepository<LeadItem>("leads", initialLeads);

  public getLeads(): LeadItem[] {
    return this.repo.getAll();
  }

  public getLeadById(id: string): LeadItem | undefined {
    return this.repo.getById(id);
  }

  public createLead(lead: Omit<LeadItem, "id"> & { id?: string }): LeadItem {
    const newId = lead.id || `L${Date.now()}`;
    const newLead: LeadItem = {
      ...lead,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    return this.repo.create(newLead);
  }

  public updateLead(id: string, updates: Partial<LeadItem>): LeadItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteLead(id: string): boolean {
    return this.repo.delete(id);
  }

  public updateLeadStatus(id: string, status: LeadStatus): LeadItem | undefined {
    return this.repo.update(id, { status });
  }

  public subscribe(callback: (leads: LeadItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const leadService = new LeadService();
