import { StorageRepository } from "@/services/storage/repository.service";
import type { ServiceCallItem } from "@/types/service.types";

const initialCalls: ServiceCallItem[] = [
  {
    id: "SRV-5001",
    callNo: "CALL-5001",
    customerName: "Acme Manufacturing",
    customerPhone: "+91 98450 12345",
    address: "Bengaluru, Main Plant",
    serviceType: "Routine AMC",
    productName: "CoolBreeze 2 Ton Split AC",
    technician: "Vikram Malhotra",
    scheduledDate: "2026-08-10",
    status: "Completed",
    cost: 1500,
  },
  {
    id: "SRV-5002",
    callNo: "CALL-5002",
    customerName: "Green Valley Apartments",
    customerPhone: "+91 98765 43210",
    address: "Hyderabad",
    serviceType: "Breakdown Repair",
    productName: "AquaPure RO Purifier X7",
    technician: "Amit Sharma",
    scheduledDate: "2026-08-12",
    status: "In Progress",
    cost: 850,
  },
  {
    id: "SRV-5003",
    callNo: "CALL-5003",
    customerName: "Sunrise Hospital",
    customerPhone: "+91 99887 65432",
    address: "Chennai",
    serviceType: "Filter Replacement",
    productName: "Aqua Grand+ RO UV UF",
    technician: "Rahul Dev",
    scheduledDate: "2026-08-15",
    status: "Scheduled",
    cost: 1200,
  },
];

class ServiceCallService {
  private repo = new StorageRepository<ServiceCallItem>("service_calls", initialCalls);

  public getCalls(): ServiceCallItem[] {
    return this.repo.getAll();
  }

  public getCallById(id: string): ServiceCallItem | undefined {
    return this.repo.getById(id);
  }

  public createCall(item: Omit<ServiceCallItem, "id"> & { id?: string }): ServiceCallItem {
    const id = item.id || `SRV-${Math.floor(5000 + Math.random() * 900)}`;
    return this.repo.create({ ...item, id, callNo: `CALL-${id.substring(4)}` });
  }

  public updateCall(id: string, updates: Partial<ServiceCallItem>): ServiceCallItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteCall(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: ServiceCallItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const serviceCallService = new ServiceCallService();
