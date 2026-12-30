export type WorkStatus =
  | "unassigned"
  | "assigned"
  | "in_progress"
  | "work_completed"
  | "cancelled";

export type PaymentStatus =
  | "not_applicable"
  | "awaiting_approval"
  | "customer_unpaid"
  | "with_technician"
  | "direct_office"
  | "settled";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type WorkQueueTab =
  | "all"
  | "assigned"
  | "pending_list"
  | "pending_payment"
  | "work_complete"
  | "cancelled";

export type WorkQueueViewMode = "list" | "cards" | "tech";

export type WorkQueueDatePreset =
  | "all"
  | "today"
  | "tomorrow"
  | "this_week"
  | "last_7_days"
  | "last_30_days"
  | "custom";

export type WorkQueueSortBy =
  | "default"
  | "scheduledDate"
  | "priority"
  | "srNumber"
  | "overdue"
  | "settlementDelay"
  | "amountDue";

export interface WorkQueueItemDto {
  id: string;
  srNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  isGuest?: boolean;
  complaintId?: string | null;
  complaintNumber?: string | null;
  serviceCategory: string;
  warrantyType: string;
  equipment: string | null;
  productCategoryId?: string | null;
  productCategoryName?: string | null;
  priority: string;
  scheduledDate: string;
  scheduledSlot: string;
  technicianId: string | null;
  technicianName: string | null;
  status: string;
  workStatus: WorkStatus;
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  city: string | null;
  pin: string | null;
  serviceLocation: string;
  totalCharges: number;
  amountDue: number;
  amountCollected: number;
  directOfficeAmount: number;
  cashHandedOver: number;
  officeVerifiedCash: number;
  cashShortfall: number;
  shortfallReason?: string | null;
  shortfallSettlementNotes?: string | null;
  paymentMode: string | null;
  collectedAt: number | null;
  settledAt: number | null;
  receivedBy: string | null;
  approvedAt: number | null;
  approvedBy: string | null;
  completedDate: string | null;
  closureTimestamp?: number | null;
  completionNotes: string | null;
  cancellationReason: string | null;
  cancelledBy: string | null;
  overdue: boolean;
  overdueHours: number;
  overdueLabel: string | null;
  dueToday: boolean;
  upcoming: boolean;
  settlementDelayDays: number;
  isSettlementDelayed: boolean;
  createdDate: number;
}

export interface WorkQueueSummaryDto {
  cards: {
    active: number;
    pending: number;
    overdue: number;
    moneyWithTechnicians: number;
  };
  tabs: {
    all: number;
    assigned: number;
    pendingList: number;
    pendingPayment: number;
    workComplete: number;
    cancelled: number;
  };
}

export interface WorkQueueListResponseDto {
  items: WorkQueueItemDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface WorkQueueFilters {
  search: string;
  priority: string[];
  technicianId: string[];
  serviceType: string[];
  productCategoryId: string[];
  warrantyType: string[];
  customerKind: "all" | "existing" | "guest";
  datePreset: WorkQueueDatePreset;
  fromDate: string;
  toDate: string;
  area: string;
  dueWindow: "all" | "due_today" | "upcoming" | "overdue";
  overdueAgeBucket: "all" | "1_2_days" | "3_7_days" | "7_plus_days";
  paymentSubStatus:
    | "all"
    | "awaiting_approval"
    | "customer_unpaid"
    | "with_technician"
    | "direct_office";
  paymentMode: string;
  settlementDelayOverLimit: boolean;
  settledFrom: string;
  settledTo: string;
  receivedBy: string;
  cancelReason: string;
  cancelledBy: string;
}

export type ApprovalCollectionChannel =
  | "amc_warranty_zero"
  | "tech_handover"
  | "direct_office"
  | "mixed";

export interface ApproveAndSettlePayload {
  serviceRequestId: string;
  collectionChannel: ApprovalCollectionChannel;
  officeVerifiedCash?: number;
  directOfficeAmount?: number;
  directOfficeMode?: string;
  directOfficeRef?: string;
  directOfficeReceived?: boolean;
  customerDueCollected?: number;
  shortfallReason?: string;
  notes?: string;
  saveInstalledImage?: boolean;
  selectedInstalledImageMediaId?: string | null;
  overrideInstalledImageUrl?: string | null;
  nextServiceDate: string;
}

export interface RejectApprovalPayload {
  serviceRequestId: string;
  reason: string;
}

export interface ServiceAuditLogDto {
  auditLogId: string;
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  notes: string | null;
  actorName: string | null;
  createdDate: number;
}
