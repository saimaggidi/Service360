export type FollowUpContactSource = "lead" | "customer" | "manual";
export type FollowUpChannel = "Call" | "WhatsApp" | "Email" | "In-person";
export type FollowUpStatus =
  "Scheduled" | "Missed" | "Completed" | "Pending" | "Cancelled";
export type FollowUpOutcomeType =
  "Completed" | "Missed" | "Pending" | "Rescheduled" | "Cancelled";

export interface FollowUpRecord {
  id: string;
  code: string;
  sourceType: FollowUpContactSource;
  leadId: string | null;
  leadFollowupId: string | null;
  customerId: string | null;
  convertedLeadId: string | null;
  customerName: string;
  phone: string;
  productInterest: string;
  address?: string | null;
  type: string;
  scheduledAt: number;
  dateTime: string;
  status: FollowUpStatus;
  notes?: string | null;
  outcome?: string | null;
  completedAt?: number | null;
}

export interface FollowUpApiDto {
  id: string;
  code: string;
  sourceType: FollowUpContactSource;
  leadId: string | null;
  leadFollowupId: string | null;
  customerId: string | null;
  convertedLeadId: string | null;
  contactName: string;
  phone: string;
  productInterest: string;
  address: string | null;
  channel: string;
  scheduledAt: number;
  status: string;
  notes: string | null;
  outcome: string | null;
  completedAt: number | null;
  createdDate: number;
  updatedDate: number;
}

export interface FollowUpStats {
  total: number;
  scheduled: number;
  missed: number;
  completed: number;
  pending: number;
}

export interface CreateFollowUpPayload {
  sourceType: FollowUpContactSource;
  sourceId?: string | null;
  contactName: string;
  phone: string;
  productInterest?: string | null;
  address?: string | null;
  channel: FollowUpChannel;
  scheduledAt: number;
  status?: "Scheduled" | "Completed" | "Missed" | "Pending";
  outcome?: string | null;
  notes?: string | null;
}

export interface LogFollowUpOutcomePayload {
  outcomeType: FollowUpOutcomeType;
  outcomeRemarks: string;
  rescheduledAt?: number | null;
}

export interface ConvertFollowUpToLeadResponse {
  followUp: FollowUpApiDto;
  leadId: string;
  leadCode: string;
}
