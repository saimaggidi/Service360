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
  leadSourceId?: string;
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
  source?: LeadSourceObj;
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
  pageOffset: number;
  pageSize: number;
  data: LeadApiItem[];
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

export interface LeadQueryParams {
  pageOffset?: number;
  pageSize?: number;
  search?: string;
  statusId?: string;
  sourceId?: string;
  productId?: string;
  fromFollowUpDate?: number;
  toFollowUpDate?: number;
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
