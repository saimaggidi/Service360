export type ComplaintCustomerType = "Existing" | "Guest";

export type ComplaintPriority = "Low" | "Medium" | "High" | "Critical";

export type ComplaintStatus =
  | "Open"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Cancelled";

export interface ComplaintHistoryLog {
  status: ComplaintStatus;
  note: string;
  date: string;
}

export interface ComplaintDto {
  complaintId: string;
  organizationId: string;
  complaintNumber: string;
  customerType: ComplaintCustomerType;
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  subject: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assignedAgentId?: string | null;
  assignedAgentName?: string | null;
  scheduledDate?: string | null;
  timeSlot?: string | null;
  remarks: string;
  serviceRequestId?: string | null;
  serviceRequestNumber?: string | null;
  productCategoryName?: string | null;
  history: ComplaintHistoryLog[];
  createdDate: number;
  updatedDate: number;
}

export interface ComplaintItem {
  id: string;
  complaintId?: string;
  complaintNumber?: string;
  serviceRequestId?: string;
  serviceRequestNumber?: string | null;
  productCategoryName?: string | null;
  customerType?: ComplaintCustomerType;
  customer: string;
  customerPhone?: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  customerId?: string | null;
  assigneeId?: string | null;
  subject: string;
  priority: ComplaintPriority;
  category?: string;
  description?: string;
  assignee: string;
  status: ComplaintStatus;
  raised?: string;
  createdDate?: string;
  createdAt?: number;
  scheduledDate?: string;
  timeSlot?: string;
  sla?: string;
  remarks?: string;
  history?: ComplaintHistoryLog[];
}

export interface ListComplaintsPagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

export interface ListComplaintsResponse {
  items: ComplaintDto[];
  pagination: ListComplaintsPagination;
}

export interface CreateComplaintPayload {
  customerType?: ComplaintCustomerType;
  customerId?: string | null;
  customerProductId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  subject: string;
  priority?: ComplaintPriority;
  assignedAgentId?: string | null;
  assignedAgentName?: string | null;
  scheduledDate?: string | null;
  timeSlot?: string | null;
  remarks: string;
}

export interface UpdateComplaintPayload {
  customerName?: string;
  subject?: string;
  priority?: ComplaintPriority;
  status?: ComplaintStatus;
  assignedAgentId?: string | null;
  assignedAgentName?: string | null;
  scheduledDate?: string | null;
  timeSlot?: string | null;
  remarks?: string;
  logNote?: string;
}

export interface ListComplaintsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  customerType?: string;
  customerId?: string;
  sortBy?: "createdDate" | "complaintNumber" | "priority" | "status";
  sortOrder?: "ASC" | "DESC";
}
