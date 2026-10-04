import type { CompanyBranding } from "@/types/branding.types";
import { getActiveUser } from "@/lib/permissions";

const STORAGE_KEY = "service360_company_branding";

// High quality default SVG assets for instant preview before user uploads custom files
export const DEFAULT_LOGO_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 60" width="240" height="60">
  <rect x="2" y="6" width="48" height="48" rx="10" fill="%232563EB"/>
  <path d="M 18 20 Q 34 16 30 26 Q 26 34 16 38 Q 36 40 34 32" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round"/>
  <text x="60" y="32" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="20" fill="%230F172A" letter-spacing="1">SYNERGY</text>
  <text x="60" y="47" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="9" fill="%2364748B" letter-spacing="2.5">SALES %26 SERVICE ERP</text>
</svg>`;

export const DEFAULT_SIGNATURE_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80" width="240" height="80">
  <path d="M 20 55 Q 40 15 55 45 Q 65 65 75 35 T 100 40 Q 120 20 135 60 Q 145 25 160 45 Q 175 60 190 35 Q 200 50 220 40" fill="none" stroke="%231E3A8A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 30 65 Q 110 58 215 50" fill="none" stroke="%231E3A8A" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="218" cy="48" r="2.5" fill="%231E3A8A"/>
</svg>`;

export const DEFAULT_STAMP_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <circle cx="60" cy="60" r="54" fill="none" stroke="%232563EB" stroke-width="2.5" stroke-dasharray="3,2"/>
  <circle cx="60" cy="60" r="48" fill="none" stroke="%232563EB" stroke-width="2"/>
  <path id="curve" d="M 25 60 A 35 35 0 1 1 95 60" fill="none"/>
  <text font-family="sans-serif" font-size="8" font-weight="bold" fill="%232563EB" letter-spacing="1.5">
    <textPath href="%23curve" startOffset="50%" text-anchor="middle">AUTHORIZED</textPath>
  </text>
  <rect x="25" y="52" width="70" height="16" fill="%232563EB" rx="3"/>
  <text x="60" y="63" font-family="sans-serif" font-size="8.5" font-weight="900" fill="white" text-anchor="middle">SEALED</text>
  <text x="60" y="86" font-family="sans-serif" font-size="7" font-weight="bold" fill="%232563EB" text-anchor="middle">OFFICIAL</text>
</svg>`;

export function getDefaultBranding(): CompanyBranding {
  const user = getActiveUser();
  const orgName = user?.organizationName || "Synergy Sales & Service";

  return {
    logoUrl: DEFAULT_LOGO_SVG,
    showLogoOnInvoice: true,
    logoHeight: 44,

    // Organization Header Details
    companyName: orgName,
    companyTagline: "Commercial Sales, Maintenance & Industrial Services",
    companyEmail: user?.email || "billing@synergy.com",
    companyPhone: user?.mobileNumber || "+91 90000 12345",
    addressLine1: "Plot #44, Hitec City Phase 2",
    addressLine2: "Madhapur, Hyderabad, Telangana - 500081",
    gstin: "36AAAAA1111A1Z1",
    panNumber: "AAAAA1111A",
    websiteUrl: "www.synergy.com",

    // Bank & Remittance Details for Invoices
    showBankDetailsOnInvoice: true,
    paymentDisplayMode: "both",
    upiQrSourceType: "auto_generated",
    customUpiQrUrl: "",
    upiId: "synergybilling@hdfcbank",
    upiPayeeName: orgName,
    bankName: "HDFC Bank Ltd.",
    accountNumber: "50200089123456",
    ifscCode: "HDFC0000456",
    branchName: "Hitec City Cyber Towers, Hyderabad",
    accountType: "Current",

    // Authorized Signatory & Digital Signature
    signatureUrl: DEFAULT_SIGNATURE_SVG,
    signatoryName: orgName,
    signatoryDesignation: "Authorized Signatory",
    showSignatureOnInvoice: true,
    stampUrl: DEFAULT_STAMP_SVG,
    showStampOnInvoice: true,
    signatureAlignment: "right",

    // Document Footer / Terms
    invoiceNotes: "This is a computer-generated tax invoice verified by authorized signatory. Receipt valid subject to payment realization.",
    jurisdiction: "Subject to Hyderabad Jurisdiction",
    invoiceCopyType: "Original for Recipient",
  };
}

class BrandingService {
  private inMemory: CompanyBranding | null = null;
  private listeners: Array<(data: CompanyBranding) => void> = [];

  public getBranding(): CompanyBranding {
    if (this.inMemory) return this.inMemory;

    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<CompanyBranding>;
          this.inMemory = {
            ...getDefaultBranding(),
            ...parsed,
          };
          return this.inMemory;
        }
      } catch (e) {
        console.warn("[BrandingService] Failed to parse branding from localStorage:", e);
      }
    }

    this.inMemory = getDefaultBranding();
    return this.inMemory;
  }

  public saveBranding(updates: Partial<CompanyBranding>): CompanyBranding {
    const current = this.getBranding();
    const updated: CompanyBranding = {
      ...current,
      ...updates,
    };

    this.inMemory = updated;

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(
          new CustomEvent("company-branding-changed", { detail: updated })
        );
      } catch (e) {
        console.error("[BrandingService] Failed to save branding:", e);
      }
    }

    this.listeners.forEach((fn) => fn(updated));
    return updated;
  }

  public resetToDefaults(): CompanyBranding {
    const defaults = getDefaultBranding();
    return this.saveBranding(defaults);
  }

  public subscribe(callback: (data: CompanyBranding) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }
}

export const brandingService = new BrandingService();
