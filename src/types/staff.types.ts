export type UploadedDoc = {
  type: string;
  name: string;
  size: string;
};

// Cash collection payment details for Field Agents
export type CashCollection = {
  id: string;
  customer: string;
  purpose: string;
  amount: number;
  status: "Submitted" | "Pending";
  date: string;
};

// Admin Tasks for Office/Support Staff
export type AdminTask = {
  id: string;
  title: string;
  status: "Completed" | "In Progress" | "Pending";
};

// Sales Deals for Sales Manager
export type SalesDeal = {
  id: string;
  client: string;
  value: number;
  date: string;
};

// Complete Service Jobs assigned/completed/cancelled by Field Agent
export type FieldService = {
  id: string;
  customerName: string;
  phone: string;
  serviceType: string;
  status: "Completed" | "Assigned" | "Cancelled";
  date: string;
  location: string;
  billingAmount: number;
  
  // Detailing timeline parameters
  assignedAt?: string;
  startedAt?: string;
  reachedAt?: string;
  completedAt?: string;
  uploadedImageUrl?: string;
  sparesInstalled?: { part: string; cost: number }[];
  cashCollected?: number;
  submissionDate?: string;
};

export type StaffRow = {
  id: string;
  name: string;
  designation: string;
  staffType?: "Field Agent" | "Office Staff";
  phone: string;
  email: string;
  skills: string[];
  status: "Available" | "Working" | "On Duty" | "Break" | "On Leave";
  rating: number;
  sla: number;
  jobs: number;
  zone: string;
  joinDate: string;
  experience?: number | string;
  documents: UploadedDoc[];
  emergencyPhone?: string;
  address?: string;
  notes?: string;
  
  // Custom designation specific states
  baseSalary: number;
  taRate?: number;
  daRate?: number;
  cashCollections?: CashCollection[];
  adminTasks?: AdminTask[];
  salesDeals?: SalesDeal[];
  fieldServices?: FieldService[];

  // Shift timings & working hours
  shiftStart?: string;
  shiftEnd?: string;
  workingHours?: number;
  weekOffs?: number;

  // Performance targets (Interactive input states)
  installationTarget?: number;
  amcTarget?: number;
  newLeadsTarget?: number;
  salesTarget?: number;

  // Custom leaves & payments ledger lists
  leaves?: { date: string; type: string; reason: string; status: string }[];
  payments?: { id: string; date: string; type: string; amount: number; mode: string; notes?: string }[];
};

export const DEFAULT_DESIGNATIONS = [
  "Field Service Agent",
  "Senior Field Engineer",
  "HVAC Specialist",
  "RO Technician",
  "Sales Manager",
  "Sales Executive",
  "Office Staff",
  "Office Boy",
  "Support Specialist",
  "Operations Coordinator",
  "Accountant",
] as const;

export const DEFAULT_ZONES = [
  "Bengaluru South",
  "Bengaluru North",
  "Bengaluru East",
  "Bengaluru West",
  "Bengaluru Central",
  "Hyderabad",
  "Chennai",
  "Kochi",
  "Pune",
  "Mumbai",
] as const;

export const PRESET_SKILLS = [
  "RO Systems",
  "HVAC L2",
  "Water Purifier",
  "CCTV Systems",
  "Solar Installation",
  "Electrical Maintenance",
  "Sales Closing",
  "Field Diagnostics",
  "AMC Maintenance",
  "Customer Support",
  "Lead Generation",
  "Billing & Invoicing",
] as const;

export const DOC_TYPES = [
  "Aadhaar Card",
  "PAN Card",
  "Driving License",
  "Corporate ID Card",
  "Police Verification",
  "Educational Certificate",
] as const;
