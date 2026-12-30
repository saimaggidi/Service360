import { Link, useRouter, notFound, useLoaderData } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { mediaService } from "@/features/media/media.service";
import {
  attachMediaIdsSafe,
  isMediaUuid,
  removeMediaAttachmentSafe,
  uploadSingleMediaDocument,
  type UploadedAttachmentState,
} from "@/features/media/components/DispatchAttachmentCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { CombinedLeadSourceSelect } from "@/components/shared/CombinedLeadSourceSelect";
import type { CombinedLeadSourceType } from "@/types/referral.types";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  ClipboardList,
  HardHat,
  ArrowLeftRight,
  User,
  MapPin,
  Calculator,
  Plus,
  Percent,
  BadgePercent,
  FileText,
  Printer,
  Save,
  MessageSquare,
  CreditCard,
  RotateCcw,
  X,
  Upload,
  Image as ImageIcon,
  Trash2,
  Loader2,
  Download,
  Share2,
  Wand2,
} from "lucide-react";
import { useCompanyBranding } from "@/features/settings";
import {
  InvoiceTemplateRenderer,
  ScaledA4Preview,
  ShareDocumentDialog,
  downloadDocumentPdf,
  printDocumentA4,
  resolveTemplateForKind,
  splitIntraStateTax,
  type InvoiceTemplateData,
} from "@/features/invoice-templates";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { customerSparePartService } from "@/features/customers/services/customer-spare-part.service";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import type { CreateUnifiedInvoiceInput } from "@/types/invoice.types";
import { getCatalogMetaOverride } from "@/features/masters/services/masters.service";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import { StatusBadge } from "@/components/data-primitives";
import {
  type CatalogProductItem,
  ProductSelectCombobox,
  isItemOutOfStock,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";
import { DiscountInput, BalanceDueModal, type BalanceDueConfirmData } from "@/components/shared";
import {
  type ItemRow,
  type TaxSlabSummary,
  type QuotationTaxOption,
  calculateRowFromProduct,
  calculateRowWithUpdates,
  calculateRow,
  type StringOrRecord,
} from "@/features/quotations/components/NewQuotationPage";
import type { AppliedPayment, BillingPaymentMode } from "@/features/billing/components/NewBillingPage";
import { CustomerAdvanceBalanceCard } from "@/features/billing/components/CustomerAdvanceBalanceCard";
import { mastersService } from "@/features/masters/services/masters.service";
import { staffService } from "@/features/staff/services/staff.service";
import type { MasterRecord, MasterListResult, MasterOptionItem } from "@/types/masters.types";
import type { StaffOption } from "@/types/staff.types";
import { formatDateISO } from "@/lib/date-utils";

/** Pure helper to extract MasterRecord array from API responses safely without any or unknown */
function extractMasterRecords(res: MasterListResult | MasterRecord[] | null | undefined): MasterRecord[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

/** Calculate warranty end date from start date and duration in months */
function calculateWarrantyEndDate(startDateStr: string, months: number | null | undefined): string {
  if (!startDateStr || months === null || months === undefined || months <= 0) {
    return "";
  }
  const parts = startDateStr.split("-").map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    const targetDate = new Date(parts[0], parts[1] - 1 + months, parts[2]);
    return formatDateISO(targetDate);
  }
  const d = new Date(startDateStr);
  if (isNaN(d.getTime())) return "";
  d.setMonth(d.getMonth() + months);
  return formatDateISO(d);
}

/** Resolve human-readable Service Timeline option from months or warranty name and options */
function resolveServiceTimeline(
  months: number | null | undefined,
  fallbackName?: string | null,
  warrantyOptions: MasterOptionItem[] = []
): string {
  // If explicitly 0, return "None"
  if (months !== null && months !== undefined && months <= 0) {
    return "None";
  }

  // If no months and no fallbackName, then there is NO warranty
  if ((months === null || months === undefined) && (!fallbackName || !String(fallbackName).trim())) {
    return "None";
  }

  if (fallbackName && /none|no warranty|not applicable/i.test(String(fallbackName).trim())) {
    return "None";
  }

  // If warranty options are loaded from GET /api/masters/warranties/options, match against them:
  if (warrantyOptions && warrantyOptions.length > 0) {
    // 1. Exact match by name, duration, or code
    if (fallbackName && String(fallbackName).trim()) {
      const trimmedFallback = String(fallbackName).trim().toLowerCase();
      const exactMatch = warrantyOptions.find((w) => {
        const wName = w.name ? String(w.name).trim().toLowerCase() : "";
        const wDur = w.duration ? String(w.duration).trim().toLowerCase() : "";
        const wCode = w.code ? String(w.code).trim().toLowerCase() : "";
        return wName === trimmedFallback || wDur === trimmedFallback || wCode === trimmedFallback;
      });
      if (exactMatch) {
        return String(exactMatch.name || exactMatch.duration || exactMatch.id || "");
      }
    }

    // 2. Match by months / duration
    if (months !== null && months !== undefined && months > 0) {
      const matchByMonths = warrantyOptions.find((w) => {
        const d = String(w.duration || w.name || "");
        const yMatch = d.match(/(\d+)\s*(year|yr)/i);
        if (yMatch && parseInt(yMatch[1], 10) * 12 === months) return true;
        const mMatch = d.match(/(\d+)\s*(month|mo)/i);
        if (mMatch && parseInt(mMatch[1], 10) === months) return true;
        return false;
      });
      if (matchByMonths) {
        return String(matchByMonths.name || matchByMonths.duration || matchByMonths.id || "");
      }
    }

    // 3. Substring / fuzzy match by fallbackName
    if (fallbackName && String(fallbackName).trim()) {
      const trimmed = String(fallbackName).trim().toLowerCase();
      const partialMatch = warrantyOptions.find((w) => {
        const wName = w.name ? String(w.name).toLowerCase() : "";
        const wDur = w.duration ? String(w.duration).toLowerCase() : "";
        return (
          (wName && (wName.includes(trimmed) || trimmed.includes(wName))) ||
          (wDur && (wDur.includes(trimmed) || trimmed.includes(wDur)))
        );
      });
      if (partialMatch) {
        return String(partialMatch.name || partialMatch.duration || partialMatch.id || "");
      }
    }

    // 4. If months is specified (e.g. 12), find matching 1 Year option
    if (months !== null && months !== undefined && months > 0) {
      const oneYearOption = warrantyOptions.find((w) => {
        const cand = `${String(w.name || "")} ${String(w.duration || "")}`.toLowerCase();
        return cand.includes("1 year") || cand.includes("12 month");
      });
      if (months === 12 && oneYearOption) {
        return String(oneYearOption.name || oneYearOption.duration || oneYearOption.id || "");
      }
    }
  }

  // Fallback when warranty options are not yet loaded:
  if (months !== null && months !== undefined) {
    if (months <= 0) return "None";
    if (months % 12 === 0) {
      const yrs = months / 12;
      return `${yrs} Year${yrs > 1 ? "s" : ""}`;
    }
    return `${months} Months`;
  }

  if (fallbackName && String(fallbackName).trim()) {
    const fnStr = String(fallbackName).trim();
    if (/none/i.test(fnStr)) return "None";
    return fnStr;
  }

  return "None";
}

/** Resolve numeric months from selected service timeline string or warranty options */
function resolveMonthsFromTimeline(timeline: string, warrantyOptions?: MasterOptionItem[]): number | null {
  if (!timeline || timeline === "None") return 0;
  if (warrantyOptions && warrantyOptions.length > 0) {
    const found = warrantyOptions.find((w) => w.name === timeline || w.duration === timeline || w.code === timeline);
    if (found) {
      const cand = String(found.duration || found.name || "");
      const dMatch = cand.match(/(\d+)\s*(year|yr)s?/i);
      if (dMatch) return parseInt(dMatch[1], 10) * 12;
      const mMatch = cand.match(/(\d+)\s*(month|mo)s?/i);
      if (mMatch) return parseInt(mMatch[1], 10);
    }
  }
  const matchYears = timeline.match(/(\d+)\s*(year|yr)s?/i);
  if (matchYears) return parseInt(matchYears[1], 10) * 12;
  const matchMonths = timeline.match(/(\d+)\s*(month|mo)s?/i);
  if (matchMonths) return parseInt(matchMonths[1], 10);
  const numMatch = timeline.match(/\d+/);
  if (numMatch) {
    const n = parseInt(numMatch[0], 10);
    return n <= 10 ? n * 12 : n;
  }
  return null;
}

function FL({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground/70 block">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      {children}
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  accentClass,
  rightAction,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accentClass: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-sm">
      <CardContent className="p-0">
        <div className={cn("flex items-center justify-between px-5 py-3.5 border-b border-border/60", accentClass)}>
          <div className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-xs font-black uppercase tracking-widest">{title}</span>
          </div>
          {rightAction}
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}






export function AddCustomerProductPage() {
  const loaderData = useLoaderData({ strict: false }) as { customer?: ExtendedCustomer } | undefined;
  const baseCustomer = loaderData?.customer;
  const fallbackCustomer: ExtendedCustomer = {
    id: "unknown",
    name: "Customer Profile",
    contact: "Primary Contact",
    phone: "+91 98450 00000",
    city: "Bengaluru",
    type: "Corporate",
    industry: "Retail & Services",
    value: 50000,
    amc: "Active Comprehensive AMC",
    status: "Active",
  };
  const customer = (baseCustomer || fallbackCustomer) as ExtendedCustomer;
  const router = useRouter();

  const [activeStep, setActiveStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const isCompletedRef = useRef(false);
  const invoiceNumberRef = useRef<string | null>(null);

  // Helper to load draft values
  const getDraftValue = <T,>(key: string, defaultValue: T): T => {
    if (typeof window === "undefined") return defaultValue;
    try {
      const saved = localStorage.getItem(`draft_product_${customer.id}`);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, T>;
        if (parsed[key] !== undefined) return parsed[key];
      }
    } catch (e) {
      console.error(e);
    }
    return defaultValue;
  };

  // Helper to clear auto-inherited customer profile referral for this invoice only
  const [clearProfileReferral, setClearProfileReferral] = useState(false);

  // Page Toggles
  const [activeTab, setActiveTab] = useState<"register" | "existing">(
    getDraftValue("activeTab", "register")
  );

  // Accordion Toggles
  const [isExchangeOpen, setIsExchangeOpen] = useState(
    getDraftValue("isExchangeOpen", false)
  );

  interface RegisteredProduct {
    productId?: string;
    productName: string;
    categoryId?: string | null;
    categoryName?: string | null;
    serialNo: string;
    purchaseDate: string;
    sourceType?: CombinedLeadSourceType;
    leadSourceId?: string | null;
    referralId?: string | null;
    referenceBy: string;
    warrantyCode: string;
    serviceTimeline: string;
    warrantyStartDate: string;
    warrantyEndDate: string;
    firstServiceDate?: string;
    additionalRemark: string;
    warrantyMonths?: number | null;
    warrantyName?: string | null;
    price?: number;
    mrp?: number;
    brand?: string | null;
    modelName?: string | null;
    sku?: string | null;
    image?: string | null;
    product?: CatalogProductItem | null;
  }

  interface InstallationDetail {
    productIndex: number;
    installationDate: string;
    timeSlot: string;
    serviceAgent: string;
    serviceAgentId?: string;
    serviceNote: string;
  }

  const createDefaultProduct = (_index: number = 0): RegisteredProduct => {
    const today = new Date();

    return {
      productId: "",
      productName: "",
      categoryId: null,
      categoryName: null,
      serialNo: "",
      purchaseDate: formatDateISO(today),
      sourceType: "lead_source",
      leadSourceId: null,
      referralId: null,
      referenceBy: "",
      warrantyCode: "",
      serviceTimeline: "",
      warrantyStartDate: "",
      warrantyEndDate: "",
      additionalRemark: "",
    };
  };

  const createDefaultInstallation = (productIndex: number = 0): InstallationDetail => ({
    productIndex,
    installationDate: "",
    timeSlot: "",
    serviceAgent: "",
    serviceAgentId: "",
    serviceNote: "",
  });

  // Multi-product array states
  const [registeredProducts, setRegisteredProducts] = useState<RegisteredProduct[]>(() => {
    const saved = getDraftValue<RegisteredProduct[] | null>("registeredProducts", null);
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
    // Backward compatibility for single product legacy draft fields:
    const legacyProductName = getDraftValue<string | null>("productName", null);
    if (legacyProductName) {
      const today = new Date();

      return [{
        productName: legacyProductName,
        serialNo: getDraftValue("serialNo", ""),
        purchaseDate: getDraftValue("purchaseDate", formatDateISO(today)),
        referenceBy: getDraftValue("referenceBy", ""),
        warrantyCode: getDraftValue("warrantyCode", ""),
        serviceTimeline: getDraftValue("serviceTimeline", ""),
        warrantyStartDate: getDraftValue("warrantyStartDate", ""),
        warrantyEndDate: getDraftValue("warrantyEndDate", ""),
        additionalRemark: getDraftValue("additionalRemark", ""),
      }];
    }
    return [createDefaultProduct(0)];
  });

  const [installationDetails, setInstallationDetails] = useState<InstallationDetail[]>(() => {
    const saved = getDraftValue<InstallationDetail[] | null>("installationDetails", null);
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
    // Backward compatibility for single installation legacy draft fields:
    const legacyInstallationDate = getDraftValue("installationDate", null);
    if (legacyInstallationDate) {
      return [{
        productIndex: 0,
        installationDate: legacyInstallationDate,
        timeSlot: getDraftValue("timeSlot", ""),
        serviceAgent: getDraftValue("serviceAgent", ""),
        serviceNote: getDraftValue("serviceNote", ""),
      }];
    }
    return [createDefaultInstallation(0)];
  });

  // Product array modifiers
  const handleAddAnotherProduct = () => {
    setRegisteredProducts((prev) => [...prev, createDefaultProduct(prev.length)]);
    toast.success("Added another product form");
  };

  const handleRemoveProduct = (index: number) => {
    if (registeredProducts.length <= 1) return;
    setRegisteredProducts((prev) => prev.filter((_, idx) => idx !== index));
    setInstallationDetails((prev) => {
      return prev
        .filter((inst) => inst.productIndex !== index)
        .map((inst) => {
          if (inst.productIndex > index) {
            return { ...inst, productIndex: inst.productIndex - 1 };
          }
          return inst;
        });
    });
    toast.info("Removed product form");
  };

  // Installation array modifiers
  const handleAddAnotherInstallation = () => {
    if (registeredProducts.length <= 1) return;
    setInstallationDetails((prev) => [...prev, createDefaultInstallation(0)]);
    toast.success("Added another installation form");
  };

  const handleRemoveInstallation = (index: number) => {
    if (installationDetails.length <= 1) return;
    setInstallationDetails((prev) => prev.filter((_, idx) => idx !== index));
    toast.info("Removed installation form");
  };

  // Auto-selection link validation
  useEffect(() => {
    if (registeredProducts.length === 1) {
      setInstallationDetails((prev) => {
        const base = prev[0] || createDefaultInstallation(0);
        return [{ ...base, productIndex: 0 }];
      });
    }
  }, [registeredProducts.length]);

  // Form Fields - Step 1: Exchange Details
  const [exchangeName, setExchangeName] = useState(
    getDraftValue("exchangeName", "")
  );
  const [offerPrice, setOfferPrice] = useState(
    getDraftValue("offerPrice", "")
  );
  const [exchangeImageFile, setExchangeImageFile] = useState<{
    name: string;
    url: string;
    type: string;
  } | null>(() => getDraftValue("exchangeImageFile", null));
  const exchangeFileInputRef = useRef<HTMLInputElement>(null);
  const [exchangeDragOver, setExchangeDragOver] = useState(false);

  const handleExchangeFileChange = (file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Unsupported file format. Please upload JPG, PNG, or WEBP.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setExchangeImageFile({
        name: file.name,
        url: base64,
        type: file.type,
      });
      toast.success(`Exchange product image "${file.name}" uploaded successfully.`);
    };
    reader.readAsDataURL(file);
  };

  const handleExchangeDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setExchangeDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleExchangeFileChange(e.dataTransfer.files[0]);
    }
  };

  // Form Fields - Existing Product
  const [brand, setBrand] = useState(
    getDraftValue("brand", "")
  );
  const [modelName, setModelName] = useState(
    getDraftValue("modelName", "")
  );
  const [existingCategoryId, setExistingCategoryId] = useState(
    getDraftValue("existingCategoryId", "")
  );
  const [purchaseYear, setPurchaseYear] = useState(
    getDraftValue("purchaseYear", "2024")
  );
  const [existingSerialNo, setExistingSerialNo] = useState(
    getDraftValue("existingSerialNo", "")
  );
  const [generatingSerialKey, setGeneratingSerialKey] = useState<string | null>(null);

  const generateUniqueSerialCode = useCallback(async (key: string, prefix?: string): Promise<string> => {
    setGeneratingSerialKey(key);
    try {
      const code = await customerProductService.generateSerial(prefix);
      if (code) return code;
    } catch {
      // Fallback to collision-resistant client code if API is unreachable
    } finally {
      setGeneratingSerialKey(null);
    }
    const cleanPrefix = (prefix || "SN").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "SN";
    const dateTag = new Date().toISOString().slice(2, 10).replace(/-/g, "");
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${cleanPrefix}-${dateTag}-${rand}`;
  }, []);
  const [existingServiceIntervalMonths, setExistingServiceIntervalMonths] = useState<string>(
    getDraftValue("existingServiceIntervalMonths", "none")
  );
  const [existingNextServiceDate, setExistingNextServiceDate] = useState<string>(
    getDraftValue("existingNextServiceDate", "")
  );
  const [existingRemark, setExistingRemark] = useState(
    getDraftValue("existingRemark", "")
  );

  // Master Catalog & Live Taxes
  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [warrantyOptions, setWarrantyOptions] = useState<MasterOptionItem[]>([]);
  const [productCategoryOptions, setProductCategoryOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const taxRateMapRef = useRef<Record<string, number>>({});

  // Load Taxes, Payment Modes, Warranties & Staff from Live Options APIs
  useEffect(() => {
    let isMounted = true;
    async function loadMasters() {
      try {
        setLoadingMasters(true);
        const [taxesRes, paymentModesRes, warrantiesRes, categoriesRes, staffRes] = await Promise.allSettled([
          mastersService.getOptions("taxes"),
          mastersService.getOptions("payment-modes"),
          mastersService.getOptions("warranties"),
          mastersService.getOptions("product-categories"),
          staffService.getFieldAgents(),
        ]);

        if (!isMounted) return;

        const taxRateMap: Record<string, number> = {};
        if (taxesRes.status === "fulfilled" && Array.isArray(taxesRes.value)) {
          const rawTaxes = taxesRes.value;
          rawTaxes.forEach((t) => {
            const rateVal = t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate)) ? Number(t.rate) : undefined;
            if (rateVal !== undefined) {
              if (t.id) taxRateMap[String(t.id)] = rateVal;
              if (t.code) taxRateMap[String(t.code)] = rateVal;
              if (t.name) taxRateMap[String(t.name).toLowerCase()] = rateVal;
            }
          });

          const mappedTaxes: QuotationTaxOption[] = rawTaxes
            .map((t) => {
              const rateVal = t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate)) ? Number(t.rate) : 0;
              const nameVal = extractSafeString((t.name || t.code) as StringOrRecord, `GST ${rateVal}%`);
              const id = String(t.id || t.code || nameVal);
              const label = nameVal.toLowerCase().includes("gst")
                ? (nameVal.includes("%") ? nameVal : `${nameVal} (${rateVal}%)`)
                : `${rateVal}% GST (${nameVal})`;
              return { id, name: nameVal, rate: rateVal, label };
            })
            .sort((a, b) => b.rate - a.rate);

          if (mappedTaxes.length > 0) {
            setTaxOptions(mappedTaxes);
          }
        }
        taxRateMapRef.current = taxRateMap;

        if (paymentModesRes.status === "fulfilled" && Array.isArray(paymentModesRes.value)) {
          const rawModes = paymentModesRes.value;
          const mappedModes: BillingPaymentMode[] = rawModes
            .filter((r) => Boolean(r.name || r.code))
            .map((r) => ({
              id: String(r.id || r.code || r.name),
              name: extractSafeString((r.name || r.code) as StringOrRecord, "Payment Mode"),
              code: extractSafeString(r.code as StringOrRecord, "") || undefined,
              isDefault: Boolean(r.isDefault),
            }));

          if (mappedModes.length > 0) {
            setPaymentModes(mappedModes);
          }
        }

        if (categoriesRes.status === "fulfilled" && Array.isArray(categoriesRes.value)) {
          setProductCategoryOptions(
            categoriesRes.value
              .filter((r) => r && r.id && r.name)
              .map((r) => ({ id: String(r.id), name: String(r.name) }))
          );
        }

        if (warrantiesRes.status === "fulfilled" && Array.isArray(warrantiesRes.value)) {
          const opts = warrantiesRes.value;
          setWarrantyOptions(opts);
          setRegisteredProducts((prev) =>
            prev.map((prod) => {
              if (!prod.productId && !prod.productName) return prod;
              const matched = resolveServiceTimeline(prod.warrantyMonths, prod.warrantyName, opts);
              if (matched && (!prod.serviceTimeline || prod.serviceTimeline !== matched)) {
                return {
                  ...prod,
                  serviceTimeline: matched,
                  warrantyMonths: prod.warrantyMonths ?? resolveMonthsFromTimeline(matched, opts),
                };
              }
              return prod;
            })
          );
        }

        if (staffRes.status === "fulfilled" && Array.isArray(staffRes.value)) {
          setStaffOptions(staffRes.value.filter((s) => !s.staffType || s.staffType === "Field Agent"));
        }
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        console.error("Failed to load options", errorMsg);
      } finally {
        if (isMounted) setLoadingMasters(false);
      }
    }
    loadMasters();
    return () => {
      isMounted = false;
    };
  }, []);

  // Form Fields - Step 2: Line Items & Financial Configuration
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Included");

  const handleToggleGstOption = (newOption: "Included" | "Excluded") => {
    setGstOption(newOption);
    setItems((prev) => prev.map((row) => calculateRowWithUpdates(row, {}, newOption)));
  };

  const [supplyType] = useState<"intra" | "inter">("intra");
  const [extraDiscountType, setExtraDiscountType] = useState<"amount" | "percent">("amount");
  const [extraDiscountValue, setExtraDiscountValue] = useState<number>(0);
  // Final Bill Breakdown financial states (with % / ₹ segmented toggle switch)
  const [billDiscountType, setBillDiscountType] = useState<"percent" | "amount">(() =>
    getDraftValue<"percent" | "amount">("billDiscountType", "amount")
  );
  const [billDiscountValue, setBillDiscountValue] = useState<number>(() =>
    getDraftValue("billDiscountValue", getDraftValue("discountPct", 0))
  );
  const [otherCharges, setOtherCharges] = useState<number | "">(() =>
    getDraftValue("otherCharges", 0)
  );
  const [terms, setTerms] = useState(
    "1. Tax Invoice will be generated upon delivery/completion of services.\n2. Interest at 18% per annum will be charged on delayed payments.\n3. Manufacturer warranties apply directly as per standard terms."
  );

  // Payment Processing states (aligned with Create Sales Invoice page)
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [payMethod, setPayMethod] = useState("");
  const activePayMethod =
    payMethod ||
    paymentModes.find((m) => m.isDefault)?.name ||
    paymentModes[0]?.name ||
    "";
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [appliedPayments, setAppliedPayments] = useState<AppliedPayment[]>(() => {
    return getDraftValue<AppliedPayment[]>("appliedPayments", []);
  });

  // Remarks & Notes state
  const [notes, setNotes] = useState(
    getDraftValue("notes", "")
  );

  // Attachment upload states
  const { branding } = useCompanyBranding();
  const [createdInvoiceNumber, setCreatedInvoiceNumber] = useState("");
  const [createdInvoiceRecordId, setCreatedInvoiceRecordId] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [invoiceFile, setInvoiceFile] = useState<UploadedAttachmentState | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addPayment = () => {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }
    const methodToApply = activePayMethod || "Cash Payment";
    setAppliedPayments((prev) => [...prev, { method: methodToApply, amount: amt }]);
    setPayAmount("");
    toast.success(`₹${amt.toLocaleString("en-IN")} (${methodToApply}) added.`);
  };

  const removePayment = (idx: number) => {
    setAppliedPayments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (file: File) => {
    try {
      const uploaded = await uploadSingleMediaDocument("customer_product_attachment", file, {
        category: "Dispatch / Challan",
      });
      if (invoiceFile?.mediaId) {
        await removeMediaAttachmentSafe(invoiceFile.mediaId);
      }
      setInvoiceFile(uploaded);
      toast.success(`File "${uploaded.name}" uploaded successfully.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload attachment.");
    }
  };

  const handleRemoveFile = () => {
    if (invoiceFile) {
      const prevId = invoiceFile.mediaId;
      setInvoiceFile(null);
      void removeMediaAttachmentSafe(prevId);
      toast.info("Invoice attachment file removed.");
    }
  };

  const handleReplaceFile = () => {
    fileInputRef.current?.click();
  };

  const [items, setItems] = useState<ItemRow[]>([]);

  const handleUpdateItem = useCallback(
    (index: number, updates: Partial<ItemRow>) => {
      setItems((prev) => {
        const copy = [...prev];
        const target = copy[index];
        if (!target) return prev;

        if (updates.productId && updates.productId !== target.productId) {
          const found = products.find((p) => p.id === updates.productId);
          if (found) {
            const calculated = calculateRowFromProduct(
              found,
              updates.quantity ?? target.quantity,
              updates.hsn ?? found.hsn,
              gstOption,
              found.gstRate
            );
            copy[index] = { ...calculated, ...updates };
            return copy;
          }
        } else if (updates.product && updates.product !== target.product && !updates.productId) {
          const found = products.find(
            (p) => p.name.toLowerCase() === updates.product?.toLowerCase()
          );
          if (found) {
            const calculated = calculateRowFromProduct(
              found,
              updates.quantity ?? target.quantity,
              updates.hsn ?? found.hsn,
              gstOption,
              found.gstRate
            );
            copy[index] = { ...calculated, ...updates };
            return copy;
          }
        }

        copy[index] = calculateRowWithUpdates(target, updates, gstOption);
        return copy;
      });
    },
    [products, gstOption]
  );

  // Summary Calculations with Multi-Tax Slabs & Intra/Inter-state support
  const calculations = useMemo(() => {
    const totalGrossMrp = items.reduce((sum, item) => sum + item.quantity * item.mrp, 0);
    const totalItemsOfferSubtotal = items.reduce((sum, item) => sum + item.quantity * item.offerPrice, 0);
    const totalItemDiscounts = items.reduce(
      (sum, item) => sum + item.quantity * Math.max(0, item.mrp - item.offerPrice),
      0
    );

    const grossProductTotal = items.reduce((sum, item) => sum + (item.total || 0), 0);
    const grossSubtotalExcl = items.reduce((sum, item) => sum + (item.taxableAmount || 0), 0);
    const discountBase = gstOption === "Included" ? grossProductTotal : grossSubtotalExcl;

    let extraDiscountAmount = 0;
    if (extraDiscountValue > 0) {
      extraDiscountAmount =
        extraDiscountType === "percent"
          ? Math.round((discountBase * Math.min(100, extraDiscountValue)) / 100)
          : Math.min(discountBase, extraDiscountValue);
    }

    const availableBase = Math.max(0, discountBase - extraDiscountAmount);
    let billDiscountAmount = 0;
    let effectiveDiscountPct = 0;

    if (billDiscountType === "percent") {
      const safePct = Math.min(100, Math.max(0, Number(billDiscountValue) || 0));
      effectiveDiscountPct = safePct;
      billDiscountAmount = safePct > 0 ? Math.round((availableBase * safePct) / 100) : 0;
    } else {
      const safeAmt = Math.max(0, Number(billDiscountValue) || 0);
      billDiscountAmount = Math.min(availableBase, safeAmt);
      effectiveDiscountPct =
        availableBase > 0 ? Math.round((billDiscountAmount / availableBase) * 100) : 0;
    }

    const totalDiscounts = extraDiscountAmount + billDiscountAmount;
    const netProductValue = Math.max(0, discountBase - totalDiscounts);
    const discountRatio = discountBase > 0 ? netProductValue / discountBase : 1;

    const slabMap: Record<number, { taxableValue: number; taxAmount: number }> = {};
    items.forEach((item) => {
      const rate = item.gstRate !== undefined ? Math.max(0, item.gstRate) : 0;
      if (!slabMap[rate]) {
        slabMap[rate] = { taxableValue: 0, taxAmount: 0 };
      }
      if (gstOption === "Included") {
        const itemNetTotal = (item.total || 0) * discountRatio;
        const itemTaxable = rate > 0 ? itemNetTotal / (1 + rate / 100) : itemNetTotal;
        const itemTax = itemNetTotal - itemTaxable;
        slabMap[rate].taxableValue += itemTaxable;
        slabMap[rate].taxAmount += itemTax;
      } else {
        const itemTaxable = (item.taxableAmount || 0) * discountRatio;
        const itemTax = (itemTaxable * rate) / 100;
        slabMap[rate].taxableValue += itemTaxable;
        slabMap[rate].taxAmount += itemTax;
      }
    });

    const isIntraState = supplyType === "intra";
    const slabBreakdown: TaxSlabSummary[] = Object.keys(slabMap)
      .map(Number)
      .sort((a, b) => b - a)
      .map((rate) => {
        const adjustedBase = Math.round(slabMap[rate].taxableValue);
        const slabTax = Math.round(slabMap[rate].taxAmount);
        const cgst = isIntraState ? Math.floor(slabTax / 2) : 0;
        const sgst = isIntraState ? slabTax - cgst : 0;
        const igst = isIntraState ? 0 : slabTax;

        return {
          rate,
          taxableValue: adjustedBase,
          taxAmount: slabTax,
          cgst,
          sgst,
          igst,
        };
      });

    const netTaxableSubtotal = slabBreakdown.reduce((sum, s) => sum + s.taxableValue, 0);
    const totalTax = slabBreakdown.reduce((sum, s) => sum + s.taxAmount, 0);
    const totalCgst = slabBreakdown.reduce((sum, s) => sum + s.cgst, 0);
    const totalSgst = slabBreakdown.reduce((sum, s) => sum + s.sgst, 0);
    const totalIgst = slabBreakdown.reduce((sum, s) => sum + s.igst, 0);

    const exchangeTradeInAmount =
      isExchangeOpen && exchangeName.trim() && Number(offerPrice) > 0
        ? Number(offerPrice)
        : 0;

    const otherAmt = Number(otherCharges) || 0;
    const rawGrandTotal = gstOption === "Included"
      ? netProductValue + otherAmt
      : netTaxableSubtotal + totalTax + otherAmt;
    const postExchangeTotal = Math.max(0, rawGrandTotal - exchangeTradeInAmount);
    const finalRoundedGrandTotal = Math.round(postExchangeTotal);
    const roundOff = Math.round((finalRoundedGrandTotal - postExchangeTotal) * 100) / 100;

    return {
      totalGrossMrp,
      discountBase,
      netProductValue,
      totalItemsOfferSubtotal,
      totalItemDiscounts,
      extraDiscountAmount,
      billDiscountAmount,
      billDiscountType,
      billDiscountValue,
      exchangeTradeInAmount,
      discountPct: effectiveDiscountPct,
      otherAmt,
      netTaxableSubtotal,
      slabBreakdown,
      totalTax,
      totalCgst,
      totalSgst,
      totalIgst,
      roundOff,
      grandTotal: finalRoundedGrandTotal,
    };
  }, [items, extraDiscountValue, extraDiscountType, billDiscountType, billDiscountValue, otherCharges, supplyType, gstOption, isExchangeOpen, exchangeName, offerPrice]);

  const grandTotal = calculations.grandTotal;
  const [useAdvanceBalance, setUseAdvanceBalance] = useState(false);
  const [advanceAppliedAmount, setAdvanceAppliedAmount] = useState(0);
  const totalPaid = useMemo(
    () => appliedPayments.reduce((s, p) => s + p.amount, 0),
    [appliedPayments]
  );
  const duePayment = Math.max(
    0,
    calculations.grandTotal - totalPaid - (useAdvanceBalance ? advanceAppliedAmount : 0)
  );
  const [isDueModalOpen, setIsDueModalOpen] = useState(false);

  // Handle step transitions
  const handleMoveToBilling = (e: React.FormEvent) => {
    e.preventDefault();
    for (let i = 0; i < registeredProducts.length; i++) {
      const p = registeredProducts[i];
      if (!p.productId || !p.productName.trim()) {
        toast.error(`Product #${i + 1} selection is required`);
        return;
      }
      if (!p.serialNo.trim()) {
        toast.error(`Product #${i + 1} Serial/Model No. is required`);
        return;
      }
      if (!p.purchaseDate) {
        toast.error(`Product #${i + 1} Date of Purchase is required`);
        return;
      }

      // Strict stock validation: block transition if product is out of stock in Inventory
      if (isItemOutOfStock(p.product?.stock, p.product?.negativeStockAllowed)) {
        toast.error(
          `Product #${i + 1} ("${p.productName}") is Out of Stock in Inventory (${p.product?.stock ?? 0} available). Please replenish stock before billing.`
        );
        return;
      }
    }

    // Populate billing items from registeredProducts
    const mappedItems: ItemRow[] = registeredProducts.map((p) => {
      const found = products.find(
        (pr) => (p.productId && pr.id === p.productId) || pr.name.toLowerCase() === p.productName.toLowerCase()
      );
      const mrp = Number(p.mrp || p.price || found?.mrp || found?.price || found?.sellPrice || 0);
      const gstRate = found?.gstRate ?? p.product?.gstRate ?? 18;
      return calculateRow(
        {
          productId: found?.id || p.productId,
          product: p.productName,
          hsn: found?.hsn || p.product?.hsn || "8421",
          quantity: 1,
          mrp,
          offerPrice: mrp,
          discountType: "amount",
          discountValue: 0,
          gstRate,
        },
        gstOption
      );
    });

    if (mappedItems.length > 0) {
      setItems(mappedItems);
    }

    // Advance to Step 2
    setActiveStep(2);
    toast.info("Moved to Billing Step");
  };

  // Save existing product directly (bypassing billing/invoice)
  const handleSaveExistingProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim()) {
      toast.error("Brand is required");
      return;
    }
    if (!modelName.trim()) {
      toast.error("Product / Model Name is required");
      return;
    }
    if (!existingCategoryId) {
      toast.error("Product Category is required");
      return;
    }

    const parsedInterval =
      existingServiceIntervalMonths && existingServiceIntervalMonths !== "none"
        ? Number(existingServiceIntervalMonths)
        : null;

    try {
      setIsSubmitting(true);
      await customerProductService.create({
        customerId: customer.id,
        productType: "existing",
        categoryId: existingCategoryId || null,
        brand: brand.trim(),
        modelName: modelName.trim(),
        productName: `${brand.trim()} ${modelName.trim()}`,
        purchaseYear: purchaseYear || "2024",
        purchaseDate: `${purchaseYear || "2024"}-01-01`,
        serialNumber: existingSerialNo.trim() || undefined,
        serviceIntervalMonths: parsedInterval && parsedInterval > 0 ? parsedInterval : null,
        firstServiceDate: existingNextServiceDate || null,
        notes: existingRemark.trim() || undefined,
        registrationStatus: "Completed",
        installationStatus: "Not Required",
        installationRequired: false,
        status: "Completed",
      });

      const intervalLabel =
        parsedInterval && parsedInterval > 0 ? `Every ${parsedInterval} Months` : "Not Configured";

      const newProduct = {
        name: `${brand} ${modelName}`,
        qty: 1,
        purchase: `${purchaseYear}-01-01`,
        warranty: "Paid Service",
        amc: "No",
        serialNo: existingSerialNo,
        warrantyCode: "—",
        warrantyTimeline: "No Warranty",
        serviceTimeline: intervalLabel,
        warrantyStartDate: "—",
        warrantyEndDate: "—",
        firstServiceDate: existingNextServiceDate || "—",
        additionalRemark: existingRemark,
        installationDate: "—",
        timeSlot: "—",
        serviceAgent: "—",
        serviceNote: "—",
        exchangeName: "",
        offerPrice: "",
      };

      // Keep local backward compatibility
      const savedProducts = localStorage.getItem(`products_${customer.id}`);
      const productsList = savedProducts ? JSON.parse(savedProducts) : [];
      productsList.unshift(newProduct);
      localStorage.setItem(`products_${customer.id}`, JSON.stringify(productsList));

      // Update localStorage timeline
      const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
      const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];

      const newTimelineItem = {
        iconName: "Package",
        tone: "success",
        title: "Existing Product Registered",
        desc: `Registered existing product ${brand} ${modelName} (S/N: ${existingSerialNo || "—"}).`,
        time: "Just now",
      };
      timelineList.unshift(newTimelineItem);
      localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));

      // Clear draft
      localStorage.removeItem(`draft_product_${customer.id}`);

      toast.success(`Product ${brand} ${modelName} saved successfully to database!`);
      router.navigate({ to: "/customers/$id", params: { id: customer.id } });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to register product: ${errorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Draft handlers
  const handleSaveDraft = () => {
    const draft = {
      activeTab,
      registeredProducts,
      installationDetails,
      isExchangeOpen,
      exchangeName,
      offerPrice,
      brand,
      modelName,
      purchaseYear,
      existingSerialNo,
      existingServiceIntervalMonths,
      existingNextServiceDate,
      existingRemark,
      notes,
      appliedPayments,
      billDiscountType,
      billDiscountValue,
      discountPct: calculations.discountPct,
      otherCharges,
    };
    localStorage.setItem(`draft_product_${customer.id}`, JSON.stringify(draft));
    toast.success("Draft saved successfully!");
    router.navigate({ to: "/customers/$id", params: { id: customer.id } });
  };

  useEffect(() => {
    const saved = localStorage.getItem(`draft_product_${customer.id}`);
    if (saved) {
      toast.info("Loaded previously saved draft information.", {
        action: {
          label: "Clear Draft",
          onClick: () => {
            localStorage.removeItem(`draft_product_${customer.id}`);
            toast.success("Draft cleared. Refresh page to reset fields.");
          }
        }
      });
    }
  }, [customer.id]);



  // Save changes and generate receipt/invoice (Step 3)
  const executeMoveToInvoice = async (dueDetails?: { dueDate?: string; dueNote?: string }) => {
    // Prevent duplicate submissions immediately using synchronous ref guard
    if (isSubmittingRef.current || isCompletedRef.current || isSubmitting) {
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      // 1. Maintain single consistent invoice number for this submission session
      if (!invoiceNumberRef.current) {
        invoiceNumberRef.current = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      }
      const targetInvoiceNo = invoiceNumberRef.current;

      // 2. Build line items summary for invoice
      const itemsSummary = items
        .map((it) => `${it.product} (x${it.quantity}) @ ₹${Number(it.offerPrice || it.mrp || 0).toLocaleString("en-IN")}`)
        .join(", ");

      const notesPayload = JSON.stringify({
        remark: notes?.trim() || "",
        items: itemsSummary || registeredProducts.map((p) => p.productName).join(", "),
        attachmentUrl: invoiceFile?.url || null,
        attachmentName: invoiceFile?.name || null,
      });

      const attributedReferralProduct = registeredProducts.find(
        (p) => p.sourceType === "referral" && p.referralId
      );
      const profileReferralId = !clearProfileReferral
        ? (customer?.referralId || null)
        : null;
      const profileReferralName = !clearProfileReferral
        ? (customer?.referralName || null)
        : null;
      const effectiveReferralId = attributedReferralProduct?.referralId || profileReferralId || null;
      const effectiveReferralName = attributedReferralProduct?.referenceBy || profileReferralName || null;
      const attributedSourceProduct =
        attributedReferralProduct ||
        registeredProducts.find((p) => p.leadSourceId);

      const commissionItemsPayload = items
        .filter((it) => Boolean(it.productId))
        .map((it) => {
          const qty = Math.max(1, Number(it.quantity || 1));
          const unitPrice = Number(it.offerPrice || it.mrp || 0);
          const taxableAmount = Number((unitPrice * qty).toFixed(2));
          const matchedProd = registeredProducts.find(
            (p) => (it.productId && p.productId === it.productId) || p.productName === it.product
          );
          return {
            productId: it.productId || null,
            productName: it.product,
            sku: matchedProd?.sku || matchedProd?.product?.sku || null,
            quantity: qty,
            unitPrice,
            taxableAmount,
            gstAmount: 0,
            totalAmount: taxableAmount,
          };
        });

      // 3. Call backend API to create live Unified Invoice in PostgreSQL
      const invoicePayload: CreateUnifiedInvoiceInput = {
        invoiceNumber: targetInvoiceNo,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        customerAddress: customer.address,
        invoiceCategory: "Product Sale",
        sourceType: "sales_order",
        dueDate: duePayment > 0 ? dueDetails?.dueDate || formatDateISO(new Date(Date.now() + 7 * 86400000)) : undefined,
        dueNote: duePayment > 0 ? dueDetails?.dueNote?.trim() || null : null,
        subtotal: calculations.netTaxableSubtotal || calculations.totalGrossMrp || grandTotal,
        taxAmount: calculations.totalTax || 0,
        discountAmount: (calculations.totalItemDiscounts || 0) + (calculations.billDiscountAmount || 0) + (calculations.extraDiscountAmount || 0),
        exchangeAmount: calculations.exchangeTradeInAmount || 0,
        exchangeDetails: calculations.exchangeTradeInAmount > 0 && exchangeName.trim() ? {
          exchangeProductName: exchangeName.trim(),
          offerPrice: calculations.exchangeTradeInAmount,
          exchangeImageUrl: exchangeImageFile?.url || null,
          status: "Received",
          newProductId: registeredProducts[0]?.productId || null,
        } : null,
        grandTotal: grandTotal,
        ...(useAdvanceBalance && advanceAppliedAmount > 0 ? { advanceAppliedAmount } : {}),
        amountPaid: totalPaid,
        initialPayment: totalPaid,
        paymentMode: activePayMethod || "Cash",
        notes: notesPayload,
        salesSourceType: effectiveReferralId ? "referral" : "lead_source",
        salesLeadSourceId: effectiveReferralId ? null : (attributedSourceProduct?.leadSourceId || null),
        salesReferralId: effectiveReferralId,
        salesSourceName: effectiveReferralName || attributedSourceProduct?.referenceBy || null,
        commissionItems: effectiveReferralId ? commissionItemsPayload : undefined,
      };

      const createdInvoice = await unifiedInvoiceService.createInvoice(invoicePayload);
      if (invoiceFile?.mediaId && isMediaUuid(createdInvoice.id)) {
        await attachMediaIdsSafe(
          "customer_product_attachment",
          createdInvoice.id,
          [invoiceFile.mediaId],
          "dispatch attachment",
        );
      }
      const actualInvoiceNo = createdInvoice.invoiceNumber || createdInvoice.id || targetInvoiceNo;
      setCreatedInvoiceNumber(actualInvoiceNo);
      setCreatedInvoiceRecordId(createdInvoice.id || actualInvoiceNo);

      // 4. Save each registered catalog product to live backend database with real price, quantity, invoiceNumber and image
      await Promise.all(
        registeredProducts.map(async (p, idx) => {
          const linkedInst = installationDetails.find((inst) => inst.productIndex === idx);
          const matchingItem = items.find(
            (it) => (p.productId && it.productId === p.productId) || it.product.toLowerCase() === p.productName.toLowerCase()
          );
          const prodPrice = matchingItem ? matchingItem.offerPrice : (p.price || 0);
          const prodQty = matchingItem ? matchingItem.quantity : 1;

          return customerProductService.create({
            customerId: customer.id,
            productType: "catalog",
            productId: p.productId || undefined,
            categoryId: p.categoryId || null,
            productName: p.productName || "Registered Device",
            brand: p.brand || p.product?.brand || undefined,
            modelName: p.modelName || p.product?.modelNumber || undefined,
            sku: p.sku || p.product?.sku || p.serialNo || undefined,
            price: prodPrice,
            quantity: prodQty,
            invoiceNumber: actualInvoiceNo,
            imageUrl: p.image || p.product?.imageUrl || p.product?.image || undefined,
            serialNumber: p.serialNo || undefined,
            purchaseDate: p.purchaseDate,
            sourceType: p.sourceType || "lead_source",
            leadSourceId: p.sourceType === "lead_source" ? (p.leadSourceId || null) : null,
            referralId: p.sourceType === "referral" ? (p.referralId || null) : null,
            referenceBy: p.referenceBy,
            warrantyCode: p.serviceTimeline === "None" ? undefined : (p.warrantyCode || undefined),
            warrantyTimeline: p.serviceTimeline === "None" ? "None" : (p.serviceTimeline || "None"),
            warrantyStartDate: p.serviceTimeline === "None" ? undefined : (p.warrantyStartDate || undefined),
            warrantyEndDate: p.serviceTimeline === "None" ? undefined : (p.warrantyEndDate || undefined),
            firstServiceDate: p.serviceTimeline === "None" ? undefined : (p.firstServiceDate || undefined),
            notes: p.additionalRemark,
            installationRequired: Boolean(linkedInst?.installationDate || linkedInst?.serviceAgentId),
            installationDate: linkedInst?.installationDate,
            installationTimeSlot: linkedInst?.timeSlot,
            installationTechnicianId: linkedInst?.serviceAgentId || undefined,
            installationTechnicianName: linkedInst?.serviceAgent && linkedInst.serviceAgent !== "Unassigned" ? linkedInst.serviceAgent : undefined,
            installationNote: linkedInst?.serviceNote,
            installationStatus: (linkedInst?.installationDate || linkedInst?.serviceAgentId) ? "Pending" : "Not Required",
            registrationStatus: "Completed",
            status: "Completed",
          });
        })
      );

      // Save multiple products to localStorage for local state
      const newProductsToSave = registeredProducts.map((p, idx) => {
        const linkedInst = installationDetails.find((inst) => inst.productIndex === idx) || {
          installationDate: "—",
          timeSlot: "—",
          serviceAgent: "—",
          serviceNote: "—",
        };

        const isNone = p.serviceTimeline === "None" || !p.serviceTimeline;
        return {
          name: p.productName,
          qty: 1,
          purchase: p.purchaseDate,
          warranty: isNone ? "Expired" : "Active",
          amc: "No",
          serialNo: p.serialNo,
          warrantyCode: isNone ? "—" : (p.warrantyCode || "—"),
          warrantyStartDate: isNone ? "—" : (p.warrantyStartDate || "—"),
          warrantyEndDate: isNone ? "—" : (p.warrantyEndDate || "—"),
          firstServiceDate: isNone ? "—" : (p.firstServiceDate || "—"),
          additionalRemark: p.additionalRemark,
          installationDate: linkedInst.installationDate || "—",
          timeSlot: linkedInst.timeSlot || "—",
          serviceAgent: linkedInst.serviceAgent || "—",
          serviceNote: linkedInst.serviceNote || "—",
          exchangeName: idx === 0 && isExchangeOpen ? exchangeName : "",
          offerPrice: idx === 0 && isExchangeOpen ? offerPrice : "",
          exchangeImageUrl: idx === 0 && isExchangeOpen ? (exchangeImageFile?.url || null) : null,
        };
      });

      // Update localStorage products list
      const savedProducts = localStorage.getItem(`products_${customer.id}`);
      const productsList = savedProducts ? JSON.parse(savedProducts) : [];
      productsList.unshift(...newProductsToSave);
      localStorage.setItem(`products_${customer.id}`, JSON.stringify(productsList));

      // Clean up local invoice drafts so live API takes precedence
      localStorage.removeItem(`invoices_${customer.id}`);

      // Update localStorage timeline
      const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
      const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];

      const prodNames = registeredProducts.map((p) => p.productName).join(", ");
      const newTimelineItem = {
        iconName: "Package",
        tone: "success",
        title: `${registeredProducts.length} Products Registered & Billed`,
        desc: `Registered: ${prodNames}. Created ${actualInvoiceNo} for ₹${grandTotal.toLocaleString("en-IN")}. Paid: ₹${totalPaid.toLocaleString("en-IN")}, Due: ₹${duePayment.toLocaleString("en-IN")}.`,
        time: "Just now",
      };
      timelineList.unshift(newTimelineItem);
      localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));

      // Invalidate options & inventory cache so stock updates reflect immediately across the app
      mastersService.clearOptionsCache();

      // Successfully completed: permanently lock submission for this form to prevent duplicate creation
      isCompletedRef.current = true;
      localStorage.removeItem(`draft_product_${customer.id}`);
      setActiveStep(3);
      toast.success(`Invoice ${actualInvoiceNo} generated and products registered successfully!`);
    } catch (err: unknown) {
      // Re-enable button ONLY if the request fails
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      const errorMsg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to register products: ${errorMsg}`);
    } finally {
      if (!isCompletedRef.current) {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton fallbackTo={`/customers/${customer.id}`} />
          <span className="font-bold tracking-tight">
            {activeStep === 1 && "Add Product"}
            {activeStep === 2 && "Product Billing"}
            {activeStep === 3 && "Invoice & Summary"}
          </span>
        </div>
      }
      actions={
        activeStep === 1 ? (
          <div className="inline-flex rounded-lg border bg-muted p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab("register")}
              className={cn(
                "rounded-md px-3.5 py-1.5 transition-all cursor-pointer",
                activeTab === "register"
                  ? "bg-card text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Register New Product
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("existing")}
              className={cn(
                "rounded-md px-3.5 py-1.5 transition-all cursor-pointer",
                activeTab === "existing"
                  ? "bg-card text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Existing Product
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-5 pb-28">

        {/* Customer Profile Banner */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-none">{customer.name}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded">
                  ID: {(customer as { code?: string | null }).code || customer.id.slice(0, 8).toUpperCase()}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {customer.city}, India
                </span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Account Status</div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-success">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
              ● New Customer
            </div>
          </div>
        </div>

        {/* Stepper progress bar */}
        {!(activeStep === 1 && activeTab === "existing") && (
          <div className="flex items-center justify-center py-4 w-full max-w-2xl mx-auto">
            <div className="relative flex items-center justify-between w-full">
              
              {/* Step 1: Register */}
              <div className="flex flex-col items-center z-10">
                <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  activeStep > 1 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-primary text-primary-foreground shadow-md"
                }`}>
                  {activeStep > 1 ? <Check className="h-5 w-5 stroke-[2.5]" /> : "1"}
                </div>
                <span className={`mt-2 text-xs font-semibold ${activeStep >= 1 ? "text-primary" : "text-muted-foreground"}`}>Register</span>
              </div>

              {/* Line 1 -> 2 */}
              <div className={`absolute top-[18px] left-[15%] right-[50%] h-[3px] transition-colors duration-300 ${
                activeStep >= 2 ? "bg-primary" : "bg-border"
              }`} />

              {/* Step 2: Billing */}
              <div className="flex flex-col items-center z-10">
                <div className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all ${
                  activeStep > 2 
                    ? "bg-primary border-primary text-primary-foreground" 
                    : activeStep === 2
                      ? "border-primary bg-card text-primary font-bold shadow-sm"
                      : "border-muted bg-card text-muted-foreground font-semibold"
                }`}>
                  {activeStep > 2 ? <Check className="h-4 w-4 stroke-[2.5]" /> : "2"}
                </div>
                <span className={`mt-2 text-xs font-semibold ${activeStep >= 2 ? "text-primary" : "text-muted-foreground"}`}>Billing</span>
              </div>

              {/* Line 2 -> 3 */}
              <div className={`absolute top-[18px] left-[50%] right-[15%] h-[2px] transition-colors duration-300 ${
                activeStep >= 3 ? "bg-primary" : "bg-border"
              }`} />

              {/* Step 3: Invoice */}
              <div className="flex flex-col items-center z-10">
                <div className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all ${
                  activeStep === 3
                    ? "bg-primary border-primary text-primary-foreground font-bold shadow-md"
                    : "border-muted bg-card text-muted-foreground font-semibold"
                }`}>
                  3
                </div>
                <span className={`mt-2 text-xs font-semibold ${activeStep === 3 ? "text-primary" : "text-muted-foreground"}`}>Invoice</span>
              </div>

            </div>
          </div>
        )}

        {/* STEP 1: Product Registration Form */}
        {activeStep === 1 && (
          <form
            onSubmit={activeTab === "register" ? handleMoveToBilling : handleSaveExistingProduct}
            className="space-y-6"
          >

            {activeTab === "register" ? (
              <>
                {/* Section 1: Product Registration */}
                <div className="space-y-4">
                  {registeredProducts.map((prod, index) => (
                    <Card key={index} className="overflow-hidden border border-border shadow-sm">
                      <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-foreground">
                          <ClipboardList className="h-5 w-5 text-primary" />
                          Product Registration {registeredProducts.length > 1 && `#${index + 1}`}
                        </div>
                        <div className="flex items-center gap-2">
                          {registeredProducts.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveProduct(index)}
                              className="text-destructive hover:bg-destructive/10 h-7 px-2 font-semibold text-xs cursor-pointer"
                            >
                              Delete Product
                            </Button>
                          )}
                          <span className="text-xs text-muted-foreground">* Mandatory</span>
                        </div>
                      </div>
                      
                      <CardContent className="p-6 grid gap-6 sm:grid-cols-2">
                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Select Product</label>
                          <ProductSelectCombobox
                            value={prod.productId}
                            valueName={prod.productName}
                            context="sales"
                            onlyProducts={true}
                            taxRateMap={taxRateMapRef.current}
                            placeholder="Select product from catalog..."
                            searchPlaceholder="Search product by name, SKU, or category..."
                            allowClear={true}
                            showPrice={true}
                            showCode={true}
                            showCategory={true}
                            className="w-full text-xs font-semibold bg-background h-10 shadow-2xs"
                            onClear={() => {
                              const updated = [...registeredProducts];
                              updated[index] = {
                                ...updated[index],
                                productId: "",
                                productName: "",
                                categoryId: null,
                                categoryName: null,
                                warrantyMonths: null,
                                warrantyName: null,
                                serviceTimeline: "",
                                warrantyStartDate: "",
                                warrantyEndDate: "",
                              };
                              setRegisteredProducts(updated);
                            }}
                            onSelect={(selectedProd) => {
                              const updated = [...registeredProducts];
                              const current = updated[index];
                              if (!current) return;

                              // Keep selected product in local cache for billing calculations
                              setProducts((prev) => {
                                if (prev.some((p) => p.id === selectedProd.id)) return prev;
                                return [...prev, selectedProd];
                              });

                              const startDate = current.purchaseDate || current.warrantyStartDate || formatDateISO(new Date());
                              const months =
                                selectedProd.warrantyMonths !== undefined && selectedProd.warrantyMonths !== null
                                  ? Number(selectedProd.warrantyMonths)
                                  : null;
                              const warrantyName = selectedProd.warrantyName || null;
                              const timeline = resolveServiceTimeline(months, warrantyName, warrantyOptions);
                              const resolvedMonths = months ?? resolveMonthsFromTimeline(timeline, warrantyOptions);
                              const endDate = calculateWarrantyEndDate(startDate, resolvedMonths);

                              const prodImg = selectedProd.imageUrl || selectedProd.image || selectedProd.photo || null;
                              const rawCat = String(selectedProd.categoryName || selectedProd.category || "").trim();
                              const isGenericTypeLabel =
                                rawCat.toLowerCase() === "product" || rawCat.toLowerCase() === "spare part";
                              const cleanCatName = isGenericTypeLabel ? "" : rawCat;
                              const matchedCat = productCategoryOptions.find(
                                (c) =>
                                  (selectedProd.categoryId && c.id === selectedProd.categoryId) ||
                                  (cleanCatName && c.name.trim().toLowerCase() === cleanCatName.toLowerCase())
                              );

                              updated[index] = {
                                ...current,
                                productId: selectedProd.id,
                                productName: selectedProd.name,
                                categoryId: selectedProd.categoryId || matchedCat?.id || null,
                                categoryName: selectedProd.categoryName || matchedCat?.name || cleanCatName || null,
                                brand: selectedProd.brand || null,
                                modelName: selectedProd.modelNumber || selectedProd.modelName || null,
                                sku: selectedProd.sku || selectedProd.code || null,
                                price: Number(selectedProd.sellPrice || selectedProd.price || selectedProd.mrp || 0),
                                mrp: Number(selectedProd.mrp || selectedProd.price || selectedProd.sellPrice || 0),
                                image: current.image || prodImg,
                                warrantyMonths: resolvedMonths,
                                warrantyName: warrantyName,
                                warrantyCode: (timeline === "None" ? "" : (warrantyOptions.find((w) => (w.id && (w.id === selectedProd.warrantyId || w.id === selectedProd.warrantyCode)) || (w.code && (w.code === selectedProd.warrantyCode || w.code === selectedProd.warrantyId)) || (w.name && (w.name === warrantyName || w.name === timeline)))?.code || selectedProd.warrantyCode || "")),
                                serviceTimeline: timeline,
                                warrantyStartDate: startDate,
                                warrantyEndDate: endDate || current.warrantyEndDate,
                                product: selectedProd,
                              };
                              setRegisteredProducts(updated);
                            }}
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Product Category</label>
                          <Input
                            value={
                              prod.categoryName ||
                              prod.product?.categoryName ||
                              (prod.product?.category &&
                              prod.product.category.trim().toLowerCase() !== "product" &&
                              prod.product.category.trim().toLowerCase() !== "spare part"
                                ? prod.product.category
                                : "") ||
                              (prod.productId ? "Uncategorized" : "")
                            }
                            placeholder="Auto-filled from selected product"
                            readOnly
                            disabled
                            className="h-10 text-xs font-semibold bg-primary/5 border-primary/30 text-primary disabled:opacity-100 disabled:cursor-default"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-sm font-semibold text-foreground">Unit Serial/Model No.</label>
                            <button
                              type="button"
                              disabled={generatingSerialKey === `cat-${index}`}
                              onClick={async () => {
                                const code = await generateUniqueSerialCode(
                                  `cat-${index}`,
                                  prod.sku || prod.productName
                                );
                                const updated = [...registeredProducts];
                                updated[index] = { ...updated[index], serialNo: code };
                                setRegisteredProducts(updated);
                                toast.success(`Generated unique serial: ${code}`);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 disabled:opacity-50 cursor-pointer"
                            >
                              {generatingSerialKey === `cat-${index}` ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Wand2 className="h-3 w-3" />
                              )}
                              Generate Unique
                            </button>
                          </div>
                          <Input
                            placeholder="Serial No. or Identification No or Model No."
                            value={prod.serialNo}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], serialNo: e.target.value };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background font-mono"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Date of Purchase</label>
                          <Input
                            type="date"
                            value={prod.purchaseDate}
                            onChange={(e) => {
                              const newPurchaseDate = e.target.value;
                              const updated = [...registeredProducts];
                              const current = updated[index];
                              const isNone = current.serviceTimeline === "None" || !current.serviceTimeline;
                              const months = isNone ? 0 : (current.warrantyMonths ?? resolveMonthsFromTimeline(current.serviceTimeline, warrantyOptions));
                              const newEndDate = isNone ? "" : calculateWarrantyEndDate(newPurchaseDate, months);

                              updated[index] = {
                                ...current,
                                purchaseDate: newPurchaseDate,
                                warrantyStartDate: isNone ? "" : newPurchaseDate,
                                warrantyEndDate: isNone ? "" : (newEndDate || current.warrantyEndDate),
                              };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Reference by</label>
                          <CombinedLeadSourceSelect
                            sourceType={prod.sourceType || "lead_source"}
                            leadSourceId={prod.leadSourceId || null}
                            referralId={prod.referralId || null}
                            fallbackLabel={prod.referenceBy || null}
                            allowClear
                            clearLabel="None"
                            onChange={(sel) => {
                              const updated = [...registeredProducts];
                              updated[index] = {
                                ...updated[index],
                                sourceType: sel.sourceType,
                                leadSourceId: sel.leadSourceId,
                                referralId: sel.referralId,
                                referenceBy: sel.label,
                              };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Warranty Code</label>
                          <Input
                            placeholder="MDL-2024-K"
                            value={prod.warrantyCode}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], warrantyCode: e.target.value };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background"
                          />
                        </div>

                        {/* Warranty Timeline (Template) */}
                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Warranty Timeline</label>
                          <Select 
                            value={prod.serviceTimeline || (prod.warrantyMonths === 0 ? "None" : "")} 
                            onValueChange={(val) => {
                              const updated = [...registeredProducts];
                              const current = updated[index];
                              const isNone = val === "None" || !val;
                              const matchedOption = !isNone && warrantyOptions ? warrantyOptions.find((w) => String(w.name || w.duration || w.id) === val) : null;
                              const months = isNone ? 0 : (matchedOption ? resolveMonthsFromTimeline(matchedOption.duration || matchedOption.name || "", warrantyOptions) : resolveMonthsFromTimeline(val, warrantyOptions));

                              if (isNone) {
                                updated[index] = {
                                  ...current,
                                  serviceTimeline: "None",
                                  warrantyCode: "",
                                  warrantyMonths: 0,
                                  warrantyStartDate: "",
                                  warrantyEndDate: "",
                                };
                              } else {
                                const startDate = current.warrantyStartDate || current.purchaseDate || formatDateISO(new Date());
                                const newEndDate = calculateWarrantyEndDate(startDate, months);

                                updated[index] = {
                                  ...current,
                                  serviceTimeline: matchedOption?.name || val,
                                  warrantyCode: matchedOption?.code || current.warrantyCode,
                                  warrantyMonths: months,
                                  warrantyStartDate: startDate,
                                  warrantyEndDate: newEndDate || "",
                                };
                              }
                              setRegisteredProducts(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select warranty contract year" />
                            </SelectTrigger>
                            <SelectContent>
                              {warrantyOptions.length > 0 ? (
                                <>
                                  {warrantyOptions.map((w) => {
                                    const val = String(w.name || w.duration || w.id || "");
                                    const nameStr = String(w.name || "");
                                    const durStr = String(w.duration || "");
                                    return (
                                      <SelectItem key={String(w.id || val)} value={val}>
                                        {nameStr} {durStr && !nameStr.includes(durStr) ? `(${durStr})` : ""}
                                      </SelectItem>
                                    );
                                  })}
                                  <SelectItem value="None">None</SelectItem>
                                </>
                              ) : (
                               <SelectItem value="None">None</SelectItem>
                              )}
                              {prod.serviceTimeline &&
                                prod.serviceTimeline !== "None" &&
                                !warrantyOptions.some((w) => (w.name || w.duration || String(w.id)) === prod.serviceTimeline) && (
                                  <SelectItem value={prod.serviceTimeline}>
                                    {prod.serviceTimeline}
                                  </SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Warranty Duration (Months) - Editable with 0 for No Warranty */}
                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground flex items-center justify-between">
                            <span>Warranty Duration (Months)</span>
                            <span className="text-xs text-muted-foreground font-normal">Enter 0 for No Warranty</span>
                          </label>
                          <Input
                            type="number"
                            min={0}
                            step={1}
                            placeholder="e.g. 12 (0 = No Warranty)"
                            value={
                              prod.warrantyMonths !== null && prod.warrantyMonths !== undefined
                                ? prod.warrantyMonths
                                : (prod.serviceTimeline === "None" ? 0 : "")
                            }
                            onChange={(e) => {
                              const rawVal = e.target.value;
                              const updated = [...registeredProducts];
                              const current = updated[index];
                              if (rawVal === "") {
                                updated[index] = { ...current, warrantyMonths: null };
                                setRegisteredProducts(updated);
                                return;
                              }
                              const numMonths = Math.max(0, parseInt(rawVal, 10) || 0);
                              if (numMonths === 0) {
                                updated[index] = {
                                  ...current,
                                  warrantyMonths: 0,
                                  serviceTimeline: "None",
                                  warrantyStartDate: "",
                                  warrantyEndDate: "",
                                };
                              } else {
                                let tl = `${numMonths} Months`;
                                if (numMonths % 12 === 0) {
                                  const yrs = numMonths / 12;
                                  tl = `${yrs} Year${yrs > 1 ? "s" : ""}`;
                                }
                                const startDate = current.warrantyStartDate || current.purchaseDate || formatDateISO(new Date());
                                const newEndDate = calculateWarrantyEndDate(startDate, numMonths);
                                updated[index] = {
                                  ...current,
                                  warrantyMonths: numMonths,
                                  serviceTimeline: tl,
                                  warrantyStartDate: startDate,
                                  warrantyEndDate: newEndDate || "",
                                };
                              }
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background font-mono"
                          />
                        </div>

                        {prod.serviceTimeline !== "None" && prod.serviceTimeline !== "" && prod.warrantyMonths !== 0 && (
                          <>
                            <div className="space-y-2">
                              <label className="text-sm font-semibold text-foreground">Warranty Start Date</label>
                              <Input
                                type="date"
                                value={prod.warrantyStartDate}
                                onChange={(e) => {
                                  const newStartDate = e.target.value;
                                  const updated = [...registeredProducts];
                                  const current = updated[index];
                                  const months = current.warrantyMonths ?? resolveMonthsFromTimeline(current.serviceTimeline, warrantyOptions);
                                  const newEndDate = calculateWarrantyEndDate(newStartDate, months);

                                  updated[index] = {
                                    ...current,
                                    warrantyStartDate: newStartDate,
                                    warrantyEndDate: newEndDate || current.warrantyEndDate,
                                  };
                                  setRegisteredProducts(updated);
                                }}
                                className="bg-background"
                              />
                            </div>

                            <div className="space-y-2">
                              <label className="text-sm font-semibold text-foreground">Warranty End Date</label>
                              <Input
                                type="date"
                                value={prod.warrantyEndDate}
                                onChange={(e) => {
                                  const updated = [...registeredProducts];
                                  updated[index] = { ...updated[index], warrantyEndDate: e.target.value };
                                  setRegisteredProducts(updated);
                                }}
                                className="bg-background"
                              />
                            </div>
                          </>
                        )}

                        <div className="sm:col-span-2 space-y-2">
                          <label className="text-sm font-semibold text-foreground">Additional Remark</label>
                          <Textarea
                            placeholder="Enter any additional details or remarks..."
                            value={prod.additionalRemark}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], additionalRemark: e.target.value };
                              setRegisteredProducts(updated);
                            }}
                            rows={2}
                            className="bg-background"
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-2">
                          <label className="text-sm font-semibold text-foreground flex items-center justify-between">
                            <span>Product Photo / Attachment (Optional)</span>
                            {prod.image && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...registeredProducts];
                                  updated[index] = { ...updated[index], image: null };
                                  setRegisteredProducts(updated);
                                }}
                                className="text-xs text-destructive hover:underline cursor-pointer"
                              >
                                Remove Photo
                              </button>
                            )}
                          </label>
                          <div className="flex items-center gap-4">
                            {prod.image ? (
                              <div className="relative h-14 w-14 rounded-md border overflow-hidden shrink-0 bg-muted/20">
                                <img
                                  src={prod.image}
                                  alt={prod.productName}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : null}
                            <Input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="bg-background text-xs cursor-pointer"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    const base64Data = event.target?.result as string;
                                    const updated = [...registeredProducts];
                                    updated[index] = { ...updated[index], image: base64Data };
                                    setRegisteredProducts(updated);
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  
                  {/* "+ Add Another Product" button */}
                  <div className="flex justify-start">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddAnotherProduct}
                      className="gap-1.5 font-semibold text-xs py-1.5 h-9 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Add Another Product
                    </Button>
                  </div>
                </div>

                {/* Section 2: Installation Details */}
                <div className="space-y-4">
                  {installationDetails.map((inst, index) => (
                    <Card key={index} className="overflow-hidden border border-border shadow-sm">
                      <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-foreground">
                          <HardHat className="h-5 w-5 text-primary" />
                          Installation Details {installationDetails.length > 1 && `#${index + 1}`}
                        </div>
                        {installationDetails.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveInstallation(index)}
                            className="text-destructive hover:bg-destructive/10 h-7 px-2 font-semibold text-xs cursor-pointer"
                          >
                            Delete Installation
                          </Button>
                        )}
                      </div>

                      <CardContent className="p-6 grid gap-6 sm:grid-cols-2">
                        {/* Mandatory Select Product Dropdown */}
                        {registeredProducts.length > 1 ? (
                          <div className="sm:col-span-2 space-y-2">
                            <label className="text-sm font-semibold text-foreground">
                              Select Product <span className="text-destructive">*</span>
                            </label>
                            <Select
                              value={String(inst.productIndex)}
                              onValueChange={(val) => {
                                const updated = [...installationDetails];
                                updated[index] = { ...updated[index], productIndex: Number(val) };
                                setInstallationDetails(updated);
                              }}
                            >
                              <SelectTrigger className="bg-background">
                                <SelectValue placeholder="Link installation to a product" />
                              </SelectTrigger>
                              <SelectContent>
                                {registeredProducts.map((p, pIdx) => (
                                  <SelectItem key={pIdx} value={String(pIdx)}>
                                    Product #{pIdx + 1}: {p.productName} (S/N: {p.serialNo || "—"})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : null}

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Installation Date</label>
                          <Input
                            type="date"
                            value={inst.installationDate}
                            onChange={(e) => {
                              const updated = [...installationDetails];
                              updated[index] = { ...updated[index], installationDate: e.target.value };
                              setInstallationDetails(updated);
                            }}
                            className="bg-background"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Time Slot</label>
                          <Select
                            value={inst.timeSlot}
                            onValueChange={(val) => {
                              const updated = [...installationDetails];
                              updated[index] = { ...updated[index], timeSlot: val };
                              setInstallationDetails(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select preferred time slot" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                              <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                              <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Select Service Agent</label>
                          <Select
                            value={inst.serviceAgent}
                            onValueChange={(val) => {
                              const updated = [...installationDetails];
                              const matched = staffOptions.find((s) => s.name === val || s.id === val);
                              updated[index] = {
                                ...updated[index],
                                serviceAgent: val,
                                serviceAgentId: matched?.id || "",
                              };
                              setInstallationDetails(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select technician" />
                            </SelectTrigger>
                            <SelectContent>
                              {staffOptions.length > 0 ? (
                                <>
                                  {staffOptions.map((staff) => (
                                    <SelectItem key={staff.id} value={staff.name}>
                                      {staff.name} {staff.code ? `(${staff.code})` : ""}
                                    </SelectItem>
                                  ))}
                                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                                </>
                              ) : (
                                <>
                                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                                </>
                              )}
                              {inst.serviceAgent &&
                                inst.serviceAgent !== "Unassigned" &&
                                !staffOptions.some((s) => s.name === inst.serviceAgent) && (
                                  <SelectItem value={inst.serviceAgent}>
                                    {inst.serviceAgent}
                                  </SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="sm:col-span-2 space-y-2">
                          <label className="text-sm font-semibold text-foreground">Service Note</label>
                          <Textarea
                            placeholder="Enter installation instructions or special service requirements..."
                            value={inst.serviceNote}
                            onChange={(e) => {
                              const updated = [...installationDetails];
                              updated[index] = { ...updated[index], serviceNote: e.target.value };
                              setInstallationDetails(updated);
                            }}
                            rows={2}
                            className="bg-background"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {/* "+ Add Another Installation" button */}
                  {registeredProducts.length > 1 && (
                    <div className="flex justify-start">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddAnotherInstallation}
                        className="gap-1.5 font-semibold text-xs py-1.5 h-9 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        Add Another Installation
                      </Button>
                    </div>
                  )}
                </div>

                {/* Section 3: Exchange Details (Collapsible) */}
                <Card className="overflow-hidden border border-border shadow-sm">
                  <button
                    type="button"
                    onClick={() => setIsExchangeOpen(!isExchangeOpen)}
                    className="w-full bg-muted/40 px-4 py-3 flex items-center justify-between font-bold text-foreground text-left"
                  >
                    <div className="flex items-center gap-2">
                      <ArrowLeftRight className="h-5 w-5 text-primary" />
                      Exchange Details
                    </div>
                    {isExchangeOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </button>

                  {isExchangeOpen && (
                    <CardContent className="p-6 grid gap-6 sm:grid-cols-2 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-foreground">Exchange Product Name</label>
                        <Input
                          placeholder="e.g. Old Voltas AC"
                          value={exchangeName}
                          onChange={(e) => setExchangeName(e.target.value)}
                          className="bg-background"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-foreground">Offer Price</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">₹</span>
                          <Input
                            placeholder="0.00"
                            type="number"
                            value={offerPrice}
                            onChange={(e) => setOfferPrice(e.target.value)}
                            className="pl-7 bg-background"
                          />
                        </div>
                      </div>

                      {/* Exchange Product Image Upload with Preview */}
                      <div className="sm:col-span-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-semibold text-foreground">Exchange Product Image</label>
                          <span className="text-xs text-muted-foreground">JPG, PNG or WEBP · Image preview after upload</span>
                        </div>

                        <input
                          type="file"
                          ref={exchangeFileInputRef}
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleExchangeFileChange(e.target.files[0]);
                            }
                          }}
                        />

                        {exchangeImageFile ? (
                          <div className="rounded-lg border border-border/70 p-3 bg-muted/30 space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <ImageIcon className="h-5 w-5 text-primary shrink-0" />
                                <span className="text-xs font-semibold truncate text-foreground">{exchangeImageFile.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => exchangeFileInputRef.current?.click()}
                                  className="h-7 text-[10px] px-2.5 font-bold cursor-pointer"
                                >
                                  Replace
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setExchangeImageFile(null)}
                                  className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                            <div className="relative aspect-video w-full rounded-md border overflow-hidden bg-background max-h-48 flex items-center justify-center">
                              <img src={exchangeImageFile.url} alt="Exchange Product Preview" className="h-full w-full object-contain" />
                            </div>
                          </div>
                        ) : (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setExchangeDragOver(true);
                            }}
                            onDragLeave={() => setExchangeDragOver(false)}
                            onDrop={handleExchangeDrop}
                            onClick={() => exchangeFileInputRef.current?.click()}
                            className={cn(
                              "border-2 border-dashed border-border/80 rounded-lg p-5 flex flex-col items-center justify-center gap-1.5 bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors",
                              exchangeDragOver && "border-primary bg-primary/5"
                            )}
                          >
                            <Upload className="h-5 w-5 text-muted-foreground" />
                            <span className="text-xs font-semibold">
                              Upload Exchange Product Image
                            </span>
                            <span className="text-[10px] text-muted-foreground">JPG, PNG or WEBP · Image preview after upload</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  )}
                </Card>
              </>
            ) : (
              <>
                {/* Section 1: Product Registration for Existing Products */}
                <Card className="overflow-hidden border border-border shadow-sm">
                  <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-primary" />
                      Product Registration
                    </div>
                    <span className="text-xs text-muted-foreground font-semibold">* All fields are mandatory</span>
                  </div>
                  
                  <CardContent className="p-6 grid gap-6 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Brand</label>
                      <Input
                        placeholder="Enter Brand Name"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        className="bg-background"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Product / Model</label>
                      <Input
                        placeholder="Enter Product or Model Name"
                        value={modelName}
                        onChange={(e) => setModelName(e.target.value)}
                        className="bg-background"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">
                        Product Category <span className="text-destructive">*</span>
                      </label>
                      <Select value={existingCategoryId || undefined} onValueChange={setExistingCategoryId}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select Product Category" />
                        </SelectTrigger>
                        <SelectContent>
                          {productCategoryOptions.length === 0 ? (
                            <div className="px-2 py-1.5 text-xs text-muted-foreground">
                              No categories found
                            </div>
                          ) : (
                            productCategoryOptions.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Purchase Year</label>
                      <Select value={purchaseYear} onValueChange={setPurchaseYear}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select Purchase Year" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 37 }, (_, i) => String(1990 + i)).reverse().map((yr) => (
                            <SelectItem key={yr} value={yr}>
                              {yr}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-sm font-semibold text-foreground">Serial Number</label>
                        <button
                          type="button"
                          disabled={generatingSerialKey === "existing"}
                          onClick={async () => {
                            const code = await generateUniqueSerialCode("existing", brand || modelName);
                            setExistingSerialNo(code);
                            toast.success(`Generated unique serial: ${code}`);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 disabled:opacity-50 cursor-pointer"
                        >
                          {generatingSerialKey === "existing" ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Wand2 className="h-3 w-3" />
                          )}
                          Generate Unique
                        </button>
                      </div>
                      <Input
                        placeholder="Enter Serial Number (if available)"
                        value={existingSerialNo}
                        onChange={(e) => setExistingSerialNo(e.target.value)}
                        className="bg-background font-mono"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Next Service Date (Optional)</label>
                      <Input
                        type="date"
                        value={existingNextServiceDate}
                        onChange={(e) => setExistingNextServiceDate(e.target.value)}
                        className="bg-background"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-2">
                      <label className="text-sm font-semibold text-foreground">Additional Remark</label>
                      <Textarea
                        placeholder="Enter any additional remarks..."
                        value={existingRemark}
                        onChange={(e) => setExistingRemark(e.target.value)}
                        rows={4}
                        className="bg-background"
                      />
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Actions Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                type="button"
                asChild
                className="min-w-[100px]"
              >
                <Link to="/customers/$id" params={{ id: customer.id }}>Cancel</Link>
              </Button>
              {activeTab === "register" && (
                <Button
                  variant="secondary"
                  type="button"
                  onClick={handleSaveDraft}
                  className="bg-muted hover:bg-muted/80 text-foreground font-semibold px-5"
                >
                  Save Draft
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-slate-700 hover:bg-slate-800 text-white gap-2 font-bold px-5 flex items-center disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <Save className="h-4 w-4 text-white" />
                )}
                {isSubmitting
                  ? "Saving..."
                  : activeTab === "register"
                  ? "Move to Billing"
                  : "Save Product"}
              </Button>
            </div>

          </form>
        )}

        {/* STEP 2: Product Billing */}
        {activeStep === 2 && (
          <div className="space-y-6">

            {/* Section 2: Items Table with Product-Level GST & Discount Support */}
            <SectionCard
              icon={ClipboardList}
              title="2. PRODUCT / SERVICE LINE ITEMS & PRICING"
              accentClass="bg-emerald-500/5 text-emerald-700"
              rightAction={
                <div className="flex items-center gap-2.5">
                  {/* Segmented GST Mode Toggle */}
                  <div className="inline-flex rounded-lg border border-input p-0.5 bg-muted/50 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => handleToggleGstOption("Included")}
                      className={cn(
                        "px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-all",
                        gstOption === "Included"
                          ? "bg-[#1a2744] text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title="Unit prices & MRP already include GST"
                    >
                      GST Included (MRP)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleGstOption("Excluded")}
                      className={cn(
                        "px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-all",
                        gstOption === "Excluded"
                          ? "bg-[#1a2744] text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title="GST is added on top of item price"
                    >
                      GST Excluded (+Tax)
                    </button>
                  </div>

                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {items.length} {items.length === 1 ? "item" : "items"}
                  </span>
                </div>
              }
            >
              {/* Modern 2-Tier Modular Line Item Cards */}
              <div className="space-y-3.5">
                {items.length === 0 ? (
                  <div className="p-8 text-center rounded-xl border border-dashed bg-muted/20">
                    <p className="text-xs font-semibold text-muted-foreground">
                      No products added to billing yet.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveStep(1)}
                      className="mt-3 text-xs"
                    >
                      Return to Product Registration
                    </Button>
                  </div>
                ) : (
                  items.map((row, idx) => {
                  const discountSaved = Math.max(0, row.mrp - row.offerPrice);
                  const hasProduct = Boolean(row.productId || (row.product && row.product.trim() !== ""));

                  return (
                    <div
                      key={idx}
                      className="p-3.5 sm:p-4 rounded-xl border bg-card/60 hover:bg-card hover:border-primary/40 hover:shadow-sm transition-all space-y-3 group"
                    >
                      {/* Top Tier: Product / Service Name (FROZEN / READ-ONLY) + # Index (No Delete Icon) */}
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center justify-center h-8 w-8 rounded-lg bg-muted text-muted-foreground font-mono text-xs font-bold shrink-0 border shadow-2xs">
                          #{idx + 1}
                        </span>

                        <div className="flex-1 min-w-0 flex items-center h-9 px-3 rounded-lg border bg-muted/30 text-xs font-bold text-foreground">
                          <span className="truncate">{row.product || "Registered Product"}</span>
                        </div>
                      </div>

                      {/* Bottom Tier: All Remaining Pricing, Quantity, Discount & Tax Fields */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-12 gap-3 pt-2.5 border-t border-border/60 items-end">
                        {/* 1. HSN / SAC Code (Frozen) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-1 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block">
                            HSN/SAC
                          </label>
                          <Input
                            type="text"
                            placeholder="8421"
                            disabled
                            readOnly
                            value={extractSafeString(row.hsn as StringOrRecord, "8421")}
                            className="h-9 font-mono text-center text-xs uppercase bg-muted/40 cursor-not-allowed text-muted-foreground shadow-none"
                          />
                        </div>

                        {/* 2. Unit MRP (Editable Input) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block text-right">
                            Unit MRP (₹)
                          </label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-medium">
                              ₹
                            </span>
                            <Input
                              type="number"
                              min="0"
                              step="any"
                              disabled={!hasProduct}
                              placeholder="0"
                              value={row.mrp || ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? 0 : parseFloat(e.target.value);
                                handleUpdateItem(idx, {
                                  mrp: isNaN(val) ? 0 : Math.max(0, val),
                                });
                              }}
                              className="h-9 pl-6 text-right text-xs bg-background shadow-2xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                            />
                          </div>
                        </div>

                        {/* 3. Quantity (Frozen) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block text-center">
                            Qty
                          </label>
                          <div className="h-9 w-full rounded-md border border-input bg-muted/40 flex items-center justify-center text-xs font-bold text-foreground cursor-not-allowed">
                            {row.quantity}
                          </div>
                        </div>

                        {/* 4. Discount (Editable / Accessible) */}
                        <div className="col-span-2 sm:col-span-2 md:col-span-2 lg:col-span-3">
                          <DiscountInput
                            variant="compact"
                            size="md"
                            label="Discount"
                            disabled={!hasProduct}
                            type={row.discountType}
                            value={row.discountValue || 0}
                            onTypeChange={(t) => handleUpdateItem(idx, { discountType: t })}
                            onValueChange={(v) => handleUpdateItem(idx, { discountValue: v })}
                            savedAmount={hasProduct ? discountSaved : 0}
                            maxAmount={row.mrp}
                          />
                        </div>

                        {/* 5. GST Slab (Editable / Accessible) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-muted-foreground">GST Slab</span>
                            {row.taxAmount > 0 && (
                              gstOption === "Included" ? (
                                <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[10px] bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                  ₹{row.taxAmount.toLocaleString("en-IN")} (Incl.)
                                </span>
                              ) : (
                                <span className="text-primary font-bold text-[10px]">
                                  +₹{row.taxAmount.toLocaleString("en-IN")} tax
                                </span>
                              )
                            )}
                          </div>
                          <Select
                            value={row.gstRate !== undefined ? String(row.gstRate) : undefined}
                            onValueChange={(val) =>
                              handleUpdateItem(idx, {
                                gstRate: val === "__none__" ? undefined : parseFloat(val) || 0,
                              })
                            }
                          >
                            <SelectTrigger
                              className={cn(
                                "h-9 w-full text-xs font-bold bg-background shadow-2xs",
                                row.gstRate === undefined && "text-muted-foreground font-normal"
                              )}
                            >
                              <SelectValue placeholder={loadingMasters ? "Loading GST..." : "Select GST Slab..."} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">
                                <span className="text-muted-foreground">Select GST Slab...</span>
                              </SelectItem>
                              {taxOptions.map((opt) => (
                                <SelectItem key={opt.id || opt.rate} value={String(opt.rate)}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                              {row.gstRate !== undefined && !taxOptions.some((o) => o.rate === row.gstRate) && (
                                <SelectItem value={String(row.gstRate)}>{row.gstRate}% GST (Custom)</SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* 6. Line Total */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 flex flex-col justify-end text-right pb-1">
                          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Line Total
                          </span>
                          <span className="text-base font-black text-primary tracking-tight block">
                            ₹ {row.total.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono block">
                            Base: ₹{Math.round(row.taxableAmount).toLocaleString("en-IN")}
                            {gstOption === "Included" && row.gstRate !== undefined && row.gstRate > 0 ? " (GST Incl.)" : ""}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }))}
              </div>

              {/* Items Counter Footer (No Add Product Button) */}
              <div className="flex items-center justify-end pt-2 text-xs text-muted-foreground">
                <span>{items.length} {items.length === 1 ? "item" : "items"} in billing</span>
              </div>
            </SectionCard>

            {/* SECTION 3: Remarks & Notes */}
            <SectionCard icon={MessageSquare} title="3. Remarks & Notes" accentClass="bg-amber-500/5 text-amber-700">
              <Textarea
                placeholder="Enter customer special instructions, delivery conditions, billing notes, remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="resize-none text-xs leading-relaxed"
              />
            </SectionCard>

            {/* SECTION 4: Payment Processing & Final Bill Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              
              {/* Payment Processing */}
              <div className="lg:col-span-3">
                <SectionCard icon={CreditCard} title="Payment Processing" accentClass="bg-blue-500/5 text-blue-700">
                  <div className="space-y-4">
                    {(() => {
                      const manualRef = registeredProducts.find(
                        (p) => p.sourceType === "referral" && p.referralId
                      );
                      const profRefId = customer?.referralId || null;
                      const profRefName = customer?.referralName || null;
                      const showRefId = manualRef?.referralId || (!clearProfileReferral ? profRefId : null);
                      const showRefLabel = manualRef?.referenceBy || (!clearProfileReferral ? profRefName : null) || "Referral Partner";
                      if (showRefId) {
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="font-semibold text-foreground">
                                Referral: {showRefLabel}
                              </span>
                              <Badge variant="outline" className="text-[10px] font-medium bg-background">
                                {manualRef ? "Selected on product" : "From customer profile"}
                              </Badge>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-[11px] text-muted-foreground hover:text-destructive cursor-pointer"
                              onClick={() => {
                                if (manualRef) {
                                  setRegisteredProducts((prev) =>
                                    prev.map((p) =>
                                      p.sourceType === "referral" && p.referralId
                                        ? { ...p, sourceType: "lead_source", referralId: null, referenceBy: "" }
                                        : p
                                    )
                                  );
                                }
                                setClearProfileReferral(true);
                              }}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Clear for this invoice
                            </Button>
                          </div>
                        );
                      }
                      if (profRefId && clearProfileReferral) {
                        return (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border px-3 py-1.5 text-[11px] text-muted-foreground">
                            <span>Customer referral cleared for this invoice only.</span>
                            <button
                              type="button"
                              className="font-semibold text-primary hover:underline cursor-pointer"
                              onClick={() => setClearProfileReferral(false)}
                            >
                              Restore {profRefName || "referral"}
                            </button>
                          </div>
                        );
                      }
                      return null;
                    })()}
                    <CustomerAdvanceBalanceCard
                      customerId={customer?.id || null}
                      grandTotal={grandTotal}
                      checked={useAdvanceBalance}
                      onCheckedChange={setUseAdvanceBalance}
                      onAppliedAmountChange={setAdvanceAppliedAmount}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FL label="Select Method">
                        <Select value={activePayMethod} onValueChange={setPayMethod}>
                          <SelectTrigger className="h-10 text-xs font-medium">
                            <SelectValue placeholder={loadingMasters ? "Loading payment modes..." : "Select payment mode..."} />
                          </SelectTrigger>
                          <SelectContent>
                            {paymentModes.map((m) => (
                              <SelectItem key={m.id} value={m.name}>
                                {m.name}
                              </SelectItem>
                            ))}
                            {activePayMethod && !paymentModes.some((m) => m.name === activePayMethod) && (
                              <SelectItem value={activePayMethod}>{activePayMethod}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </FL>

                      <FL label="Amount to Apply">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-medium">₹</span>
                          <Input
                            type="number"
                            min={0}
                            placeholder="0.00"
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value === "" ? "" : Number(e.target.value))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addPayment();
                              }
                            }}
                            className="pl-6 h-10 text-xs font-semibold"
                          />
                        </div>
                      </FL>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        type="button"
                        className="gap-2 font-semibold px-6 cursor-pointer"
                        onClick={addPayment}
                      >
                        <Plus className="h-4 w-4" />
                        Add Payment
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="gap-2 cursor-pointer border-border/70"
                        onClick={() => setAppliedPayments([])}
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reset Payment
                      </Button>
                    </div>

                    {appliedPayments.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          Applied Payments:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {appliedPayments.map((p, i) => (
                            <div key={i} className="flex items-center gap-1.5 bg-muted/60 border border-border/60 rounded-lg px-3 py-1.5 text-xs font-semibold">
                              <span>₹{p.amount.toLocaleString("en-IN")}</span>
                              <span className="text-muted-foreground">· {p.method}</span>
                              <button
                                type="button"
                                onClick={() => removePayment(i)}
                                className="ml-1 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Upload Invoice Attachment */}
                    <div className="pt-4 border-t border-border/40 space-y-3">
                      <span className="text-xs font-semibold text-foreground/70 block">
                        Upload Dispatch / Challan Attachment
                      </span>

                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleFileChange(e.target.files[0]);
                          }
                        }}
                      />

                      {invoiceFile ? (
                        <div className="rounded-lg border border-border/60 p-3 bg-muted/40 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              {invoiceFile.type.startsWith("image/") ? (
                                <ImageIcon className="h-5 w-5 text-primary shrink-0" />
                              ) : (
                                <FileText className="h-5 w-5 text-primary shrink-0" />
                              )}
                              <span className="text-xs font-medium truncate text-foreground/80">{invoiceFile.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleReplaceFile}
                                className="h-7 text-[10px] px-2.5 font-bold cursor-pointer"
                              >
                                Replace
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleRemoveFile}
                                className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                          {invoiceFile.type.startsWith("image/") && (
                            <div className="relative aspect-video w-full rounded-md border overflow-hidden bg-muted/30 max-h-36">
                              <img src={invoiceFile.url} alt="Attachment Preview" className="h-full w-full object-cover" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={cn(
                            "border-2 border-dashed border-border/80 rounded-lg p-5 flex flex-col items-center justify-center gap-1.5 bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors",
                            dragOver && "border-primary bg-primary/5"
                          )}
                        >
                          <Upload className="h-5 w-5 text-muted-foreground" />
                          <span className="text-xs font-semibold">
                            Drag & drop receipt/document here or <span className="text-primary underline">browse</span>
                          </span>
                          <span className="text-[10px] text-muted-foreground">Supported: JPG, PNG, PDF up to 10MB</span>
                        </div>
                      )}
                    </div>

                  </div>
                </SectionCard>
              </div>

              {/* Right: Modern Final Bill Breakdown Box */}
              <div className="lg:col-span-2 space-y-4">
                <Card className="border-border/70 shadow-sm overflow-hidden sticky top-4">
                  <div className="flex items-center justify-between px-5 py-3.5 bg-primary/5 text-primary border-b border-border/60">
                    <span className="text-xs font-black uppercase tracking-widest flex items-center gap-1.5">
                      <Calculator className="h-4 w-4 text-primary" />
                      Final Bill Breakdown
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] font-bold",
                        gstOption === "Included"
                          ? "text-emerald-700 bg-emerald-50 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          : "text-blue-700 bg-blue-50 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
                      )}
                    >
                      {gstOption === "Included" ? "GST Included (MRP)" : "GST Excluded (+Tax)"}
                    </Badge>
                  </div>
                  <CardContent className="p-5 space-y-3.5">
                    
                    {/* Gross MRP */}
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground">
                        {gstOption === "Included" ? "Subtotal Gross Value (MRP)" : "Subtotal Gross Value"}
                      </span>
                      <span className="font-medium text-foreground">
                        ₹ {(gstOption === "Included" ? calculations.discountBase : calculations.totalGrossMrp).toLocaleString("en-IN")}
                      </span>
                    </div>

                    {/* Item Discounts */}
                    {calculations.totalItemDiscounts > 0 && (
                      <div className="flex justify-between items-center text-xs text-emerald-600 font-semibold pl-2.5 border-l-2 border-emerald-500">
                        <span>Item-Level Discounts</span>
                        <span>- ₹ {calculations.totalItemDiscounts.toLocaleString("en-IN")}</span>
                      </div>
                    )}

                    {/* Extra Special Discount */}
                    {calculations.extraDiscountAmount > 0 && (
                      <div className="flex justify-between items-center text-xs text-emerald-600 font-semibold pl-2.5 border-l-2 border-emerald-500">
                        <span>Special Discount</span>
                        <span>- ₹ {calculations.extraDiscountAmount.toLocaleString("en-IN")}</span>
                      </div>
                    )}

                    {/* Dedicated Exchange Trade-in Line Item */}
                    {calculations.exchangeTradeInAmount > 0 && (
                      <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-semibold p-2 bg-emerald-500/10 rounded-md border border-emerald-500/20">
                        <span className="flex items-center gap-1.5 truncate">
                          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span className="truncate">Exchange: {exchangeName.trim() || "Trade-in Device"}</span>
                        </span>
                        <span className="font-bold shrink-0">- ₹ {calculations.exchangeTradeInAmount.toLocaleString("en-IN")}</span>
                      </div>
                    )}

                    {/* Apply Discount */}
                    <DiscountInput
                      type={billDiscountType}
                      value={billDiscountValue}
                      onTypeChange={setBillDiscountType}
                      onValueChange={setBillDiscountValue}
                      savedAmount={calculations.billDiscountAmount}
                      maxAmount={calculations.discountBase}
                    />

                    {/* Net Taxable Subtotal */}
                    <div className="flex justify-between items-center text-xs pt-2 border-t">
                      <span className="text-muted-foreground font-semibold">
                        {gstOption === "Included" ? "Taxable Base (Excl. GST)" : "Net Taxable Subtotal"}
                      </span>
                      <span className="font-bold text-foreground">
                        ₹ {calculations.netTaxableSubtotal.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {/* GST Tax Slabs Breakdown Box */}
                    <div className="rounded-xl border bg-muted/30 p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-bold text-[11px] text-muted-foreground uppercase tracking-wider">
                        <span>GST Tax Breakdown</span>
                        <span className="font-mono">
                          {supplyType === "intra" ? "CGST + SGST" : "IGST"}
                        </span>
                      </div>

                      {calculations.slabBreakdown.map((slab) => {
                        if (slab.taxableValue <= 0) return null;
                        return (
                          <div
                            key={slab.rate}
                            className="flex justify-between items-center text-[11px] py-1 border-b border-border/40 last:border-0"
                          >
                            <div className="space-y-0.5">
                              <span className="font-bold text-foreground">
                                GST @ {slab.rate}%
                              </span>
                              <span className="text-[10px] text-muted-foreground block font-mono">
                                on ₹{slab.taxableValue.toLocaleString("en-IN")}
                              </span>
                            </div>

                            <div className="text-right">
                              <span className="font-bold text-foreground">
                                ₹ {slab.taxAmount.toLocaleString("en-IN")}
                              </span>
                              <span className="text-[10px] text-muted-foreground block font-mono">
                                {supplyType === "intra"
                                  ? `₹${slab.cgst} + ₹${slab.sgst}`
                                  : `₹${slab.igst} IGST`}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      <div className="pt-1.5 border-t border-border flex justify-between items-center font-bold text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-foreground">Total Taxes</span>
                          {gstOption === "Included" && (
                            <Badge variant="outline" className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">
                              Included in Price
                            </Badge>
                          )}
                        </div>
                        <span className={cn("font-black", gstOption === "Included" ? "text-foreground" : "text-primary")}>
                          {gstOption === "Excluded" ? "+" : ""}₹ {calculations.totalTax.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {/* Round Off if applicable */}
                    {calculations.roundOff !== 0 && (
                      <div className="flex justify-between items-center text-[11px] text-muted-foreground">
                        <span>Round Off</span>
                        <span className="font-mono">
                          {calculations.roundOff > 0 ? `+₹${calculations.roundOff}` : `-₹${Math.abs(calculations.roundOff)}`}
                        </span>
                      </div>
                    )}

                    {/* Other / Delivery Charges (₹) */}
                    <div className="space-y-1.5 pt-2 border-t border-border/40">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Other / Delivery Charges (₹)</span>
                        <span className="font-bold text-foreground/80">₹{calculations.otherAmt.toLocaleString("en-IN")}</span>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        value={otherCharges === 0 ? "" : otherCharges}
                        onChange={(e) =>
                          setOtherCharges(e.target.value === "" ? "" : Number(e.target.value) || 0)
                        }
                        placeholder="0.00"
                        className="h-8 text-xs"
                      />
                    </div>

                    {/* Grand Total */}
                    <div className="flex justify-between items-center pt-2.5 border-t-2 font-black text-foreground">
                      <div className="space-y-0.5">
                        <span className="text-sm block">Grand Total</span>
                        {gstOption === "Included" && (
                          <span className="text-[10px] font-normal text-muted-foreground block">
                            (Net Price + Delivery (GST Included))
                          </span>
                        )}
                      </div>
                      <span className="text-2xl font-black text-primary tracking-tight">
                        ₹ {calculations.grandTotal.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {/* Amount Paid */}
                    <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground pt-2 border-t">
                      <span>Amount Paid</span>
                      <span className="text-emerald-600 font-bold">
                        ₹ {totalPaid.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {/* Balance Due */}
                    <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground pt-1">
                      <span>Balance Due</span>
                      <span className={duePayment > 0 ? "text-destructive font-black" : "text-emerald-600 font-bold"}>
                        ₹ {duePayment.toLocaleString("en-IN")}
                      </span>
                    </div>

                  </CardContent>
                </Card>
              </div>

            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                type="button"
                disabled={isSubmitting || isCompletedRef.current}
                onClick={() => setActiveStep(1)}
                className="min-w-[100px] h-10 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                Back to Registration
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (duePayment > 0) {
                    setIsDueModalOpen(true);
                    return;
                  }
                  void executeMoveToInvoice();
                }}
                disabled={isSubmitting || isCompletedRef.current}
                className={cn(
                  "bg-primary hover:bg-primary/95 text-primary-foreground gap-2 font-semibold h-10 px-6 shadow-sm",
                  isSubmitting || isCompletedRef.current ? "opacity-75 cursor-not-allowed" : "cursor-pointer"
                )}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />
                    <span>Generating Invoice...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 text-primary-foreground" />
                    <span>Save & Generate Invoice</span>
                  </>
                )}
              </Button>
            </div>

          </div>
        )}

        {/* STEP 3: Full Sales Invoice Screen */}
        {activeStep === 3 && (() => {
          const templateName = resolveTemplateForKind(branding, "sales");
          const issueDateStr = new Date().toISOString().split("T")[0];
          const totalTax = Number(calculations.totalTax || 0);
          const { cgstAmount: splitCgst, sgstAmount: splitSgst } = splitIntraStateTax(totalTax);
          const totalDiscountAmt =
            (calculations.totalItemDiscounts || 0) +
            (calculations.billDiscountAmount || 0) +
            (calculations.extraDiscountAmount || 0) +
            (calculations.exchangeTradeInAmount || 0);

          const invoiceTemplateData: InvoiceTemplateData = {
            kind: "sales",
            documentTitle: "TAX INVOICE",
            documentNumber: createdInvoiceNumber || "INV-DRAFT",
            issueDate: issueDateStr,
            status: duePayment <= 0 ? "Paid" : totalPaid > 0 ? "Partially Paid" : "Pending",
            paymentMethod:
              appliedPayments.length > 0
                ? appliedPayments.map((p) => p.method).join(", ")
                : activePayMethod || "Cash",
            partyLabel: "Billed To (Customer)",
            party: {
              name: customer.name,
              phone: customer.phone || undefined,
              email: customer.email || undefined,
              address: customer.address || (customer.city ? `${customer.city}, India` : undefined),
            },
            items: items.map((it, idx) => {
              const qty = Math.max(1, Number(it.quantity || 1));
              const unitPrice = Number(it.mrp || it.offerPrice || 0);
              const disc = Math.max(0, (unitPrice - Number(it.offerPrice || 0)) * qty);
              const taxable = Math.max(0, Number(it.taxableAmount ?? unitPrice * qty - disc));
              const gstRate = Number(it.gstRate || 0);
              const taxAmt = Number(it.taxAmount ?? Math.round(taxable * gstRate) / 100);
              const matchedReg = registeredProducts[idx];
              return {
                id: `${it.productId || "reg-item"}-${idx}`,
                name: it.product || matchedReg?.productName || "Registered Product",
                description: matchedReg?.serialNo ? `S/N: ${matchedReg.serialNo}` : undefined,
                hsn: it.hsn || undefined,
                itemType: "product",
                quantity: qty,
                unit: "Nos",
                unitPrice,
                discountAmount: disc,
                gstRate,
                taxableAmount: taxable,
                taxAmount: taxAmt,
                lineTotal: Number(it.total ?? taxable + taxAmt),
              };
            }),
            subtotal: Number(calculations.totalGrossMrp || calculations.netTaxableSubtotal || grandTotal),
            discountTotal: totalDiscountAmt,
            taxableAmount: Number(calculations.netTaxableSubtotal || Math.max(0, grandTotal - totalTax)),
            cgstAmount: splitCgst,
            sgstAmount: splitSgst,
            igstAmount: 0,
            taxTotal: totalTax,
            otherCharges: Number(calculations.otherAmt || 0),
            grandTotal: Math.max(0, grandTotal),
            paidAmount: Math.max(0, totalPaid),
            balanceDue: Math.max(0, duePayment),
            notes: notes || branding.invoiceNotes || undefined,
          };

          return (
            <div className="space-y-4 max-w-4xl mx-auto py-4">
              <div className="flex flex-wrap items-center justify-between gap-3 no-print bg-muted/15 p-4 rounded-xl border">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    disabled={downloadingPdf}
                    onClick={async () => {
                      try {
                        setDownloadingPdf(true);
                        await downloadDocumentPdf({
                          documentType: "sales_invoice",
                          documentId: createdInvoiceRecordId || createdInvoiceNumber,
                          documentNumber: createdInvoiceNumber || "invoice",
                          templateName,
                          posWidth: branding.posPaperWidth || "80mm",
                        });
                      } catch (err: unknown) {
                        toast.error(err instanceof Error ? err.message : "Failed to download PDF");
                      } finally {
                        setDownloadingPdf(false);
                      }
                    }}
                    className="font-bold gap-1.5 cursor-pointer text-xs"
                  >
                    {downloadingPdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    {downloadingPdf ? "Generating PDF..." : "Download PDF"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => printDocumentA4(`Invoice - ${createdInvoiceNumber}`)}
                    className="font-bold gap-1.5 cursor-pointer text-xs"
                  >
                    <Printer className="h-4 w-4" />
                    Print Invoice
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShareOpen(true)}
                    className="font-bold gap-1.5 cursor-pointer text-xs"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
                  </Button>
                  <Button
                    onClick={() => {
                      router.navigate({ to: "/billing" });
                    }}
                    variant="outline"
                    className="gap-1.5 font-bold text-xs cursor-pointer"
                  >
                    <FileText className="h-4 w-4" />
                    View in Billing &amp; Invoices
                  </Button>
                  <Button
                    onClick={() => {
                      router.navigate({ to: "/customers/$id", params: { id: customer.id } });
                    }}
                    variant="outline"
                    className="font-bold text-xs cursor-pointer"
                  >
                    Go Back to Profile
                  </Button>
                </div>
                <StatusBadge tone={duePayment <= 0 ? "success" : "warning"}>
                  {duePayment <= 0
                    ? "Fully Paid"
                    : totalPaid > 0
                      ? `Partially Paid (Due: ₹${duePayment.toLocaleString("en-IN")})`
                      : `Pending (Due: ₹${duePayment.toLocaleString("en-IN")})`}
                </StatusBadge>
              </div>

              <div className="print-area">
                <ScaledA4Preview isPosReceipt={templateName === "pos-thermal-receipt"}>
                  <InvoiceTemplateRenderer
                    templateName={templateName}
                    data={invoiceTemplateData}
                    branding={branding}
                    posWidth={branding.posPaperWidth || "80mm"}
                  />
                </ScaledA4Preview>
              </div>

              <ShareDocumentDialog
                open={shareOpen}
                onOpenChange={setShareOpen}
                documentType="sales_invoice"
                documentId={createdInvoiceRecordId || createdInvoiceNumber}
                documentNumber={createdInvoiceNumber || "invoice"}
                recipientName={customer.name}
                recipientPhone={customer.phone}
                branding={branding}
                documentData={invoiceTemplateData}
              />
            </div>
          );
        })()}

      </div>

      <BalanceDueModal
        open={isDueModalOpen}
        onOpenChange={setIsDueModalOpen}
        totalAmount={grandTotal}
        totalPaid={totalPaid}
        balanceDue={duePayment}
        isSubmitting={isSubmitting}
        confirmLabel="Generate Invoice"
        onConfirm={({ repaymentDate, notes: dueNote }: BalanceDueConfirmData) => {
          setIsDueModalOpen(false);
          void executeMoveToInvoice({
            dueDate: repaymentDate,
            dueNote,
          });
        }}
      />
    </AppShell>
  );
}
