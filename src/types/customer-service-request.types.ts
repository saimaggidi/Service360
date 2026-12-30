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

export interface AdditionalChargeItem {
  label: string;
  amount: number;
}

export interface CustomerServiceRequest {
  serviceRequestId: string;
  organizationId: string;
  requestNumber: string;
  customerType?: 'Existing' | 'Guest';
  isGuest?: boolean;
  complaintId?: string | null;
  complaintNumber?: string | null;
  customerId: string;
  customerName?: string;
  customerPhone?: string | null;
  customerProductId?: string | null;
  productCategoryId?: string | null;
  productName?: string;
  productCategoryName?: string | null;
  brand?: string | null;
  modelName?: string | null;
  serialNumber?: string | null;
  serviceCategory: string;
  additionalCharges?: AdditionalChargeItem[];
  labourFee?: number | null;
  discountAmount?: number | null;
  taxAmount?: number | null;
  taxMode?: 'included' | 'excluded' | string | null;
  isFullCoverage?: boolean;
  coverageWaiverAmount?: number | null;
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
  invoiceId?: string | null;
  manualBillNumber?: string | null;
  billDate?: string | null;
  billScanUrl?: string | null;
  totalCharges?: number | null;
  customerPaidAmount?: number | null;
  customerBalanceDue?: number | null;
  paymentMode?: string | null;
  paymentReference?: string | null;
  cashHandedOver?: number | null;
  handoverCashAmount?: number | null;
  handoverUpiAmount?: number | null;
  officeVerifiedCash?: number | null;
  cashShortfall?: number | null;
  shortfallReason?: string | null;
  shortfallSettlementNotes?: string | null;
  verificationNotes?: string | null;
  closedBy?: string | null;
  closureTimestamp?: number | null;
  approvalStatus?: 'pending' | 'approved' | 'rejected' | null;
  nextServiceDate?: string | null;
  paymentStatus?: string | null;
  directOfficeAmount?: number | null;
  agentFeedbackType?: 'reschedule_request' | 'cancel_request' | null;
  agentFeedbackNote?: string | null;
  agentRequestedDate?: string | null;
  agentFeedbackAt?: number | null;
  productVerified?: boolean;
  barcodeVerified?: boolean;
  barcodeVerificationMethod?: 'barcode_scan' | 'manual_entry' | null;
  verifiedSerialCode?: string | null;
  barcodeVerifiedAt?: number | null;
  startImages?: Array<{ mediaId: string; url: string; originalName?: string | null }>;
  completeImages?: Array<{ mediaId: string; url: string; originalName?: string | null }>;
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

export interface CustomerServiceRequestStats {
  total: number;
  scheduled: number;
  assigned: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  unassigned: number;
  byType: {
    warranty: number;
    outOfWarranty: number;
    amc: number;
    paidService: number;
  };
  todayCount: number;
  tomorrowCount: number;
  nextWeekCount: number;
  overdueCount: number;
  nextDayCancelledCount: number;
}

export type SchedulePeriodFilter = 'all' | 'today' | 'tomorrow' | 'this_week' | 'next_week' | 'overdue';

export interface CreateCustomerServiceRequestPayload {
  customerId?: string | null;
  customerType?: 'Existing' | 'Guest';
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  customerProductId?: string | null;
  productCategoryId?: string | null;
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

export interface CompleteAndCloseUsedPartPayload {
  sparePartId: string;
  name?: string | null;
  sku?: string | null;
  source: 'trunk' | 'store';
  quantity: number;
  unitPrice: number;
  isCovered?: boolean;
}

export interface CompleteAndCloseServiceRequestPayload {
  workVerified?: boolean;
  verificationRemarks?: string | null;
  customerProductId?: string | null;
  guestEquipmentName?: string | null;
  serviceCategory?: string | null;
  additionalCharges?: AdditionalChargeItem[];
  usedParts?: CompleteAndCloseUsedPartPayload[];
  labourFee?: number;
  diagnosticFee?: number;
  conveyanceFee?: number;
  discountAmount?: number;
  isFullCoverage?: boolean;
  taxMode?: 'none' | 'included' | 'excluded';
  gstRate?: number | null;
  coverageWaiverAmount?: number;
  billType?: 'manual' | 'system';
  manualBillNumber?: string | null;
  billDate?: string | null;
  billScanUrl?: string | null;
  customerPaidAmount?: number;
  customerPaymentMode?: 'Cash' | 'Direct Company UPI / QR' | 'Card / POS' | 'Bank Transfer';
  paymentTransactionRef?: string | null;
  expectedClearanceDate?: string | null;
  customerDueNotes?: string | null;
  cashHandedOver?: number | null;
  handoverCashAmount?: number | null;
  handoverUpiAmount?: number | null;
  officeVerifiedCash?: number | null;
  shortfallReason?: string | null;
  settlementRemarks?: string | null;
  verifiedBy: string;
  officeNotes?: string | null;
}
