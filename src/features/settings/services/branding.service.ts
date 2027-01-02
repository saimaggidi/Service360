import type { CompanyBranding } from "@/types/branding.types";
import { getActiveUser, hasPermission, setActiveUser } from "@/lib/permissions";
import { apiClient } from "@/services/api/api-client";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";

const STORAGE_BASE_KEY = "company_branding";

interface InvoiceBrandingApiResponse {
  success?: boolean;
  data?: Partial<CompanyBranding>;
}

export function getDefaultBranding(): CompanyBranding {
  const user = getActiveUser();
  const orgName = user?.organizationName || "";

  return {
    logoUrl: undefined,
    showLogoOnInvoice: true,
    logoHeight: 44,

    // Organization Header Details
    companyName: orgName,
    companyTagline: "",
    companyEmail: "",
    companyPhone: "",
    addressLine1: "",
    addressLine2: "",
    gstin: "",
    panNumber: "",
    websiteUrl: "",

    // Bank & Remittance Details for Invoices
    showBankDetailsOnInvoice: true,
    paymentDisplayMode: "both",
    upiQrSourceType: "auto_generated",
    customUpiQrUrl: "",
    upiId: "",
    upiPayeeName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    branchName: "",
    accountType: "",

    // Authorized Signatory & Digital Signature
    signatureUrl: undefined,
    signatoryName: "",
    signatoryDesignation: "",
    showSignatureOnInvoice: true,
    stampUrl: undefined,
    showStampOnInvoice: true,
    signatureAlignment: "right",

    // Template & Tax Preferences
    selectedTemplateName: "professional-corporate",
    selectedTemplateVersion: "1.0.0",
    salesTemplateName: "professional-corporate",
    quotationTemplateName: "professional-corporate",
    purchaseTemplateName: "professional-corporate",
    serviceTemplateName: "service-classic",
    invoicePrefix: "INV-",
    defaultGstRate: "",
    stateName: "",
    stateCode: "",

    // Document Footer / Terms
    invoiceNotes: "",
    termsAndConditions: "",
    footerText: "",
    jurisdiction: "",
    invoiceCopyType: "Original for Recipient",
  };
}

const BRANDING_CACHE_TTL_MS = 5 * 60 * 1000;

class BrandingService {
  private inMemory: CompanyBranding | null = null;
  private inFlightFetch: Promise<CompanyBranding> | null = null;
  private lastFetchedAt = 0;
  private listeners: Array<(data: CompanyBranding) => void> = [];

  constructor() {
    if (typeof window !== "undefined") {
      const reset = () => {
        this.inMemory = null;
        this.inFlightFetch = null;
        this.lastFetchedAt = 0;
      };
      window.addEventListener("auth:logout", reset);
      window.addEventListener("storage-org-cache-cleared", reset);
    }
  }

  public getBranding(): CompanyBranding {
    if (this.inMemory) return this.inMemory;

    if (typeof window !== "undefined") {
      try {
        const key = getOrgScopedStorageKey(STORAGE_BASE_KEY);
        const saved = key ? localStorage.getItem(key) : null;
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

  private notifyAll(updated: CompanyBranding): void {
    this.inMemory = updated;

    if (typeof window !== "undefined") {
      try {
        const key = getOrgScopedStorageKey(STORAGE_BASE_KEY);
        if (key) {
          localStorage.setItem(key, JSON.stringify(updated));
        }
        window.dispatchEvent(
          new CustomEvent("company-branding-changed", { detail: updated })
        );
      } catch (e) {
        console.error("[BrandingService] Failed to save branding:", e);
      }
    }

    this.listeners.forEach((fn) => fn(updated));
  }

  public saveBranding(updates: Partial<CompanyBranding>): CompanyBranding {
    const current = this.getBranding();
    const updated: CompanyBranding = {
      ...current,
      ...updates,
    };
    this.notifyAll(updated);
    return updated;
  }

  public async fetchBranding(force = false): Promise<CompanyBranding> {
    if (!force && this.inMemory && this.lastFetchedAt > 0 && Date.now() - this.lastFetchedAt < BRANDING_CACHE_TTL_MS) {
      return this.inMemory;
    }
    if (this.inFlightFetch) return this.inFlightFetch;
    const current = this.getBranding();
    const canFetchBranding =
      hasPermission("settings:manage") ||
      hasPermission("billing:view") ||
      hasPermission("sales:view") ||
      hasPermission("quotations:view") ||
      hasPermission("purchase:view") ||
      hasPermission("amc:view");
    if (!canFetchBranding) {
      return current;
    }
    this.inFlightFetch = (async () => {
      try {
        const res = await apiClient.get<InvoiceBrandingApiResponse>("/api/settings/invoice-branding");
        const serverData = res?.data;
        if (serverData && typeof serverData === "object") {
          const merged: CompanyBranding = {
            ...getDefaultBranding(),
            ...serverData,
          };
          this.lastFetchedAt = Date.now();
          this.notifyAll(merged);
          return merged;
        }
      } catch (e) {
        console.warn("[BrandingService] Falling back to cached branding:", e);
      } finally {
        this.inFlightFetch = null;
      }
      return current;
    })();
    return this.inFlightFetch;
  }

  public async persistBranding(updates: Partial<CompanyBranding>): Promise<CompanyBranding> {
    const current = this.getBranding();
    const payload: Partial<CompanyBranding> = { ...updates };
    if (typeof payload.companyName === "string" && payload.companyName.trim() === "") {
      delete payload.companyName;
    }

    const res = await apiClient.put<InvoiceBrandingApiResponse>(
      "/api/settings/invoice-branding",
      payload
    );
    const serverData = res?.data;
    const merged: CompanyBranding = {
      ...current,
      ...payload,
      ...(serverData && typeof serverData === "object" ? serverData : {}),
    };
    this.lastFetchedAt = Date.now();
    this.notifyAll(merged);
    if (typeof window !== "undefined" && merged.companyName) {
      const active = getActiveUser();
      if (active?.id && active.organizationName !== merged.companyName) {
        setActiveUser({ ...active, organizationName: merged.companyName });
      }
    }
    return merged;
  }

  public resetToDefaults(): CompanyBranding {
    const defaults = getDefaultBranding();
    return this.saveBranding(defaults);
  }

  public async persistResetToDefaults(): Promise<CompanyBranding> {
    const defaults = getDefaultBranding();
    return this.persistBranding(defaults);
  }

  public subscribe(callback: (data: CompanyBranding) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }
}

export const brandingService = new BrandingService();
