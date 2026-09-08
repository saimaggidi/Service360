export type ContractStatus = "Active" | "Expiring Soon" | "Expired" | "Cancelled";

export interface AmcContractItem {
  id: string;
  contractNo: string;
  customerName: string;
  customerPhone?: string;
  planName: string;
  startDate: string;
  endDate: string;
  amount: number;
  status: ContractStatus;
  visitsTotal: number;
  visitsDone: number;
}
