import type { LeadStatus, LeadSource } from "@/types/lead.types";
import type { StatusTone } from "@/components/data-primitives";

export const LEAD_STATUSES: LeadStatus[] = [
  "New",
  "Follow-up",
  "Interested",
  "Quotation Shared",
  "Converted",
  "Not Interested",
  "Lost",
];

export const LEAD_SOURCES: LeadSource[] = [
  "WhatsApp",
  "Walk-in",
  "Facebook",
  "Google",
  "Referral",
  "Phone Inquiry",
  "Website",
  "Other",
];

export const LEAD_STATUS_TONES: Record<LeadStatus, StatusTone> = {
  New: "info",
  "Follow-up": "warning",
  Interested: "primary",
  "Quotation Shared": "primary",
  Converted: "success",
  "Not Interested": "muted",
  Lost: "destructive",
};
