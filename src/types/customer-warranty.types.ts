/**
 * Customer Warranty & Warranty Service Schedules Types
 * Pure TypeScript API contracts - Zero 'any' and zero 'unknown'
 */

export type WarrantyServiceStatus =
  | 'Upcoming'
  | 'Unassigned'
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type ProductWarrantyStatus = 'Active' | 'Expired' | 'No Warranty' | 'Expiring Soon';

export interface CustomerWarrantyService {
  customerWarrantyServiceId: string;
  organizationId: string;
  customerId: string;
  customerProductId: string;
  serviceNumber: string; // e.g. 'WS-001'
  sequenceNumber: number;
  serviceType: string; // e.g. 'General Service'
  coverage: string; // e.g. 'Under Warranty'
  scheduledDate: string; // 'YYYY-MM-DD'
  technicianId: string | null;
  technicianName: string | null;
  status: WarrantyServiceStatus;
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

export interface ProductWarranty {
  customerProductId: string;
  customerId: string;
  productName: string;
  productCategoryName?: string | null;
  sku: string | null;
  serialNumber: string | null;
  warrantyPeriod: string; // e.g. '1 Year' or '2 Years'
  startDate: string; // 'YYYY-MM-DD'
  endDate: string; // 'YYYY-MM-DD'
  totalServices: number; // e.g. 4
  completedServices: number; // dynamically computed COUNT(status = 'Completed')
  servicesRatio: string; // e.g. '1/4' or '2/6'
  status: ProductWarrantyStatus;
  services: CustomerWarrantyService[];
}

export interface WarrantyHistoryItem {
  customerWarrantyServiceId: string;
  serviceNumber: string;
  sequenceNumber?: number;
  customerProductId: string;
  productName: string;
  serialNumber?: string | null;
  serviceType: string;
  coverage?: string;
  scheduledDate: string;
  serviceDate: string; // completedDate || scheduledDate
  technicianId?: string | null;
  technicianName?: string | null;
  technician?: string; // fallback alias
  status: WarrantyServiceStatus;
  completedDate?: string | null;
  completedBy?: string | null;
  completionNotes: string | null;
}

export interface WarrantyHistoryResult {
  items: WarrantyHistoryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AssignWarrantyTechnicianInput {
  technicianId: string;
  technicianName: string;
}

export interface RescheduleWarrantyServiceInput {
  scheduledDate: string; // 'YYYY-MM-DD'
}

export interface StartWarrantyServiceInput {
  startedDate?: string;
}

export interface CompleteWarrantyServiceInput {
  completedDate?: string;
  completedBy?: string;
  completionNotes?: string;
}

export interface CancelWarrantyServiceInput {
  reason: string;
}

export interface OrganizationWarrantyItem {
  customerProductId: string;
  warrantyReference: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  productId: string;
  productName: string;
  brand: string | null;
  modelName: string | null;
  sku: string | null;
  serialNumber: string | null;
  invoiceNumber: string | null;
  purchaseDate: string;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  status: 'Active' | 'Expiring' | 'Expired';
  warrantyPeriod: string;
  totalServices: number;
  completedServices: number;
  servicesRatio: string;
}

export interface OrganizationWarrantiesSummary {
  activeCount: number;
  expiringCount: number;
  expiredCount: number;
  totalRegisteredProducts: number;
  allCount: number;
}

export interface OrganizationWarrantiesResponse {
  items: OrganizationWarrantyItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: OrganizationWarrantiesSummary;
}

export interface ListOrganizationWarrantiesParams {
  status?: string;
  period?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}


