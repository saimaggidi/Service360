export interface LeadSourceObj {
  id: string;
  name: string;
  code?: string;
  color?: string;
}

export interface LeadStatusObj {
  id: string;
  name: string;
  code?: string;
  color?: string;
}

export interface LeadProductInput {
  productId: string;
  quantity: number;
}

export interface CreateLeadInput {
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  sourceType?: "lead_source" | "referral";
  leadSourceId?: string | null;
  referralId?: string | null;
  referrerName?: string;
  referrerPhone?: string;
  leadStatusId?: string;
  products?: LeadProductInput[];
  estimatedValue?: number;
  nextFollowUpAt?: number; // timestamp in milliseconds
  initialNote?: string;
  assignedTo?: string;
}

export interface LeadApiItem {
  id: string;
  code?: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  sourceType?: "lead_source" | "referral";
  source?: LeadSourceObj | null;
  referral?: { id: string; code: string; name: string } | null;
  productsSummary?: string;
  estimatedValue?: number;
  catalogMrp?: number;
  nextFollowUpAt?: number;
  status?: LeadStatusObj;
  createdAt?: number;
  updatedAt?: number;
  referrerName?: string;
  referrerPhone?: string;
  initialNote?: string;
  assignedTo?: string;
  leadStatusId?: string;
  leadSourceId?: string;
  products?: Array<{
    productId: string;
    productName?: string;
    quantity: number;
    unitPrice?: number;
  }>;
}

export interface LeadListApiResponse {
  totalPages: number;
  totalElements: number;
  total?: number;
  page?: number;
  limit?: number;
  pageOffset?: number;
  pageSize?: number;
  data: LeadApiItem[];
  items?: LeadApiItem[];
  rows?: LeadApiItem[];
  leads?: LeadApiItem[];
}

export interface LeadStatusCount {
  id: string;
  name: string;
  count: number;
}

export interface LeadStatsApiResponse {
  total: number;
  byStatus: LeadStatusCount[];
  missedFollowUps: number;
}

export interface LeadProductDetail {
  id?: string;
  productId: string;
  productName?: string;
  productCode?: string;
  quantity: number;
  unitMrp?: number;
  lineMrp?: number;
}

export interface AddLeadProductInput {
  productId: string;
  quantity: number;
}

export interface UpdateLeadProductInput {
  quantity: number;
}

export interface LeadFollowUpItem {
  id: string;
  followUpTypeId?: string;
  followUpTypeName?: string;
  scheduledAt: number;
  status?: string;
  callHappened?: boolean;
  followUpResultId?: string;
  followUpResultName?: string;
  outcomeNotes?: string;
  completedAt?: number;
  createdAt?: number;
}

export interface ScheduleFollowUpInput {
  scheduledAt: number; // Unix seconds
  followUpTypeId?: string;
}

export interface RescheduleFollowUpInput {
  scheduledAt: number; // Unix seconds
}

export interface FollowUpOutcomeInput {
  callHappened?: boolean;
  followUpResultId?: string;
  outcomeNotes?: string;
  newStatusId?: string;
  lostReasonId?: string;
}

export interface AddLeadNoteInput {
  note: string;
}

export type LeadLogType =
  | "system"
  | "note"
  | "call"
  | "status_change"
  | "product_change"
  | "deal_value_change"
  | "quotation"
  | "follow_up"
  | "conversion";

export interface LeadLogsQueryParams {
  page?: number;
  limit?: number;
  logType?: LeadLogType | string;
}

export interface LeadLogsApiResponse {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: LeadLogItem[];
}

export interface LeadLogItem {
  id: string;
  logType?: string;
  message: string;
  metadata?: Record<string, unknown>;
  performedBy?: string;
  createdAt?: number;
}

export interface LeadQuotationItem {
  id?: string;
  quotationNumber?: string;
  amount?: number;
  totalAmount?: number;
  date?: string;
  quoteDate?: number;
  createdAt?: number | string;
  status?: string;
  [key: string]: unknown;
}

export interface LeadValueAdjustment {
  id: string;
  catalogMrp?: number;
  previousValue?: number;
  newValue?: number;
  discountPercent?: number;
  reason?: string;
  note?: string;
  createdBy?: string;
  createdAt?: number;
}

export interface CreateValueAdjustmentInput {
  newValue: number;
  reason?: string;
  note?: string;
}

export interface LeadDetailApiResponse {
  id: string;
  _id?: string;
  leadId?: string;
  code?: string;
  customerName: string;
  name?: string;
  phone: string;
  contactPhone?: string;
  email?: string;
  address: string;
  location?: string;
  sourceType?: "lead_source" | "referral";
  source?: LeadSourceObj | null;
  referral?: { id: string; code: string; name: string } | null;
  leadSourceId?: string | null;
  referralId?: string | null;
  sourceName?: string;
  referrerName?: string;
  referrerPhone?: string;
  status?: LeadStatusObj;
  leadStatusId?: string;
  statusName?: string;
  statusColor?: string;
  lostReasonId?: string;
  assignedTo?: string;
  priorityId?: string;
  catalogMrp?: number;
  estimatedValue?: number;
  initialNote?: string;
  nextFollowUpAt?: number;
  convertedCustomerId?: string;
  convertedAt?: number;
  origin?: string;
  products?: LeadProductDetail[];
  productIds?: string[];
  openFollowUp?: LeadFollowUpItem;
  followUps?: LeadFollowUpItem[];
  logs?: LeadLogItem[];
  quotations?: Array<LeadQuotationItem | string>;
  valueAdjustments?: LeadValueAdjustment[];
  createdAt?: number;
  updatedAt?: number;
}

export interface LeadQueryParams {
  page?: number;
  limit?: number;
  pageOffset?: number;
  pageSize?: number;
  search?: string;
  statusId?: string;
  sourceId?: string;
  productId?: string;
  followUpFrom?: number;
  followUpTo?: number;
  followUpPreset?: "today" | "yesterday" | "last_7" | "missed";
  assignedTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// Backward compatibility types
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

export type LeadItem = LeadApiItem;

/* ---------------- Lead Form Master Config Types ---------------- */

export interface LeadFormProductItem {
  id: string;
  name: string;
  mrp: number;
  description: string;
  badge: string;
  enabled: boolean;
  images: string[];
  specs: Array<{ label: string; value: string }>;
}

export interface LeadFormManualProduct {
  id: string;
  name: string;
  mrp?: number;
  description?: string;
  badge?: string;
  enabled: boolean;
}

export interface LeadFormFieldSettings {
  // Contact Info
  nameFixed: true;
  phoneFixed: true;
  showEmail: boolean;
  emailRequired: boolean;
  showAddress: boolean;
  addressRequired: boolean;
  showNotes: boolean;
  notesRequired: boolean;

  // Product Row Display Elements
  showViewInfo: boolean;
  showQuantity: boolean;
  showMrp: boolean;
  showOfferPrice: boolean;
  showAddMoreProduct: boolean;
  showProductImages: boolean;
  showNetQuoteSummary: boolean;
}

export interface LeadFormMasterConfig {
  isPublicFormActive: boolean; // YES = public URL works, NO = public URL disabled / not working
  allProductsVisible: boolean; // Yes = all catalog products, No = only selected
  allowManualProducts: boolean; // Yes = allow custom manual products
  productSelectionMode: "all" | "selected" | "manual" | "catalog_and_manual";
  productSectionTitle?: string; // Customizable title (default: "Purifier Model Selection")
  catalogProducts: LeadFormProductItem[];
  manualProducts: LeadFormManualProduct[];
  fields: LeadFormFieldSettings;
  inactiveMessage?: string;
  updatedAt: string;
}

export const LEAD_FORM_STORAGE_KEY = "service360_lead_form_product_config";

export const DEFAULT_LEAD_FORM_CATALOG_PRODUCTS: LeadFormProductItem[] = [
  {
    id: "lfp-1",
    name: "Aqua Peral Copper RO+CAA",
    mrp: 18500,
    description: "Advanced active copper charger with alkaline pH balancing booster.",
    badge: "Best Seller",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF + CAA" },
      { label: "Storage Capacity", value: "8 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
    ],
  },
  {
    id: "lfp-2",
    name: "Aqua Grand+ RO UV UF",
    mrp: 16000,
    description: "Double purification technology with active mineral retention control.",
    badge: "Popular",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF" },
      { label: "Storage Capacity", value: "9 Litres" },
      { label: "Body Material", value: "High-Grade Engineered Plastic" },
    ],
  },
  {
    id: "lfp-3",
    name: "Aqua Bliss RO+UV",
    mrp: 14500,
    description: "Compact wall-mount design optimal for low TDS input sources.",
    badge: "Eco-friendly",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV" },
      { label: "Storage Capacity", value: "7 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
    ],
  },
  {
    id: "lfp-4",
    name: "Aqua Active Copper RO+UV",
    mrp: 17500,
    description: "Triple active copper charging nodes for enriched mineral health.",
    badge: "New",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + Active Copper" },
      { label: "Storage Capacity", value: "8 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
    ],
  },
  {
    id: "lfp-5",
    name: "Aqua Fresh EP RO+UV",
    mrp: 15500,
    description: "High-capacity purification membrane for large family volumes.",
    badge: "Heavy Duty",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "Double RO + UV" },
      { label: "Storage Capacity", value: "10 Litres" },
      { label: "Body Material", value: "Heavy-Duty ABS Plastic" },
    ],
  },
];

export const DEFAULT_LEAD_FORM_FIELDS: LeadFormFieldSettings = {
  nameFixed: true,
  phoneFixed: true,
  showEmail: false,
  emailRequired: false,
  showAddress: true,
  addressRequired: true,
  showNotes: true,
  notesRequired: false,
  showViewInfo: true,
  showQuantity: true,
  showMrp: true,
  showOfferPrice: true,
  showAddMoreProduct: true,
  showProductImages: true,
  showNetQuoteSummary: true,
};

export const DEFAULT_LEAD_FORM_CONFIG: LeadFormMasterConfig = {
  isPublicFormActive: true,
  allProductsVisible: true,
  allowManualProducts: false,
  productSelectionMode: "all",
  productSectionTitle: "Purifier Model Selection",
  catalogProducts: DEFAULT_LEAD_FORM_CATALOG_PRODUCTS,
  manualProducts: [],
  fields: DEFAULT_LEAD_FORM_FIELDS,
  inactiveMessage:
    "Our online self-service lead inquiry form is currently paused for updates. Please contact our support team directly for immediate assistance.",
  updatedAt: new Date().toISOString(),
};

export function loadLeadFormMasterConfig(): LeadFormMasterConfig {
  if (typeof window === "undefined") return DEFAULT_LEAD_FORM_CONFIG;
  try {
    const raw = localStorage.getItem(LEAD_FORM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const isAll = parsed.allProductsVisible ?? (parsed.displayMode === "all" || !parsed.displayMode);
        const catalog: LeadFormProductItem[] =
          Array.isArray(parsed.catalogProducts) && parsed.catalogProducts.length > 0
            ? parsed.catalogProducts
            : Array.isArray(parsed.products) && parsed.products.length > 0
            ? parsed.products
            : DEFAULT_LEAD_FORM_CATALOG_PRODUCTS;
        const manual: LeadFormManualProduct[] = Array.isArray(parsed.manualProducts)
          ? parsed.manualProducts
          : [];
        const fields: LeadFormFieldSettings = {
          ...DEFAULT_LEAD_FORM_FIELDS,
          ...(parsed.fields || {}),
        };
        return {
          isPublicFormActive: parsed.isPublicFormActive ?? true,
          allProductsVisible: isAll,
          allowManualProducts:
            parsed.allowManualProducts ??
            (parsed.productSelectionMode === "manual" || manual.length > 0),
          productSelectionMode: parsed.productSelectionMode ?? (isAll ? "all" : "selected"),
          productSectionTitle:
            typeof parsed.productSectionTitle === "string" && parsed.productSectionTitle.trim()
              ? parsed.productSectionTitle
              : "Purifier Model Selection",
          catalogProducts: catalog,
          manualProducts: manual,
          fields,
          inactiveMessage: parsed.inactiveMessage || DEFAULT_LEAD_FORM_CONFIG.inactiveMessage,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch (e) {
    console.warn("[LeadFormMaster] Failed to parse saved config:", e);
  }
  return DEFAULT_LEAD_FORM_CONFIG;
}
