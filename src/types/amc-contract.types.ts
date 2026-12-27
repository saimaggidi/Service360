export type AmcContractStatus =
  | 'Active'
  | 'Scheduled'
  | 'Expiring'
  | 'Expired'
  | 'Cancelled';

export type AmcVisitStatus =
  | 'Upcoming'
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface AmcServiceVisit {
  amcServiceVisitId: string;
  organizationId: string;
  amcContractId: string;
  customerId: string;
  customerProductId: string;
  visitNumber: string;
  sequenceNumber: number;
  serviceType: string;
  coverage: string;
  scheduledDate: string;
  technicianId: string | null;
  technicianName: string | null;
  status: AmcVisitStatus;
  startedDate: string | null;
  completedDate: string | null;
  completedBy: string | null;
  completionNotes: string | null;
  cancellationReason: string | null;
  serviceRequestId?: string | null;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  createdDate: number;
  updatedDate: number;
}

export interface CustomerAmcContractItem {
  amcContractId: string;
  organizationId: string;
  contractNumber: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string | null;
  customerAddress?: string | null;
  customerProductId: string;
  productName?: string;
  productCategoryName?: string | null;
  serialNumber?: string | null;
  amcPlanId: string;
  planName?: string;
  planCoverage?: string | null;
  validityMonths?: number;
  invoiceId: string | null;
  invoiceNumber?: string | null;
  startDate: string;
  endDate: string;
  basePrice: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  totalVisits: number;
  completedVisits: number;
  visitsRatio: string;
  daysRemaining: number;
  status: AmcContractStatus;
  paymentMethod: string | null;
  dueDate: string | null;
  nextServiceDate?: string | null;
  notes: string | null;
  visits?: AmcServiceVisit[];
  createdDate: number;
  updatedDate: number;
}

export interface ListAmcContractsSummary {
  totalActive: number;
  totalExpiring: number;
  totalExpired: number;
  totalContracts: number;
}

export interface ListAmcContractsResponse {
  items: CustomerAmcContractItem[];
  summary: ListAmcContractsSummary;
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface CreateAmcContractPayload {
  customerId: string;
  customerProductId: string;
  amcPlanId: string;
  contractNumber?: string;
  startDate: string;
  endDate: string;
  basePrice: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod?: string | null;
  payments?: Array<{ paymentMode: string; amount: number }>;
  dueDate?: string | null;
  dueNote?: string | null;
  nextServiceDate: string;
  invoiceCategory?: string;
  notes?: string | null;
  generateInvoice?: boolean;
}

export interface AssignAmcVisitPayload {
  technicianId: string;
  technicianName?: string;
}

export interface CompleteAmcVisitPayload {
  completedDate?: string;
  completedBy?: string;
  completionNotes?: string;
}
