import { apiClient, unwrapApiData } from "@/services/api/api-client";

export interface CustomerFullReportDto {
  generatedAt: string;
  organization: {
    name: string;
    gstin: string | null;
    pan: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    address: string;
    tagline: string | null;
    bankName: string | null;
    accountNumber: string | null;
    ifscCode: string | null;
    branchName: string | null;
    upiId: string | null;
    upiPayeeName: string | null;
    termsAndConditions: string | null;
    footerText: string | null;
  };
  customer: {
    id: string;
    code: string;
    name: string;
    contactPerson: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    gstin: string | null;
    pan: string | null;
    address: string | null;
    status: string;
    customerSegment: string | null;
    createdDate: string | null;
  };
  summary: {
    totalProducts: number;
    totalBilled: number;
    totalPaid: number;
    totalDue: number;
    advanceBalance: number;
    creditNoteBalance: number;
    totalServices: number;
    paidServicesCount: number;
    warrantyServicesCount: number;
    amcServicesCount: number;
    paidCoveredAmount: number;
    warrantyCoveredAmount: number;
    amcCoveredAmount: number;
    totalSparesCount: number;
    totalSparesValue: number;
    totalComplaints: number;
    openComplaints: number;
    resolvedComplaints: number;
  };
  products: Array<{
    id: string;
    productName: string;
    brand: string | null;
    modelName: string | null;
    serialNumber: string;
    quantity: number;
    amount: number;
    invoiceNumber: string | null;
    purchaseDate: string | null;
    warrantyStartDate: string | null;
    warrantyEndDate: string | null;
    warrantyTimeline: string | null;
    serviceIntervalMonths: number | null;
    nextServiceDate: string | null;
    status: string;
    amcContractNumber: string | null;
    amcStatus: string | null;
    notes: string | null;
  }>;
  schedule: Array<{
    id: string;
    productName: string;
    visitNumber: string;
    serviceType: string;
    coverage: string;
    scheduledDate: string | null;
    technicianName: string | null;
    status: string;
  }>;
  services: Array<{
    id: string;
    requestNumber: string;
    productName: string;
    serviceCategory: string;
    serviceType: string;
    coverage: "Paid" | "Warranty" | "AMC";
    scheduledDate: string | null;
    timeSlot: string | null;
    technicianName: string;
    status: string;
    complaintRemarks: string | null;
    completionNotes: string | null;
    sparesUsed: string | null;
    checkInAt: string | null;
    checkOutAt: string | null;
    totalAmount: number;
    paidAmount: number;
    balanceDue: number;
    waiverAmount: number;
    paymentMode: string | null;
  }>;
  spares: Array<{
    id: string;
    partName: string;
    partCode: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    saleDate: string | null;
    technicianName: string;
    coverage: "Paid" | "Warranty" | "AMC";
    parentProductName: string | null;
    serviceRequestNumber: string | null;
    status: string | null;
    notes: string | null;
  }>;
  complaints: Array<{
    id: string;
    complaintNumber: string;
    subject: string;
    priority: string;
    status: string;
    assignedAgentName: string;
    scheduledDate: string | null;
    remarks: string | null;
    resolutionNotes: string | null;
    isRemark: boolean;
    createdDate: string | null;
  }>;
  transactions: Array<{
    date: string | null;
    refNumber: string;
    type: "Invoice" | "Payment" | "Credit Note" | "Refund";
    description: string;
    mode: string;
    debit: number;
    credit: number;
    runningBalance: number;
    status: string;
  }>;
}

export async function fetchCustomerFullReport(
  customerId: string,
): Promise<CustomerFullReportDto> {
  const res = await apiClient.get<
    { success?: boolean; data: CustomerFullReportDto } | CustomerFullReportDto
  >(`/api/customers/${encodeURIComponent(customerId)}/full-report`);
  return unwrapApiData<CustomerFullReportDto>(res);
}
