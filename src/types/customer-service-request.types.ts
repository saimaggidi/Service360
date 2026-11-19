/**
 * Customer Service Requests Types & API Contracts
 * Pure TypeScript API contracts - Zero 'any' and zero 'unknown'
 */

export type ServiceRequestStatus =
  | 'Scheduled'
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type ServiceRequestType = 'Warranty' | 'Out-of-Warranty' | 'AMC' | 'Paid Service';

export type ServiceRequestPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface CustomerServiceRequest {
  serviceRequestId: string;
  organizationId: string;
  requestNumber: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string | null;
  customerProductId: string;
  productName?: string;
  brand?: string | null;
  modelName?: string | null;
  serialNumber?: string | null;
  serviceCategory: string;
  serviceType: ServiceRequestType;
  serviceLocation: string;
  scheduledDate: string;
  timeSlot: string;
  priority: ServiceRequestPriority;
  technicianId?: string | null;
  technicianName?: string | null;
  status: ServiceRequestStatus;
  complaintRemarks?: string | null;
  internalNotes?: string | null;
  startedDate?: string | null;
  completedDate?: string | null;
  completedBy?: string | null;
  completionNotes?: string | null;
  cancellationReason?: string | null;
  createdDate: number;
  updatedDate: number;
}

export interface ListCustomerServiceRequestsResponse {
  items: CustomerServiceRequest[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface CreateCustomerServiceRequestPayload {
  customerId: string;
  customerProductId: string;
  serviceCategory: string;
  serviceType: ServiceRequestType;
  serviceLocation: string;
  scheduledDate: string;
  timeSlot: string;
  priority?: ServiceRequestPriority;
  technicianId?: string | null;
  technicianName?: string | null;
  complaintRemarks?: string | null;
  internalNotes?: string | null;
}

export interface UpdateCustomerServiceRequestPayload {
  serviceCategory?: string;
  serviceType?: ServiceRequestType;
  serviceLocation?: string;
  scheduledDate?: string;
  timeSlot?: string;
  priority?: ServiceRequestPriority;
  technicianId?: string | null;
  technicianName?: string | null;
  complaintRemarks?: string | null;
  internalNotes?: string | null;
}

export interface AssignServiceRequestTechnicianPayload {
  technicianId: string;
  technicianName?: string;
}

export interface UpdateServiceRequestStatusPayload {
  status: ServiceRequestStatus;
  startedDate?: string;
  completedDate?: string;
  completedBy?: string;
  completionNotes?: string;
  cancellationReason?: string;
}
