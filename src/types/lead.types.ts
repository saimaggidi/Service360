export interface LeadSourceObj {
  id: string;
  name: string;
  code?: string;
  color?: string;
}

export interface LeadStatusObj {
  id: string;
  name: string;
  code?: string;
  color?: string;
}

export interface LeadProductInput {
  productId: string;
  quantity: number;
}

export interface CreateLeadInput {
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  sourceType?: "lead_source" | "referral";
  leadSourceId?: string | null;
  referralId?: string | null;
  referrerName?: string;
  referrerPhone?: string;
  leadStatusId?: string;
  products?: LeadProductInput[];
  estimatedValue?: number;
  nextFollowUpAt?: number; // timestamp in milliseconds
  initialNote?: string;
  assignedTo?: string;
}

export interface LeadApiItem {
  id: string;
  code?: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  sourceType?: "lead_source" | "referral";
  source?: LeadSourceObj | null;
  referral?: { id: string; code: string; name: string } | null;
  productsSummary?: string;
  estimatedValue?: number;
  catalogMrp?: number;
  nextFollowUpAt?: number;
  status?: LeadStatusObj;
  createdAt?: number;
  updatedAt?: number;
  referrerName?: string;
  referrerPhone?: string;
  initialNote?: string;
  assignedTo?: string;
  leadStatusId?: string;
  leadSourceId?: string;
  products?: Array<{
    productId: string;
    productName?: string;
    quantity: number;
    unitPrice?: number;
  }>;
}

export interface LeadListApiResponse {
  totalPages: number;
  totalElements: number;
  total?: number;
  page?: number;
  limit?: number;
  pageOffset?: number;
  pageSize?: number;
  data: LeadApiItem[];
  items?: LeadApiItem[];
  rows?: LeadApiItem[];
  leads?: LeadApiItem[];
}

export interface LeadStatusCount {
  id: string;
  name: string;
  count: number;
}

export interface LeadStatsApiResponse {
  total: number;
  byStatus: LeadStatusCount[];
  missedFollowUps: number;
}

export interface LeadProductDetail {
  id?: string;
  productId: string;
  productName?: string;
  productCode?: string;
  quantity: number;
  unitMrp?: number;
  lineMrp?: number;
}

export interface AddLeadProductInput {
  productId: string;
  quantity: number;
}

export interface UpdateLeadProductInput {
  quantity: number;
}

export interface LeadFollowUpItem {
  id: string;
  followUpTypeId?: string;
  followUpTypeName?: string;
  scheduledAt: number;
  status?: string;
  callHappened?: boolean;
  followUpResultId?: string;
  followUpResultName?: string;
  outcomeNotes?: string;
  completedAt?: number;
  createdAt?: number;
}

export interface ScheduleFollowUpInput {
  scheduledAt: number; // Unix seconds
  followUpTypeId?: string;
}

export interface RescheduleFollowUpInput {
  scheduledAt: number; // Unix seconds
}

export interface FollowUpOutcomeInput {
  callHappened?: boolean;
  followUpResultId?: string;
  outcomeNotes?: string;
  newStatusId?: string;
  lostReasonId?: string;
}

export interface AddLeadNoteInput {
  note: string;
}

export type LeadLogType =
  | "system"
  | "note"
  | "call"
  | "status_change"
  | "product_change"
  | "deal_value_change"
  | "quotation"
  | "follow_up"
  | "conversion";

export interface LeadLogsQueryParams {
  page?: number;
  limit?: number;
  logType?: LeadLogType | string;
}

export interface LeadLogsApiResponse {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: LeadLogItem[];
}

export interface LeadLogItem {
  id: string;
  logType?: string;
  message: string;
  metadata?: Record<string, unknown>;
  performedBy?: string;
  performedByName?: string | null;
  createdAt?: number;
}

export interface LeadQuotationItem {
  id?: string;
  quotationNumber?: string;
  amount?: number;
  totalAmount?: number;
  date?: string;
  quoteDate?: number;
  createdAt?: number | string;
  status?: string;
  [key: string]: unknown;
}

export interface LeadValueAdjustment {
  id: string;
  catalogMrp?: number;
  previousValue?: number;
  newValue?: number;
  discountPercent?: number;
  reason?: string;
  note?: string;
  createdBy?: string;
  createdAt?: number;
}

export interface CreateValueAdjustmentInput {
  newValue: number;
  reason?: string;
  note?: string;
}

export interface LeadDetailApiResponse {
  id: string;
  _id?: string;
  leadId?: string;
  code?: string;
  customerName: string;
  name?: string;
  phone: string;
  contactPhone?: string;
  email?: string;
  address: string;
  location?: string;
  sourceType?: "lead_source" | "referral";
  source?: LeadSourceObj | null;
  referral?: { id: string; code: string; name: string } | null;
  leadSourceId?: string | null;
  referralId?: string | null;
  sourceName?: string;
  referrerName?: string;
  referrerPhone?: string;
  status?: LeadStatusObj;
  leadStatusId?: string;
  statusName?: string;
  statusColor?: string;
  lostReasonId?: string;
  assignedTo?: string;
  priorityId?: string;
  catalogMrp?: number;
  estimatedValue?: number;
  initialNote?: string;
  nextFollowUpAt?: number;
  convertedCustomerId?: string;
  convertedAt?: number;
  origin?: string;
  products?: LeadProductDetail[];
  productIds?: string[];
  openFollowUp?: LeadFollowUpItem;
  followUps?: LeadFollowUpItem[];
  logs?: LeadLogItem[];
  quotations?: Array<LeadQuotationItem | string>;
  valueAdjustments?: LeadValueAdjustment[];
  createdAt?: number;
  updatedAt?: number;
}

export interface LeadQueryParams {
  page?: number;
  limit?: number;
  pageOffset?: number;
  pageSize?: number;
  search?: string;
  statusId?: string;
  sourceId?: string;
  productId?: string;
  followUpFrom?: number;
  followUpTo?: number;
  followUpPreset?: "today" | "yesterday" | "last_7" | "missed";
  assignedTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// Backward compatibility types
export type LeadStatus =
  | "New"
  | "Follow-up"
  | "Interested"
  | "Quotation Shared"
  | "Converted"
  | "Not Interested"
  | "Lost";

export type LeadSource =
  | "WhatsApp"
  | "Walk-in"
  | "Facebook"
  | "Google"
  | "Referral"
  | "Phone Inquiry"
  | "Website"
  | "Other";

export type LeadItem = LeadApiItem;
