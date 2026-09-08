export type ServiceStatus = "Scheduled" | "In Progress" | "Completed" | "Cancelled" | "Pending Parts";

export type ServiceType = "Routine AMC" | "Breakdown Repair" | "Installation" | "Filter Replacement" | "Inspection";

export interface ServiceCallItem {
  id: string;
  callNo: string;
  customerName: string;
  customerPhone: string;
  address: string;
  serviceType: ServiceType;
  productName: string;
  technician: string;
  scheduledDate: string;
  status: ServiceStatus;
  notes?: string;
  cost?: number;
}
