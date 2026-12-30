import type { CompanyBranding } from "@/types/branding.types";

export type InvoiceTemplateName =
  | "professional-corporate"
  | "modern-minimal"
  | "gst-tax-invoice"
  | "pos-thermal-receipt"
  | "service-classic"
  | "service-modern"
  | "service-technical";

export type InvoiceTemplateDocumentKind =
  | "sales"
  | "purchase"
  | "quotation"
  | "service_maintenance";

export type PosReceiptWidth = "80mm" | "58mm";

export interface InvoiceTemplateDefinition {
  id: InvoiceTemplateName;
  name: string;
  version: string;
  tagline: string;
  description: string;
  layout: "A4" | "POS 80mm / 58mm";
  accentLabel: string;
  features: readonly string[];
  supportedKinds: readonly InvoiceTemplateDocumentKind[];
}

export interface InvoiceTemplateLineItem {
  id: string;
  name: string;
  description?: string;
  hsn?: string;
  itemType?: "product" | "spare_part" | "service" | string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discountAmount?: number;
  gstRate: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface InvoiceTemplateParty {
  name: string;
  customerSegment?: "B2B" | "B2C" | null;
  address?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  stateName?: string;
  stateCode?: string;
}

export interface InvoiceTemplateServiceContext {
  ticketNumber?: string;
  assetName?: string;
  assetCategory?: string;
  serialNumber?: string;
  technicianName?: string;
  technicianPhone?: string;
  warrantyStatus?: string;
  amcRef?: string;
  serviceDate?: string;
  completionDate?: string;
  visitType?: string;
}

export interface InvoiceTemplateData {
  kind: InvoiceTemplateDocumentKind;
  documentTitle: string;
  documentNumber: string;
  issueDate: string;
  dueDate?: string;
  validUntil?: string;
  status?: string;
  placeOfSupply?: string;
  isInterState?: boolean;
  cashierName?: string;
  paymentMethod?: string;
  partyLabel: string;
  party: InvoiceTemplateParty;
  shippingAddress?: string;
  serviceContext?: InvoiceTemplateServiceContext;
  items: InvoiceTemplateLineItem[];
  subtotal: number;
  discountTotal: number;
  coverageLabel?: "AMC Covered" | "Warranty Covered" | null;
  coverageWaiverAmount?: number;
  complaintNumber?: string | null;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxTotal: number;
  otherCharges?: number;
  roundOff?: number;
  grandTotal: number;
  paidAmount?: number;
  advanceAppliedAmount?: number;
  refundedAmount?: number;
  balanceDue?: number;
  notes?: string;
}

export interface InvoiceTemplateRendererProps {
  templateName: InvoiceTemplateName;
  data: InvoiceTemplateData;
  branding: CompanyBranding;
  compact?: boolean;
  posWidth?: PosReceiptWidth;
}
