export type PaymentRemittanceDisplayMode = "both" | "upi_qr_only" | "bank_only";
export type UpiQrSourceType = "auto_generated" | "custom_upload";

export interface CompanyBranding {
  // Company Logo configuration
  logoUrl?: string;
  showLogoOnInvoice: boolean;
  logoHeight: number; // 36, 44, 52, 60 px

  // Organization Header Details (Customizable)
  companyName: string;
  companyTagline?: string;
  companyEmail: string;
  companyPhone: string;
  addressLine1: string;
  addressLine2: string;
  gstin: string;
  panNumber?: string;
  websiteUrl?: string;

  // Bank & Remittance Details (Payment information for customer invoices)
  showBankDetailsOnInvoice: boolean;
  paymentDisplayMode: PaymentRemittanceDisplayMode; // "both" | "upi_qr_only" | "bank_only"
  upiQrSourceType: UpiQrSourceType; // "auto_generated" | "custom_upload"
  customUpiQrUrl?: string; // Scanned / uploaded merchant QR image
  upiId?: string; // e.g. "synergybilling@hdfcbank"
  upiPayeeName?: string; // Registered UPI payee name
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  branchName?: string;
  accountType?: "Current" | "Savings" | "";

  // Authorized Signatory & Digital Signature
  signatureUrl?: string;
  signatoryName: string; // e.g. "Synergy Sales Authority"
  signatoryDesignation: string; // e.g. "Authorized Signatory"
  showSignatureOnInvoice: boolean;

  // Official Company Seal / Stamp
  stampUrl?: string;
  showStampOnInvoice: boolean;

  // Template & Tax Preferences
  selectedTemplateName?: string; // e.g. "professional-corporate"
  selectedTemplateVersion?: string; // e.g. "1.0.0"
  salesTemplateName?: string;
  quotationTemplateName?: string;
  purchaseTemplateName?: string;
  serviceTemplateName?: string;
  posPaperWidth?: "80mm" | "58mm";
  invoicePrefix?: string; // e.g. "INV-"
  defaultGstRate?: string; // e.g. "18"
  stateName?: string; // e.g. "Telangana"
  stateCode?: string; // e.g. "36"

  // Layout, Terms & Legal
  signatureAlignment: "right" | "left" | "dual";
  invoiceNotes?: string;
  termsAndConditions?: string;
  footerText?: string;
  jurisdiction?: string; // e.g. "Subject to Hyderabad Jurisdiction"
  invoiceCopyType?: string; // e.g. "Original for Recipient"
}
