export type ReferralStatus = "Active" | "Inactive";

export type ReferralCommissionStatus =
  | "Pending"
  | "Approved"
  | "Completed"
  | "Paid"
  | "On Hold"
  | "Reversed";

export type CombinedLeadSourceType = "lead_source" | "referral";

export interface CombinedLeadSourceSelection {
  sourceType: CombinedLeadSourceType;
  leadSourceId: string | null;
  referralId: string | null;
  label: string;
}

export interface ReferralDto {
  id: string;
  code: string;
  name: string;
  companyName: string | null;
  referralCategory: string;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  status: ReferralStatus;
  remarks: string | null;
  createdDate: number;
  updatedDate: number;
  referredLeadsCount?: number;
  convertedLeadsCount?: number;
  acquiredCustomersCount?: number;
  productSalesCount?: number;
  totalBusinessGenerated?: number;
  totalCommissionEarned?: number;
  pendingCommission?: number;
  approvedCommission?: number;
  paidCommission?: number;
  redeemableCommission?: number;
}

export interface ReferralOptionDto {
  id: string;
  code: string;
  name: string;
  companyName: string | null;
  referralCategory: string;
  phone: string;
}

export interface ReferralOverviewDto {
  total: number;
  active: number;
  referredLeads: number;
  acquiredCustomers: number;
  businessGenerated: number;
  pendingCommission: number;
}

export interface CreateReferralInput {
  name: string;
  companyName?: string | null;
  referralCategory: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  status?: ReferralStatus;
  remarks?: string | null;
}

export type UpdateReferralInput = Partial<CreateReferralInput>;

export interface UpdateCommissionStatusInput {
  status: ReferralCommissionStatus;
  paymentMode?: string | null;
  paymentReference?: string | null;
  paymentNotes?: string | null;
  reversalReason?: string | null;
}

export interface RedeemCommissionInput {
  amount: number;
  paymentMode: string;
  paymentReference?: string | null;
  notes?: string | null;
}

export interface EditCommissionInput {
  status?: "Pending" | "Approved" | "Completed" | "On Hold";
  commissionAmount?: number;
  paymentNotes?: string | null;
}

export interface ReferralPayoutDto {
  id: string;
  payoutCode: string;
  referralId: string;
  amount: number;
  paymentMode: string;
  paymentReference: string | null;
  notes: string | null;
  paidAt: number;
  status: "Completed" | "Reversed";
}

export interface ReferredLeadPerformanceRow {
  leadId: string;
  code: string;
  customerName: string;
  phone: string;
  createdDate: number;
  assignedEmployee: string | null;
  status: string;
  estimatedDealValue: number;
  conversionDate: number | null;
  convertedCustomerId: string | null;
  convertedCustomerName: string | null;
  actualClosedSalesValue: number;
}

export interface AcquiredCustomerPerformanceRow {
  customerId: string;
  code: string;
  name: string;
  phone: string;
  createdDate: number;
  sourceLeadId: string | null;
  sourceLeadCode: string | null;
  totalPurchases: number;
  totalBusinessGenerated: number;
  lastPurchaseDate: number | null;
}

export interface ReferralProductSaleRow {
  referralCommissionId: string;
  saleDate: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  customerId: string | null;
  customerName: string | null;
  productId: string | null;
  productName: string;
  sku: string | null;
  quantity: number;
  unitSellingPrice: number;
  taxableValue: number;
  commissionType: "Fixed Amount" | "Percentage";
  commissionRateOrAmount: number;
  commissionAmount: number;
  status: ReferralCommissionStatus;
  invoiceBalanceDue?: number;
  invoiceGrandTotal?: number;
}

export interface ReferralCommissionHistoryRow {
  referralCommissionId: string;
  saleDate: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  customerId: string | null;
  customerName: string | null;
  productName: string;
  commissionType: "Fixed Amount" | "Percentage";
  commissionRateOrAmount: number;
  commissionAmount: number;
  status: ReferralCommissionStatus;
  approvedAt: number | null;
  paidAt: number | null;
  paymentMode?: string | null;
  paymentReference: string | null;
  paymentNotes: string | null;
  reversedAt: number | null;
  reversalReason: string | null;
}

export interface ReferralPerformanceDto {
  profile: ReferralDto;
  overview: {
    totalLeadsGenerated: number;
    convertedLeads: number;
    pendingLeads: number;
    lostLeads: number;
    directCustomersAcquired: number;
    totalProductSales: number;
    totalBusinessGenerated: number;
    totalCommissionEarned: number;
    pendingCommission: number;
    approvedCommission: number;
    paidCommission: number;
    redeemableCommission: number;
  };
  referredLeads: ReferredLeadPerformanceRow[];
  acquiredCustomers: AcquiredCustomerPerformanceRow[];
  productSales: ReferralProductSaleRow[];
  commissionHistory: ReferralCommissionHistoryRow[];
  payoutHistory: ReferralPayoutDto[];
}
