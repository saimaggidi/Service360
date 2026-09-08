import { StorageRepository } from "@/services/storage/repository.service";
import type { AmcContractItem } from "@/types/contract.types";

const initialContracts: AmcContractItem[] = [
  { id: "AMC-7001", contractNo: "AMC-7001", customerName: "Acme Manufacturing", customerPhone: "+91 98450 12345", planName: "Comprehensive AMC Gold", startDate: "2025-08-15", endDate: "2026-08-15", amount: 14500, status: "Active", visitsTotal: 4, visitsDone: 3 },
  { id: "AMC-7002", contractNo: "AMC-7002", customerName: "Green Valley Apartments", customerPhone: "+91 98765 43210", planName: "Standard AMC Silver", startDate: "2025-09-01", endDate: "2026-09-01", amount: 8500, status: "Expiring Soon", visitsTotal: 3, visitsDone: 2 },
  { id: "AMC-7003", contractNo: "AMC-7003", customerName: "Sunrise Hospital", customerPhone: "+91 99887 65432", planName: "Medical Equipment SLA", startDate: "2025-01-10", endDate: "2026-01-10", amount: 48000, status: "Expired", visitsTotal: 6, visitsDone: 6 },
];

class ContractService {
  private repo = new StorageRepository<AmcContractItem>("amc_contracts", initialContracts);

  public getContracts(): AmcContractItem[] {
    return this.repo.getAll();
  }

  public getContractById(id: string): AmcContractItem | undefined {
    return this.repo.getById(id);
  }

  public createContract(item: Omit<AmcContractItem, "id"> & { id?: string }): AmcContractItem {
    const id = item.id || `AMC-${Math.floor(7000 + Math.random() * 900)}`;
    return this.repo.create({ ...item, id, contractNo: id });
  }

  public updateContract(id: string, updates: Partial<AmcContractItem>): AmcContractItem | undefined {
    return this.repo.update(id, updates);
  }

  public deleteContract(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (items: AmcContractItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const contractService = new ContractService();
