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

export type LeadActivity = {
  id: string;
  timestamp: string;
  type: "Status Change" | "Note" | "Call" | "Quotation" | "Follow-up";
  description: string;
  performedBy: string;
};

export type LeadFollowUpItem = {
  id: string;
  date: string;
  time?: string;
  notes: string;
  status: "Scheduled" | "Completed" | "Missed";
  assignedTo?: string;
};

export type LeadItem = {
  id: string;
  sl?: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  productInterest: string;
  assignedStaff?: string;
  followUpDate: string;
  status: LeadStatus;
  source: LeadSource;
  notes?: string;
  estimatedValue?: number;
  createdAt?: string;
  updatedAt?: string;
  activities?: LeadActivity[];
  followUps?: LeadFollowUpItem[];
};
