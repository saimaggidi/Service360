import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { CombinedLeadSourceSelect } from "@/components/shared/CombinedLeadSourceSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { sanitizePhoneInput } from "@/lib/phone";
import {
  Plus,
  Minus,
  Trash2,
  Save,
  User,
  FileText,
  Percent,
  ArrowLeft,
  Sparkles,
  Calculator,
  BadgePercent,
  ChevronsUpDown,
  Check,
  X,
  Building2,
  Users,
  UserCheck,
  UserPlus,
  Phone,
  MapPin,
  RefreshCw,
  ClipboardList,
  Loader2,
} from "lucide-react";
import { useCustomers } from "@/features/customers/hooks/useCustomers";
import { leadService } from "@/features/leads/services/lead.service";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import type { Customer } from "@/types/customer.types";
import type { LeadApiItem } from "@/types/lead.types";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult, MasterOptionItem } from "@/types/masters.types";
import { quotationService } from "../services/quotation.service";
import type { CreateQuotationInput, QuotationItemInput, QuotationDetailDto } from "@/types/quotation.types";
import type { QuotationDetailData } from "./QuotationDetailPage";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";

import {
  ProductSelectCombobox,
  type CatalogProductItem,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";
import { DiscountInput } from "@/components/shared";

export interface QuotationLeadSource {
  id: string;
  name: string;
  code?: string;
  isDefault?: boolean;
}

export type QuotationProduct = CatalogProductItem;

export type StringOrRecord =
  | string
  | number
  | boolean
  | null
  | undefined
  | Record<string, string | number | boolean | null | undefined>;

export interface ItemRow {
  productId?: string;
  product: string;
  hsn: string;
  quantity: number;
  mrp: number;
  discountType: "percent" | "amount";
  discountValue: number;
  offerPrice: number;
  gstRate?: number;       // e.g. undefined (unselected), 0, 5, 12, 18, 28
  taxId?: string | null;
  taxableAmount: number; // Base taxable subtotal for line item
  taxAmount: number;     // Calculated GST for line item
  total: number;         // Line total (taxable + tax in Excluded mode; inclusive in Included mode)
}

export interface TaxSlabSummary {
  rate: number;
  taxableValue: number;
  taxAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export interface QuotationTaxOption {
  id: string;
  name: string;
  rate: number;
  label: string;
}

export interface QuotationSearchParams {
  id?: string;
  editId?: string;
  customer?: string;
  name?: string;
  customerId?: string;
  phone?: string;
  address?: string;
  product?: string;
  source?: string;
  referrerName?: string;
  referrerPhone?: string;
  leadId?: string;
  mrp?: string;
  rate?: string;
  value?: string;
  dealValue?: string;
}

/** Helper to parse numeric tax rate percentage from MasterOptionItem / MasterRecord */
function parseTaxRate(
  t: MasterOptionItem | MasterRecord | { rate?: number | string; name?: string; taxName?: string; label?: string; code?: string } | null | undefined
): number {
  if (t && typeof t === "object") {
    if ("rate" in t && t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate))) {
      return Number(t.rate);
    }
    const str = String(
      ("name" in t && t.name ? t.name : "") ||
      ("taxName" in t && t.taxName ? t.taxName : "") ||
      ("label" in t && t.label ? t.label : "") ||
      ("code" in t && t.code ? t.code : "") ||
      ""
    );
    const match = str.match(/(\d+(?:\.\d+)?)/);
    if (match) {
      return parseFloat(match[1]);
    }
  }
  return 0;
}

/** Pure helper to extract MasterRecord or MasterOptionItem array from API responses safely without any or unknown */
function extractMasterRecords<T = MasterRecord>(
  res: T[] | { data?: T[] } | MasterListResult | null | undefined
): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (res && typeof res === "object" && "data" in res && Array.isArray((res as { data?: T[] }).data)) {
    return (res as { data: T[] }).data;
  }
  return [];
}

/** Pure helper to format customer address consistently */
function formatCustomerAddress(cust: Customer): string {
  if (cust.address) return cust.address;
  if (cust.addressDetails) {
    const parts = [
      cust.addressDetails.houseNumber,
      cust.addressDetails.buildingName,
      cust.addressDetails.landmark,
      cust.addressDetails.mainArea,
      cust.city,
      cust.addressDetails.pincode || cust.pincode,
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(", ");
  }
  return cust.city ? `${cust.city}, India` : "";
}

/** Populates and calculates a quotation item row directly from a catalog product with item-level GST */
export function calculateRowFromProduct(
  prod: {
    id: string;
    name: string;
    mrp?: number;
    price?: number;
    hsn?: string;
    category?: string;
    gstRate?: number;
    taxId?: string;
  },
  quantity = 1,
  currentHsn?: string,
  gstOption: "Included" | "Excluded" = "Included",
  defaultGst?: number
): ItemRow {
  const rawMrp = Number(prod.mrp ?? 0);
  const rawPrice = Number(prod.price ?? 0);

  // MRP is primary; fallback to price if MRP is not set
  let mrp = rawMrp > 0 ? rawMrp : rawPrice > 0 ? rawPrice : 0;
  // Sale price (catalog price): if price is provided & positive, use it; otherwise fallback to MRP
  const salePrice = rawPrice > 0 ? rawPrice : mrp;

  // Safeguard: MRP should not be less than salePrice
  if (salePrice > mrp) {
    mrp = salePrice;
  }

  const hsn = currentHsn || prod.hsn || "8421";
  const qty = Math.max(1, quantity);
  const gstRate =
    prod.gstRate !== undefined && !isNaN(Number(prod.gstRate))
      ? Number(prod.gstRate)
      : defaultGst;

  let discountType: "percent" | "amount" = "amount";
  let discountValue = 0;
  let offerPrice = salePrice > 0 ? salePrice : mrp;

  if (mrp > 0 && offerPrice < mrp) {
    discountType = "amount";
    discountValue = mrp - offerPrice;
  } else {
    discountValue = 0;
    offerPrice = mrp;
  }

  let taxableAmount = 0;
  let taxAmount = 0;
  let total = 0;
  const rawLineAmount = qty * offerPrice;
  const effectiveGst = gstRate !== undefined ? Math.max(0, gstRate) : 0;

  if (gstOption === "Excluded") {
    taxableAmount = rawLineAmount;
    taxAmount = gstRate !== undefined ? Math.round((taxableAmount * effectiveGst) / 100) : 0;
    total = taxableAmount + taxAmount;
  } else {
    // Included: offerPrice already includes GST embedded
    total = rawLineAmount;
    taxableAmount = gstRate !== undefined ? Math.round((total / (1 + effectiveGst / 100)) * 100) / 100 : total;
    taxAmount = Math.round((total - taxableAmount) * 100) / 100;
  }

  return {
    productId: prod.id,
    product: prod.name,
    hsn,
    quantity: qty,
    mrp,
    discountType,
    discountValue,
    offerPrice,
    gstRate,
    taxId: prod.taxId || null,
    taxableAmount,
    taxAmount,
    total,
  };
}

/** Recalculates single line item row pricing with precise bidirectional updates & item-level GST */
export function calculateRowWithUpdates(
  target: ItemRow,
  updates: Partial<ItemRow>,
  gstOption: "Included" | "Excluded" = "Included"
): ItemRow {
  const product =
    updates.product !== undefined
      ? extractSafeString(updates.product as StringOrRecord, target.product)
      : target.product;

  const productId = updates.productId !== undefined ? updates.productId : target.productId;
  const hsn =
    updates.hsn !== undefined
      ? extractSafeString(updates.hsn as StringOrRecord, target.hsn)
      : target.hsn;

  const quantity = Math.max(1, updates.quantity ?? target.quantity ?? 1);
  let mrp = Math.max(0, updates.mrp ?? target.mrp ?? 0);
  let discountType = updates.discountType ?? target.discountType ?? "amount";
  let discountValue = target.discountValue ?? 0;
  let offerPrice = target.offerPrice ?? mrp;
  const gstRate = updates.gstRate !== undefined ? updates.gstRate : target.gstRate;

  // Case 1: Toggling discount type (% <-> ₹) without a new value or offer price
  if (
    updates.discountType !== undefined &&
    updates.discountValue === undefined &&
    updates.offerPrice === undefined
  ) {
    discountType = updates.discountType;
    if (discountType === "amount") {
      discountValue = Math.max(0, mrp - offerPrice);
    } else {
      discountValue = mrp > 0 ? Number((((mrp - offerPrice) / mrp) * 100).toFixed(2)) : 0;
    }
  }
  // Case 2: User explicitly updated offerPrice
  else if (updates.offerPrice !== undefined) {
    offerPrice = Math.max(0, updates.offerPrice);
    if (offerPrice > mrp) {
      mrp = offerPrice;
      discountValue = 0;
    } else if (mrp > 0 && offerPrice < mrp) {
      if (discountType === "amount") {
        discountValue = mrp - offerPrice;
      } else {
        discountValue = Number((((mrp - offerPrice) / mrp) * 100).toFixed(2));
      }
    } else {
      discountValue = 0;
    }
  }
  // Case 3: User explicitly updated discountValue (or both discountType & discountValue)
  else if (updates.discountValue !== undefined) {
    const rawVal = Math.max(0, updates.discountValue);
    if (discountType === "percent") {
      discountValue = Math.min(100, rawVal);
      offerPrice = Math.max(0, Math.round(mrp - (mrp * discountValue) / 100));
    } else {
      discountValue = Math.min(mrp, rawVal);
      offerPrice = Math.max(0, mrp - discountValue);
    }
  }
  // Case 4: User explicitly updated MRP
  else if (updates.mrp !== undefined) {
    if (discountValue > 0) {
      if (discountType === "percent") {
        offerPrice = Math.max(0, Math.round(mrp - (mrp * discountValue) / 100));
      } else {
        discountValue = Math.min(mrp, discountValue);
        offerPrice = Math.max(0, mrp - discountValue);
      }
    } else {
      offerPrice = mrp;
    }
  }

  let taxableAmount = 0;
  let taxAmount = 0;
  let total = 0;
  const rawLineAmount = quantity * offerPrice;
  const effectiveGst = gstRate !== undefined ? Math.max(0, gstRate) : 0;

  if (gstOption === "Excluded") {
    taxableAmount = rawLineAmount;
    taxAmount = gstRate !== undefined ? Math.round((taxableAmount * effectiveGst) / 100) : 0;
    total = taxableAmount + taxAmount;
  } else {
    total = rawLineAmount;
    taxableAmount = gstRate !== undefined ? Math.round((total / (1 + effectiveGst / 100)) * 100) / 100 : total;
    taxAmount = Math.round((total - taxableAmount) * 100) / 100;
  }

  return {
    productId,
    product,
    hsn,
    quantity,
    mrp,
    discountType,
    discountValue,
    offerPrice,
    gstRate,
    taxId: updates.taxId !== undefined ? updates.taxId : target.taxId,
    taxableAmount,
    taxAmount,
    total,
  };
}

/** Recalculates single line item row pricing (backward-compatible) */
export function calculateRow(
  row: Partial<ItemRow>,
  gstOption: "Included" | "Excluded" = "Included"
): ItemRow {
  const dummyTarget: ItemRow = {
    productId: row.productId,
    product: extractSafeString(row.product as StringOrRecord, ""),
    hsn: extractSafeString(row.hsn as StringOrRecord, ""),
    quantity: Math.max(1, row.quantity ?? 1),
    mrp: Math.max(0, row.mrp ?? 0),
    discountType: row.discountType ?? "percent",
    discountValue: 0,
    offerPrice: Math.max(0, row.mrp ?? 0),
    gstRate: row.gstRate,
    taxId: row.taxId ?? null,
    taxableAmount: 0,
    taxAmount: 0,
    total: 0,
  };
  return calculateRowWithUpdates(dummyTarget, row, gstOption);
}

/* ──────────────── Section Card component matching NewBillingPage ──────────────── */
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
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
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

export function NewQuotationPage() {
  const router = useRouter();
  const search = (useSearch({ strict: false }) || {}) as QuotationSearchParams;
  const { allCustomers } = useCustomers();

  // Live Master Data from Backend APIs
  const [leadSources, setLeadSources] = useState<QuotationLeadSource[]>([]);
  const [selectedStatusId, setSelectedStatusId] = useState<string>("");
  const [products, setProducts] = useState<QuotationProduct[]>([]);
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const taxRateMapRef = useRef<Record<string, number>>({});

  // Edit mode state
  const quotationIdToEdit = search.editId || search.id || "";
  const isEditMode = Boolean(quotationIdToEdit);
  const [editingQuotationId, setEditingQuotationId] = useState<string>(quotationIdToEdit);
  const [editingQuotationCode, setEditingQuotationCode] = useState<string>("");
  const [loadingExistingQuote, setLoadingExistingQuote] = useState<boolean>(Boolean(quotationIdToEdit));

  // Customer State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const customerDropdownRef = useRef<HTMLDivElement>(null);

  const [customerName, setCustomerName] = useState(search.name || search.customer || "");
  const [customerPhone, setCustomerPhone] = useState(search.phone || "");
  const [linkedLeadId, setLinkedLeadId] = useState<string>(search.leadId || "");
  const [matchedLead, setMatchedLead] = useState<LeadApiItem | null>(null);
  const [checkingLeadPhone, setCheckingLeadPhone] = useState(false);
  const [sourceType, setSourceType] = useState<"lead_source" | "referral">("lead_source");
  const [referralId, setReferralId] = useState<string>("");
  const [referralLabel, setReferralLabel] = useState<string>("");
  const [leadSource, setLeadSource] = useState<string>(() => {
    if (search.source) {
      if (search.source.startsWith("Referral:")) return "Reference Person";
      return search.source;
    }
    return "";
  });
  const [referrerName, setReferrerName] = useState<string>(() => {
    if (search.referrerName) return search.referrerName;
    if (search.source && search.source.startsWith("Referral:")) {
      return search.source.replace("Referral:", "").trim();
    }
    return "";
  });
  const [referrerPhone, setReferrerPhone] = useState(search.referrerPhone || "");
  const [address, setAddress] = useState(search.address || "");
  const [quoteDate, setQuoteDate] = useState(() => formatDateISO(new Date()));
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return formatDateISO(d);
  });

  // GST & Tax Configuration State
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Included");
  const [supplyType, setSupplyType] = useState<"intra" | "inter">("intra");
  const [extraDiscountType, setExtraDiscountType] = useState<"amount" | "percent">("amount");
  const [extraDiscountValue, setExtraDiscountValue] = useState<number>(0);

  const [terms, setTerms] = useState(
    "1. Tax Invoice will be generated upon delivery/completion of services.\n2. Interest at 18% per annum will be charged on delayed payments.\n3. Manufacturer warranties apply directly as per standard terms."
  );

  // Initial Line Items - derived cleanly without hardcoded catalogs
  const [items, setItems] = useState<ItemRow[]>(() => {
    if (search.product) {
      const raw = search.product
        .split(",")
        .map((p: string) => p.trim())
        .filter(Boolean);
      if (raw.length > 0) {
        return raw.map((rawName: string) => {
          let name = rawName;
          let qty = 1;
          const match = rawName.match(/^(.*?)\s*\(x(\d+)\)$/);
          if (match) {
            name = match[1].trim();
            qty = parseInt(match[2], 10) || 1;
          }
          return calculateRow(
            {
              product: name,
              hsn: "8421",
              quantity: qty,
              mrp: 0,
              discountType: "amount",
              discountValue: 0,
              gstRate: 18,
            },
            "Included"
          );
        });
      }
    }
    return [calculateRow({ product: "", hsn: "", discountType: "amount", discountValue: 0 }, "Included")];
  });

  const searchProductParam = search.product;
  const searchSourceParam = search.source;

  // Load Lead Sources, Products & Tax Master from Live Backend APIs
  useEffect(() => {
    let isMounted = true;
    async function loadMastersData() {
      try {
        setLoadingMasters(true);
        const [sourcesRes, productsRes, taxesRes, statusesRes] = await Promise.allSettled([
          mastersService.getOptions("lead-sources"),
          mastersService.getOptions("products"),
          mastersService.getOptions("taxes"),
          mastersService.getOptions("quotation-statuses").catch(() => []),
        ]);

        if (!isMounted) return;

        // Build Tax Rate lookup map & dynamic tax options from taxes master API
        const taxRateMap: Record<string, number> = {};
        if (taxesRes.status === "fulfilled") {
          const rawTaxes = extractMasterRecords<MasterOptionItem>(taxesRes.value);
          rawTaxes.forEach((t) => {
            const rateVal = parseTaxRate(t);
            if (t.taxId) taxRateMap[String(t.taxId)] = rateVal;
            if (t.id) taxRateMap[String(t.id)] = rateVal;
            if (t._id) taxRateMap[String(t._id)] = rateVal;
            if (t.code) taxRateMap[String(t.code)] = rateVal;
            if (t.name) taxRateMap[String(t.name).toLowerCase()] = rateVal;
          });

          const mappedTaxes: QuotationTaxOption[] = rawTaxes
            .filter((t) => t.isActive !== false)
            .map((t) => {
              const rateVal = parseTaxRate(t);
              const rawName = extractSafeString((t.name || t.taxName || t.label) as StringOrRecord, `GST ${rateVal}%`);
              const id = String(t.taxId || t.id || t._id || t.code || rawName);
              const label = rawName.toLowerCase().includes("gst")
                ? (rawName.includes("%") ? rawName : `${rawName} (${rateVal}%)`)
                : `${rateVal}% GST (${rawName})`;

              return {
                id,
                name: rawName,
                rate: rateVal,
                label,
              };
            })
            .sort((a, b) => b.rate - a.rate);

          // Deduplicate by rate so each SelectItem value is strictly unique
          const seenRates = new Set<number>();
          const dedupedTaxes: QuotationTaxOption[] = [];
          for (const tax of mappedTaxes) {
            if (!seenRates.has(tax.rate)) {
              seenRates.add(tax.rate);
              dedupedTaxes.push(tax);
            }
          }

          setTaxOptions(dedupedTaxes);
        }
        taxRateMapRef.current = taxRateMap;

        if (statusesRes.status === "fulfilled") {
          const rawStatuses = extractMasterRecords(statusesRes.value as MasterListResult | MasterRecord[]);
          const mappedStatuses = rawStatuses.map((st) => ({
            id: String(st.quotationStatusId || st.id || st._id || st.code || st.name),
            name: String(st.name || ("label" in st && typeof st.label === "string" ? st.label : "") || st.code || "Status"),
            isDefault: Boolean(st.isDefault),
          }));
          const sharedStatus = mappedStatuses.find((s) => {
            const lower = s.name.toLowerCase();
            return lower.includes("quotation shared") || lower === "shared" || lower === "sent";
          });
          const def = sharedStatus || mappedStatuses.find((s) => s.isDefault) || mappedStatuses[0];
          if (def) {
            setSelectedStatusId((curr) => curr || def.id);
          }
        }

        let mappedSources: QuotationLeadSource[] = [];
        if (sourcesRes.status === "fulfilled") {
          const rawRecords = extractMasterRecords(sourcesRes.value as MasterListResult | MasterRecord[]);
          mappedSources = rawRecords
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
            .map((r) => ({
              id: String(r.leadSourceId || r.id || r._id || r.code || r.name),
              name: extractSafeString((r.name || r.code) as StringOrRecord, "Lead Source"),
              code: extractSafeString(r.code as StringOrRecord, "") || undefined,
              isDefault: Boolean(r.isDefault),
            }));
          setLeadSources(mappedSources);

          // Resolve lead source default
          setLeadSource((current) => {
            if (current) return current;
            if (searchSourceParam) {
              if (searchSourceParam.startsWith("Referral:")) {
                const ref = mappedSources.find((s) => s.name.toLowerCase().includes("reference"));
                return ref ? ref.id : "Reference Person";
              }
              const match = mappedSources.find(
                (s) => s.id === searchSourceParam || s.name.toLowerCase() === searchSourceParam.toLowerCase()
              );
              return match ? match.id : searchSourceParam;
            }
            const defaultSrc =
              mappedSources.find((s) => s.isDefault) ||
              mappedSources.find((s) => s.name.toLowerCase().includes("whatsapp")) ||
              mappedSources[0];
            return defaultSrc ? defaultSrc.id : "";
          });
        }

        let mappedProducts: QuotationProduct[] = [];
        if (productsRes.status === "fulfilled") {
          const rawRecords = extractMasterRecords(productsRes.value);
          mappedProducts = rawRecords
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
            .map((r) => {
              const mrpVal = Number(r.mrp ?? r.sellPrice ?? r.price ?? 0);
              const priceVal = Number(r.sellPrice ?? r.price ?? r.mrp ?? 0);
              const nameVal = extractSafeString((r.name || r.code) as StringOrRecord, "Product");
              const codeVal = extractSafeString((r.code || r.sku) as StringOrRecord, "") || undefined;
              const hsnVal = extractSafeString(r.hsn as StringOrRecord, "8421") || "8421";
              const rawCategoryVal =
                extractSafeString((r.categoryName || r.category) as StringOrRecord, "") || "";
              const categoryVal =
                rawCategoryVal && !/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(rawCategoryVal)
                  ? rawCategoryVal
                  : undefined;
              const stockVal =
                r.stock !== undefined && r.stock !== null && !Number.isNaN(Number(r.stock))
                  ? Number(r.stock)
                  : undefined;
              const storeStockVal =
                r.storeStock !== undefined && r.storeStock !== null && !Number.isNaN(Number(r.storeStock))
                  ? Number(r.storeStock)
                  : undefined;
              const fieldStockVal =
                r.fieldStock !== undefined && r.fieldStock !== null && !Number.isNaN(Number(r.fieldStock))
                  ? Number(r.fieldStock)
                  : undefined;
              let gstRateVal = 18;
              if (r.rate !== undefined && r.rate !== null && !isNaN(Number(r.rate))) {
                gstRateVal = Number(r.rate);
              } else if (r.gstRate !== undefined && r.gstRate !== null && !isNaN(Number(r.gstRate))) {
                gstRateVal = Number(r.gstRate);
              } else if (r.taxRate !== undefined && r.taxRate !== null && !isNaN(Number(r.taxRate))) {
                gstRateVal = Number(r.taxRate);
              } else if (typeof r.tax === "object" && r.tax !== null && "rate" in r.tax) {
                gstRateVal = Number((r.tax as { rate?: number }).rate);
              } else if (typeof r.taxId === "string" && taxRateMap[r.taxId] !== undefined) {
                gstRateVal = taxRateMap[r.taxId];
              } else if (typeof r.tax === "string" && taxRateMap[r.tax.toLowerCase()] !== undefined) {
                gstRateVal = taxRateMap[r.tax.toLowerCase()];
              }

              return {
                id: String(r.productId || r.id || r._id || r.code || r.name),
                name: nameVal,
                code: codeVal,
                mrp: mrpVal,
                price: priceVal,
                hsn: hsnVal,
                category: categoryVal,
                categoryName: categoryVal,
                gstRate: gstRateVal,
                taxId: r.taxId ? String(r.taxId) : undefined,
                stock: stockVal,
                storeStock: storeStockVal,
                fieldStock: fieldStockVal,
                negativeStockAllowed: Boolean(r.negativeStockAllowed),
              };
            });
          setProducts(mappedProducts);

          if (mappedProducts.length > 0) {
            setItems((currentItems) => {
              // If query param product exists, map items from live products
              if (searchProductParam) {
                const searchParts = searchProductParam
                  .split(",")
                  .map((p: string) => p.trim())
                  .filter(Boolean);
                if (searchParts.length > 0) {
                  return searchParts.map((rawName: string) => {
                    let name = rawName;
                    let qty = 1;
                    const match = rawName.match(/^(.*?)\s*\(x(\d+)\)$/);
                    if (match) {
                      name = match[1].trim();
                      qty = parseInt(match[2], 10) || 1;
                    }
                    const found = mappedProducts.find(
                      (p) => p.name.toLowerCase() === name.toLowerCase()
                    );
                    if (found) {
                      return calculateRowFromProduct(found, qty, found.hsn, gstOption, found.gstRate ?? 18);
                    }
                    return calculateRow({
                      product: name,
                      hsn: "8421",
                      quantity: qty,
                      mrp: 0,
                      discountType: "percent",
                      discountValue: 0,
                      gstRate: 18,
                    }, gstOption);
                  });
                }
              }

              // Otherwise resolve product details for rows missing productId
              return currentItems.map((row) => {
                if (!row.productId && row.product) {
                  const found = mappedProducts.find(
                    (p) => p.name.toLowerCase() === row.product.toLowerCase()
                  );
                  if (found) {
                    return calculateRowFromProduct(found, row.quantity, row.hsn || found.hsn, gstOption, found.gstRate ?? 18);
                  }
                }
                return row;
              });
            });
          }
        }
      } catch (err) {
        console.error("[NewQuotationPage] Failed to load masters:", err);
      } finally {
        if (isMounted) setLoadingMasters(false);
      }
    }

    loadMastersData();
    return () => {
      isMounted = false;
    };
  }, [searchProductParam, searchSourceParam]);

  // Fetch existing quotation when in edit mode
  useEffect(() => {
    if (!quotationIdToEdit) return;

    let isMounted = true;
    async function loadExistingQuotation() {
      try {
        setLoadingExistingQuote(true);
        let existing: QuotationDetailDto | null = null;
        try {
          existing = await quotationService.getQuotationById(quotationIdToEdit);
        } catch (apiErr: unknown) {
          console.warn("Direct API fetch for quotation failed, checking local fallback:", apiErr);
        }

        // Also check localStorage for offline / local detail
        let cachedStorageQuote: QuotationDetailData | null = null;
        if (typeof window !== "undefined") {
          const cached = localStorage.getItem(`quotation_${quotationIdToEdit}`);
          if (cached) {
            try {
              cachedStorageQuote = JSON.parse(cached);
            } catch {
              // ignore json parse error
            }
          }
        }

        if (!isMounted) return;

        if (existing) {
          setEditingQuotationId(existing.id);
          setEditingQuotationCode(existing.code || "");
          setCustomerName(existing.customerName || "");
          setCustomerPhone(existing.customerPhone || "");
          setAddress(existing.address || "");
          if (existing.customerId) {
            const matchedCustomer = allCustomers.find((c) => c.id === existing.customerId);
            if (matchedCustomer) setSelectedCustomer(matchedCustomer);
          }
          if (existing.sourceType === "referral" && existing.referral?.id) {
            setSourceType("referral");
            setReferralId(existing.referral.id);
            setReferralLabel(existing.referral.name || "");
            setLeadSource("");
          } else if (existing.leadSource?.id) {
            setSourceType("lead_source");
            setReferralId("");
            setLeadSource(existing.leadSource.id);
          }
          if (existing.referrerName) setReferrerName(existing.referrerName);
          if (existing.referrerPhone) setReferrerPhone(existing.referrerPhone);
          if (existing.quoteDate) {
            const d = toSafeDate(existing.quoteDate);
            if (d) setQuoteDate(formatDateISO(d));
          }
          if (existing.validUntil) {
            const d = toSafeDate(existing.validUntil);
            if (d) setValidUntil(formatDateISO(d));
          }
          if (existing.gstOption) {
            setGstOption(existing.gstOption.toLowerCase() === "included" ? "Included" : "Excluded");
          }
          if (existing.extraDiscountType) {
            setExtraDiscountType(existing.extraDiscountType);
          }
          if (typeof existing.extraDiscountValue === "number") {
            setExtraDiscountValue(existing.extraDiscountValue);
          }
          if (existing.status?.id) {
            setSelectedStatusId(existing.status.id);
          }
          if (Array.isArray(existing.items) && existing.items.length > 0) {
            const mappedRows: ItemRow[] = existing.items.map((it) => {
              const rateVal =
                it.gstRate ??
                (it.taxId && taxRateMapRef.current[it.taxId] !== undefined
                  ? taxRateMapRef.current[it.taxId]
                  : 18);
              return {
                productId: it.productId || undefined,
                product: it.productName,
                hsn: it.hsn || "",
                quantity: it.quantity,
                mrp: it.mrp,
                discountType: it.discountType || "percent",
                discountValue: it.discountValue || 0,
                offerPrice: it.offerPrice,
                gstRate: rateVal,
                taxId: it.taxId || null,
                taxableAmount: it.taxableAmount,
                taxAmount: it.taxAmount,
                total: it.lineTotal,
              };
            });
            setItems(mappedRows);
          }
        } else if (cachedStorageQuote) {
          setEditingQuotationId(cachedStorageQuote.apiId || cachedStorageQuote.id || quotationIdToEdit);
          setEditingQuotationCode(cachedStorageQuote.code || cachedStorageQuote.id || "");
          setCustomerName(cachedStorageQuote.customer || "");
          setCustomerPhone(cachedStorageQuote.phone || cachedStorageQuote.customerPhone || "");
          setAddress(cachedStorageQuote.address || "");
          if (cachedStorageQuote.leadSourceId) {
            setLeadSource(cachedStorageQuote.leadSourceId);
          } else if (cachedStorageQuote.leadSource) {
            setLeadSource(cachedStorageQuote.leadSource);
          }
          if (cachedStorageQuote.referrerName) setReferrerName(cachedStorageQuote.referrerName);
          if (cachedStorageQuote.referrerPhone) setReferrerPhone(cachedStorageQuote.referrerPhone);
          if (cachedStorageQuote.date) {
            const d = toSafeDate(cachedStorageQuote.date);
            if (d) setQuoteDate(formatDateISO(d));
          }
          if (cachedStorageQuote.validUntil) {
            const d = toSafeDate(cachedStorageQuote.validUntil);
            if (d) setValidUntil(formatDateISO(d));
          }
          if (cachedStorageQuote.gstOption) {
            setGstOption(
              cachedStorageQuote.gstOption.toLowerCase() === "included" ? "Included" : "Excluded"
            );
          }
          if (cachedStorageQuote.terms) {
            setTerms(cachedStorageQuote.terms);
          }
          if (Array.isArray(cachedStorageQuote.itemsList) && cachedStorageQuote.itemsList.length > 0) {
            const mappedRows: ItemRow[] = cachedStorageQuote.itemsList.map((it) => ({
              productId: it.id && !it.id.startsWith("cust-") ? it.id : undefined,
              product: it.name,
              hsn: it.hsn || "",
              quantity: it.qty,
              mrp: it.mrp || it.rate,
              discountType: (it.discountType as "percent" | "amount") || "percent",
              discountValue: it.discountValue || 0,
              offerPrice: it.rate,
              gstRate: it.gstRate ?? 18,
              taxId: null,
              taxableAmount: it.taxableAmount || it.qty * it.rate,
              taxAmount: it.taxAmount || 0,
              total: it.total,
            }));
            setItems(mappedRows);
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error(`Failed to load quotation for editing: ${msg}`);
      } finally {
        if (isMounted) setLoadingExistingQuote(false);
      }
    }

    loadExistingQuotation();
    return () => {
      isMounted = false;
    };
  }, [quotationIdToEdit, allCustomers]);

  const selectedLeadSourceObj = useMemo(() => {
    return (
      leadSources.find((s) => s.id === leadSource || s.name.toLowerCase() === leadSource.toLowerCase()) ||
      leadSources.find((s) => s.isDefault) ||
      leadSources[0] ||
      null
    );
  }, [leadSources, leadSource]);

  // Check if current lead source indicates reference / referral (only when using a generic lead source)
  const isReferenceLeadSource = useMemo(() => {
    if (sourceType === "referral") return false;
    const name = selectedLeadSourceObj?.name || leadSource;
    const lower = name.toLowerCase();
    return lower.includes("reference") || lower.includes("referral");
  }, [sourceType, selectedLeadSourceObj, leadSource]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (customerDropdownRef.current && !customerDropdownRef.current.contains(e.target as Node)) {
        setCustomerDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const applyCustomerSelection = useCallback(
    (cust: Customer, notify = true) => {
      setSelectedCustomer(cust);
      setCustomerName(cust.name);
      setCustomerPhone(cust.phone || cust.whatsapp || "");
      setAddress(formatCustomerAddress(cust));
      const existingSource = leadSources.find(
        (s) => s.name.toLowerCase().includes("existing") || s.code === "EXIST"
      );
      if (existingSource) {
        setLeadSource(existingSource.id);
      } else if (leadSources.length > 0) {
        setLeadSource(leadSources[0].id);
      } else {
        setLeadSource("Existing Client");
      }
      setCustomerDropdownOpen(false);
      if (notify) {
        toast.success(`Selected customer "${cust.name}". Details auto-filled.`);
      }
    },
    [leadSources]
  );

  const handleClearCustomer = useCallback(() => {
    setSelectedCustomer(null);
    setMatchedLead(null);
    setLinkedLeadId("");
    setCustomerName("");
    setCustomerPhone("");
    setAddress("");
    const defaultSource =
      leadSources.find((s) => s.isDefault) ||
      leadSources.find((s) => s.name.toLowerCase().includes("whatsapp")) ||
      leadSources[0];
    if (defaultSource) {
      setLeadSource(defaultSource.id);
    } else {
      setLeadSource("");
    }
  }, [leadSources]);

  // Recognize existing organization lead when entering a 10-digit phone number
  useEffect(() => {
    if (isEditMode || selectedCustomer) {
      setMatchedLead(null);
      return;
    }
    const digits = customerPhone.replace(/\D/g, "").slice(-10);
    if (digits.length !== 10) {
      setMatchedLead(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCheckingLeadPhone(true);
      try {
        const res = await leadService.getLeads({ search: digits, limit: 10 });
        if (cancelled) return;
        const leads = Array.isArray(res?.data) ? res.data : [];
        const match = leads.find((l: LeadApiItem) => {
          const leadDigits = String(l.phone || "").replace(/\D/g, "").slice(-10);
          return leadDigits === digits;
        });
        if (match) {
          const leadDisplayName =
            match.customerName || (match as unknown as { name?: string }).name || "";
          setMatchedLead(match);
          setLinkedLeadId(match.id);
          if (leadDisplayName) {
            setCustomerName((prev) => (prev.trim() ? prev : leadDisplayName));
          }
          if (match.address) {
            setAddress((prev) => (prev.trim() ? prev : match.address || ""));
          }
          if (match.leadSourceId) {
            setLeadSource((prev) => prev || match.leadSourceId || "");
          }
        } else {
          setMatchedLead(null);
        }
      } catch {
        if (!cancelled) setMatchedLead(null);
      } finally {
        if (!cancelled) setCheckingLeadPhone(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [customerPhone, isEditMode, selectedCustomer]);

  // Initial lookup by query params
  useEffect(() => {
    if (allCustomers.length === 0) return;
    if (search.customerId) {
      const found = allCustomers.find((c) => c.id === search.customerId);
      if (found) applyCustomerSelection(found, false);
    } else if (search.name && !selectedCustomer) {
      const found = allCustomers.find((c) => c.name.toLowerCase() === search.name!.toLowerCase());
      if (found) setSelectedCustomer(found);
    }
  }, [allCustomers, search.customerId, search.name, selectedCustomer, applyCustomerSelection]);

  // Filter existing customers
  const filteredCustomers = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    if (!q) return allCustomers.slice(0, 8);
    return allCustomers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone && c.phone.includes(q)) ||
          (c.city && c.city.toLowerCase().includes(q)) ||
          (c.id && c.id.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [allCustomers, customerName]);

  // Recalculates all items when switching tax mode (Included vs Excluded)
  const handleGstOptionChange = (newOption: "Included" | "Excluded") => {
    setGstOption(newOption);
    setItems((prev) =>
      prev.map((row) => calculateRowWithUpdates(row, {}, newOption))
    );
  };

  // Quick Action: Bulk apply standard GST rate to all line items
  const handleApplyGstToAll = (rate: number) => {
    setItems((prev) =>
      prev.map((row) => calculateRowWithUpdates(row, { gstRate: rate }, gstOption))
    );
    toast.success(`Applied ${rate}% GST to all items`);
  };

  const handleAddItemRow = useCallback(() => {
    setItems((prev) => [
      ...prev,
      calculateRow({ product: "", hsn: "", discountType: "amount", discountValue: 0 }, gstOption),
    ]);
  }, [gstOption]);

  const handleRemoveItemRow = useCallback((index: number) => {
    setItems((prev) =>
      prev.length === 1
        ? (toast.warning("At least one item is required."), prev)
        : prev.filter((_, i) => i !== index)
    );
  }, []);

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

    // Calculate quotation-level additional discount
    let extraDiscountAmount = 0;
    if (extraDiscountValue > 0) {
      extraDiscountAmount =
        extraDiscountType === "percent"
          ? Math.round((discountBase * Math.min(100, extraDiscountValue)) / 100)
          : Math.min(discountBase, extraDiscountValue);
    }

    const netProductValue = Math.max(0, discountBase - extraDiscountAmount);
    const discountRatio = discountBase > 0 ? netProductValue / discountBase : 1;

    // Group by GST rate to generate clean multi-slab breakdown
    const isIntraState = supplyType === "intra";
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

    const slabBreakdown: TaxSlabSummary[] = Object.keys(slabMap)
      .map(Number)
      .sort((a, b) => b - a) // 28%, 18%, 12%, 5%, 0%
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

    const rawGrandTotal = gstOption === "Included" ? netProductValue : netTaxableSubtotal + totalTax;
    const finalRoundedGrandTotal = Math.round(rawGrandTotal);
    const roundOff = Math.round((finalRoundedGrandTotal - rawGrandTotal) * 100) / 100;

    const totalOverallSavings = Math.max(0, totalGrossMrp - finalRoundedGrandTotal);
    const savingsPercent =
      totalGrossMrp > 0 ? Math.round((totalOverallSavings / totalGrossMrp) * 100) : 0;

    // Check if multiple distinct active tax rates exist
    const distinctActiveRates = slabBreakdown.filter((s) => s.taxableValue > 0).map((s) => s.rate);
    const isMultiRate = distinctActiveRates.length > 1;

    return {
      totalGrossMrp,
      discountBase,
      totalItemsOfferSubtotal,
      totalItemDiscounts,
      extraDiscountAmount,
      netProductValue,
      netTaxableSubtotal,
      totalTax,
      totalCgst,
      totalSgst,
      totalIgst,
      slabBreakdown,
      isMultiRate,
      rawGrandTotal,
      roundOff,
      grandTotal: finalRoundedGrandTotal,
      totalOverallSavings,
      savingsPercent,
    };
  }, [items, extraDiscountType, extraDiscountValue, supplyType, gstOption]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return toast.error("Customer Name is required");
    if (!customerPhone.trim()) return toast.error("Customer Phone is required");

    const validItems = items.filter((item) => Boolean(item.product && item.product.trim()));
    if (validItems.length === 0) {
      return toast.error("Please add at least one valid product item to the quotation");
    }

    for (const item of validItems) {
      if (item.quantity <= 0) {
        return toast.error(`Quantity for "${item.product}" must be at least 1`);
      }
      if (item.mrp < 0) {
        return toast.error(`Price for "${item.product}" cannot be negative`);
      }
    }

    const qDate = toSafeDate(quoteDate) || new Date();
    const vDate = toSafeDate(validUntil) || new Date();
    const quoteDateSec = Math.floor(qDate.getTime() / 1000);
    const validUntilSec = Math.floor(vDate.getTime() / 1000);

    if (validUntilSec < quoteDateSec) {
      return toast.error("Validity date cannot be earlier than Quotation date");
    }

    const effLeadSourceId =
      sourceType === "lead_source" ? (selectedLeadSourceObj?.id || leadSource) : null;
    if (sourceType === "referral") {
      if (!referralId) {
        return toast.error("Please select a Referral");
      }
    } else if (!effLeadSourceId) {
      return toast.error("Please select a Lead Source");
    }

    if (isReferenceLeadSource && !referrerName.trim()) {
      return toast.error("Referrer Name is required for Referral lead source");
    }

    const apiItems: QuotationItemInput[] = validItems.map((item) => {
      const discountAmount = Math.max(0, item.mrp - item.offerPrice);
      const discountPercent =
        item.mrp > 0
          ? Number((((item.mrp - item.offerPrice) / item.mrp) * 100).toFixed(2))
          : 0;
      const gstRate = item.gstRate !== undefined ? Number(item.gstRate) : 0;
      const taxOptionMatch = taxOptions.find((t) => t.rate === gstRate);
      const taxId = item.taxId || taxOptionMatch?.id || null;

      return {
        productId: item.productId || null,
        productName: item.product.trim(),
        hsn: item.hsn?.trim() || "8421",
        taxId,
        quantity: Number(item.quantity) || 1,
        mrp: Number(item.mrp) || 0,
        discountType: item.discountType === "amount" ? "amount" : "percent",
        discountValue: Number(item.discountValue) || 0,
        offerPrice: Number(item.offerPrice) || 0,
        discountAmount: Number(discountAmount.toFixed(2)),
        discountPercent: Number(discountPercent.toFixed(2)),
        gstRate,
        taxableAmount: Number(item.taxableAmount.toFixed(2)),
        taxAmount: Number(item.taxAmount.toFixed(2)),
        lineTotal: Number(item.total.toFixed(2)),
      };
    });

    const payload: CreateQuotationInput = {
      customerId: selectedCustomer?.id || null,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      address: address.trim() || null,
      sourceType,
      leadSourceId: sourceType === "lead_source" ? effLeadSourceId : null,
      referralId: sourceType === "referral" ? referralId : null,
      referrerName: isReferenceLeadSource && referrerName.trim() ? referrerName.trim() : null,
      referrerPhone: isReferenceLeadSource && referrerPhone.trim() ? referrerPhone.trim() : null,
      leadId: linkedLeadId || (search.leadId as string) || null,
      quoteDate: quoteDateSec,
      validUntil: validUntilSec,
      gstOption: (gstOption.toLowerCase() === "included" ? "included" : "excluded"),
      extraDiscountType: extraDiscountType === "amount" ? "amount" : "percent",
      extraDiscountValue: Number(extraDiscountValue) || 0,
      grossMrp: Number(calculations.totalGrossMrp.toFixed(2)),
      itemDiscountAmount: Number(calculations.totalItemDiscounts.toFixed(2)),
      overallDiscountAmount: Number(calculations.extraDiscountAmount.toFixed(2)),
      netTaxableAmount: Number(calculations.netTaxableSubtotal.toFixed(2)),
      taxAmount: Number(calculations.totalTax.toFixed(2)),
      cgstAmount: Number(calculations.totalCgst.toFixed(2)),
      sgstAmount: Number(calculations.totalSgst.toFixed(2)),
      igstAmount: Number(calculations.totalIgst.toFixed(2)),
      roundOff: Number(calculations.roundOff.toFixed(2)),
      grandTotal: Number(calculations.grandTotal.toFixed(2)),
      ...(selectedStatusId ? { quotationStatusId: selectedStatusId } : {}),
      items: apiItems,
    };

    try {
      setSubmitting(true);
      const targetId = editingQuotationId || quotationIdToEdit;
      const savedQuotation = isEditMode && targetId
        ? await quotationService.updateQuotation(targetId, payload)
        : await quotationService.createQuotation(payload);
      const displayId = savedQuotation.code || savedQuotation.id;

      // Sync with local cache for instant detail page loading & list cache
      if (typeof window !== "undefined") {
        const detailData = {
          id: displayId,
          code: savedQuotation.code,
          apiId: savedQuotation.id,
          customer: savedQuotation.customerName,
          customerId: savedQuotation.customerId || undefined,
          phone: savedQuotation.customerPhone,
          customerPhone: savedQuotation.customerPhone,
          source:
            sourceType === "referral"
              ? (savedQuotation.referral?.name || referralLabel || "Referral")
              : (savedQuotation.leadSource?.name || selectedLeadSourceObj?.name || leadSource),
          leadSourceId: payload.leadSourceId ?? undefined,
          leadId: savedQuotation.leadId || undefined,
          referrerName: savedQuotation.referrerName || undefined,
          referrerPhone: savedQuotation.referrerPhone || undefined,
          address: savedQuotation.address || "",
          date: formatDateISO(toSafeDate(savedQuotation.quoteDate) || new Date()),
          validUntil: formatDateISO(toSafeDate(savedQuotation.validUntil) || new Date()),
          amount: savedQuotation.grandTotal,
          grossAmount: savedQuotation.grossMrp,
          discountAmount: savedQuotation.itemDiscountAmount + savedQuotation.overallDiscountAmount,
          status: savedQuotation.status?.name || "Sent",
          gstOption: savedQuotation.gstOption === "included" ? "Included" : "Excluded",
          supplyType,
          netTaxableAmount: savedQuotation.netTaxableAmount,
          taxAmount: savedQuotation.taxAmount,
          cgstAmount: savedQuotation.cgstAmount,
          sgstAmount: savedQuotation.sgstAmount,
          igstAmount: savedQuotation.igstAmount,
          roundOff: savedQuotation.roundOff,
          terms,
          itemsList: (savedQuotation.items && savedQuotation.items.length > 0 ? savedQuotation.items : apiItems).map((item, idx) => ({
            id: ("id" in item && typeof item.id === "string" ? item.id : "") || String(idx + 1),
            productId: item.productId || undefined,
            name: item.productName || `Product ${idx + 1}`,
            hsn: item.hsn,
            qty: item.quantity,
            mrp: item.mrp,
            discountType: item.discountType,
            discountValue: item.discountValue,
            discountAmount: item.discountAmount,
            discountPercent: item.discountPercent,
            rate: item.offerPrice ?? item.mrp,
            gstRate: item.gstRate,
            taxableAmount: item.taxableAmount,
            taxAmount: item.taxAmount,
            total: item.lineTotal,
          })),
        };

        localStorage.setItem(`quotation_${savedQuotation.id}`, JSON.stringify(detailData));
        if (savedQuotation.code) {
          localStorage.setItem(`quotation_${savedQuotation.code}`, JSON.stringify(detailData));
        }
        const list = JSON.parse(localStorage.getItem("quotations_list") || "[]");
        if (isEditMode) {
          const idx = list.findIndex(
            (q: { id?: string; code?: string; apiId?: string }) =>
              q.id === targetId || q.code === targetId || q.apiId === targetId
          );
          if (idx !== -1) {
            list[idx] = detailData;
          } else {
            list.unshift(detailData);
          }
        } else {
          list.unshift(detailData);
        }
        const listKey = getOrgScopedStorageKey("quotations_list");
        if (listKey) {
          localStorage.setItem(listKey, JSON.stringify(list));
        }
      }

      toast.success(`Quotation ${displayId} ${isEditMode ? "updated" : "created"} successfully!`);
      const navId = savedQuotation.id || displayId;
      if (!isEditMode) {
        router.navigate({
          to: "/quotations/$id",
          params: { id: navId },
          search: { backTo: "/quotations" } as Record<string, string>,
          replace: true,
        });
      } else {
        router.navigate({ to: "/quotations/$id", params: { id: navId } });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to ${isEditMode ? "update" : "create"} quotation: ${message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const canAddRow = useMemo(
    () => items.length === 0 || items.every((i) => Boolean(i.productId || (i.product && i.product.trim() !== ""))),
    [items]
  );

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton
            fallbackTo={
              isEditMode && (editingQuotationId || quotationIdToEdit)
                ? `/quotations/${editingQuotationCode || editingQuotationId || quotationIdToEdit}`
                : "/quotations"
            }
          />
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-tight">
              {isEditMode ? "Edit Quotation / Estimate" : "Create Quotation / Estimate"}
            </span>
            {isEditMode && (editingQuotationCode || quotationIdToEdit) && (
              <Badge variant="outline" className="font-mono text-xs border-primary/30 text-primary">
                #{editingQuotationCode || quotationIdToEdit}
              </Badge>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 pb-28">
        {loadingExistingQuote && (
          <div className="flex items-center gap-2.5 p-3.5 bg-primary/10 border border-primary/20 rounded-lg text-primary text-xs font-medium">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>Loading quotation #{editingQuotationCode || quotationIdToEdit} details from API...</span>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Section 1: Customer Profile Details */}
          <SectionCard
            icon={Building2}
            title="1. Customer & Lead Logistics"
            accentClass="bg-primary/5 text-primary"
            rightAction={
              selectedCustomer ? (
                <Badge
                  variant="outline"
                  className="bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-400 gap-1.5 text-xs font-semibold py-1 px-2.5 shadow-2xs"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Existing Customer Linked</span>
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 gap-1.5 text-xs font-semibold py-1 px-2.5 shadow-2xs"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>New / Prospect Customer</span>
                </Badge>
              )
            }
          >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Customer / Company Name Combobox & Search */}
                <div className="space-y-1.5 relative" ref={customerDropdownRef}>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      Customer / Company Name <span className="text-destructive">*</span>
                    </label>
                    <span className="text-[11px] text-muted-foreground">
                      Type new name or select existing
                    </span>
                  </div>

                  <div className="relative flex items-center">
                    <Input
                      placeholder="Type customer name or search existing..."
                      value={customerName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomerName(val);
                        if (selectedCustomer && val !== selectedCustomer.name) {
                          setSelectedCustomer(null);
                        }
                        setCustomerDropdownOpen(true);
                      }}
                      onFocus={() => setCustomerDropdownOpen(true)}
                      required
                      className="pr-20 font-medium"
                    />
                    <div className="absolute right-1.5 flex items-center gap-1">
                      {customerName && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomerName("");
                            setSelectedCustomer(null);
                          }}
                          className="p-1 text-muted-foreground hover:text-foreground rounded-sm hover:bg-muted transition-colors cursor-pointer"
                          title="Clear name"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCustomerDropdownOpen((prev) => !prev)}
                        className="p-1 text-muted-foreground hover:text-foreground rounded-sm hover:bg-muted transition-colors cursor-pointer"
                        title="Toggle customer list"
                      >
                        <ChevronsUpDown className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Autocomplete Dropdown List */}
                  {customerDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-popover text-popover-foreground rounded-lg border shadow-xl z-50 max-h-72 overflow-y-auto divide-y divide-border/60 animate-in fade-in-50 zoom-in-95 duration-150">
                      <div className="p-2 bg-muted/50 text-[11px] font-bold text-muted-foreground flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-primary" />
                          Existing Customers ({allCustomers.length})
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Click to auto-fill details
                        </span>
                      </div>

                      <div className="p-1 space-y-0.5">
                        {filteredCustomers.length > 0 ? (
                          filteredCustomers.map((c) => {
                            const isSelected = selectedCustomer?.id === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => applyCustomerSelection(c)}
                                className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors flex items-center justify-between gap-2 hover:bg-accent hover:text-accent-foreground cursor-pointer ${
                                  isSelected ? "bg-primary/10 font-semibold text-primary" : ""
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 font-bold">
                                    <Building2 className="h-3.5 w-3.5" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-foreground truncate flex items-center gap-1.5">
                                      <span>{c.name}</span>
                                      <span className="text-[10px] font-mono text-muted-foreground">
                                        ({c.id})
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5 truncate">
                                      <span className="flex items-center gap-1">
                                        <Phone className="h-2.5 w-2.5" /> {c.phone}
                                      </span>
                                      {c.city && (
                                        <span className="flex items-center gap-1">
                                          <MapPin className="h-2.5 w-2.5" /> {c.city}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {c.customerCategory && (
                                    <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                                      {c.customerCategory}
                                    </Badge>
                                  )}
                                  {isSelected && <Check className="h-4 w-4 text-primary" />}
                                </div>
                              </button>
                            );
                          })
                        ) : (
                          <div className="p-3 text-center text-xs text-muted-foreground">
                            No existing customer found matching "{customerName}".
                          </div>
                        )}
                      </div>

                      {customerName.trim() && (
                        <div className="p-1.5 bg-muted/30 border-t">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(null);
                              setCustomerDropdownOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-md text-xs font-medium text-primary hover:bg-primary/10 transition-colors flex items-center gap-2 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Use "<strong>{customerName}</strong>" as New Customer</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Customer Selection Info Pill / Banner */}
                  {selectedCustomer && (
                    <div className="flex items-center justify-between p-2 rounded-md bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 animate-in fade-in duration-200">
                      <div className="flex items-center gap-2 min-w-0">
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">
                          Auto-filled from <strong>{selectedCustomer.name}</strong> ({selectedCustomer.id})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearCustomer}
                        className="text-[11px] text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 underline font-medium shrink-0 ml-2 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                <Field label="Customer Phone Number" required>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter 10-digit Phone"
                    value={customerPhone}
                    onChange={(e) => {
                      const nextPhone = sanitizePhoneInput(e.target.value);
                      setCustomerPhone(nextPhone);
                      if (nextPhone.replace(/\D/g, "").length < 10) {
                        setMatchedLead(null);
                      }
                    }}
                    required
                  />
                  {checkingLeadPhone && (
                    <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Checking existing leads...
                    </p>
                  )}
                  {matchedLead && !selectedCustomer && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 rounded-md border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-blue-700 dark:text-blue-300">
                          Existing Lead Recognized:
                        </span>{" "}
                        <span className="font-medium text-foreground">
                          {matchedLead.customerName}
                        </span>
                        {matchedLead.code && (
                          <span className="ml-1 text-[11px] text-muted-foreground">
                            ({matchedLead.code})
                          </span>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px] shrink-0 border-blue-500/40 bg-background hover:bg-blue-500/10"
                        onClick={() => {
                          setLinkedLeadId(matchedLead.id);
                          if (matchedLead.customerName) {
                            setCustomerName(matchedLead.customerName);
                          }
                          if (matchedLead.address) {
                            setAddress(matchedLead.address);
                          }
                          if (matchedLead.leadSourceId) {
                            setLeadSource(matchedLead.leadSourceId);
                          }
                          toast.success(`Linked existing lead "${matchedLead.customerName}"`);
                        }}
                      >
                        {linkedLeadId === matchedLead.id ? "Linked" : "Apply Lead"}
                      </Button>
                    </div>
                  )}
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Lead Source / Referral" required>
                  <CombinedLeadSourceSelect
                    sourceType={sourceType}
                    leadSourceId={sourceType === "lead_source" ? (selectedLeadSourceObj?.id || leadSource || null) : null}
                    referralId={sourceType === "referral" ? (referralId || null) : null}
                    fallbackLabel={sourceType === "referral" ? (referralLabel || null) : (selectedLeadSourceObj?.name || null)}
                    onChange={(sel) => {
                      setSourceType(sel.sourceType);
                      if (sel.sourceType === "referral" && sel.referralId) {
                        setReferralId(sel.referralId);
                        setReferralLabel(sel.label || "");
                        setLeadSource("");
                      } else {
                        setReferralId("");
                        setReferralLabel("");
                        setLeadSource(sel.leadSourceId || "");
                      }
                    }}
                    className="h-10 text-sm bg-background"
                  />
                </Field>

                <Field label="Quotation Date" required>
                  <Input
                    type="date"
                    value={quoteDate}
                    onChange={(e) => setQuoteDate(e.target.value)}
                    required
                  />
                </Field>
              </div>

              {/* Conditional Referrer details */}
              {isReferenceLeadSource && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-3 rounded-lg bg-muted/30 animate-in fade-in duration-200">
                  <Field label="Referrer Name" required>
                    <Input
                      placeholder="Name of Referrer"
                      value={referrerName}
                      onChange={(e) => setReferrerName(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Referrer Phone" required>
                    <Input
                      placeholder="Phone of Referrer"
                      value={referrerPhone}
                      onChange={(e) => setReferrerPhone(e.target.value)}
                      required
                    />
                  </Field>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Validity Date" required>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Address" required>
                  <Input
                    placeholder="Billing / Installation Address details"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </Field>
              </div>
          </SectionCard>

          {/* Section 2: Items Table with Product-Level GST & Discount Support */}
          <SectionCard
            icon={ClipboardList}
            title="2. Product / Service Line Items & Pricing"
            accentClass="bg-emerald-500/5 text-emerald-700"
            rightAction={
              <div className="flex items-center gap-2.5">
                {/* Segmented GST Mode Toggle */}
                <div className="inline-flex rounded-lg border border-input p-0.5 bg-muted/50 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => handleGstOptionChange("Included")}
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
                    onClick={() => handleGstOptionChange("Excluded")}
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
                {items.map((row, idx) => {
                  const discountSaved = Math.max(0, row.mrp - row.offerPrice);
                  const hasProduct = Boolean(row.productId || (row.product && row.product.trim() !== ""));

                  return (
                    <div
                      key={idx}
                      className="p-3.5 sm:p-4 rounded-xl border bg-card/60 hover:bg-card hover:border-primary/40 hover:shadow-sm transition-all space-y-3 group"
                    >
                      {/* Top Tier: Product / Service Name (FULL WIDTH) + # Index + Remove Button */}
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center justify-center h-8 w-8 rounded-lg bg-muted text-muted-foreground font-mono text-xs font-bold shrink-0 border shadow-2xs">
                          #{idx + 1}
                        </span>

                        <div className="flex-1 min-w-0">
                          <ProductSelectCombobox
                            value={row.productId}
                            valueName={row.product}
                            products={products}
                            loading={loadingMasters}
                            placeholder="Select or search product / service from catalog..."
                            searchPlaceholder="Search product by name, SKU, or category..."
                            allowClear={true}
                            showPrice={true}
                            showCode={true}
                            showCategory={true}
                            className="w-full text-xs font-semibold bg-background shadow-2xs"
                            onClear={() => {
                              handleUpdateItem(idx, {
                                productId: "",
                                product: "",
                                mrp: 0,
                                offerPrice: 0,
                                discountValue: 0,
                                taxableAmount: 0,
                                taxAmount: 0,
                                total: 0,
                              });
                            }}
                            onSelect={async (selectedProd) => {
                              const initialGst = selectedProd.gstRate;
                              const newRow = calculateRowFromProduct(
                                selectedProd,
                                row.quantity,
                                selectedProd.hsn,
                                gstOption,
                                initialGst
                              );
                              handleUpdateItem(idx, newRow);

                              // Query backend API to ensure the latest live GST slab is retrieved for this product
                              if (selectedProd.id) {
                                try {
                                  const liveProd = await mastersService.getById("products", selectedProd.id);
                                  if (liveProd) {
                                    let apiGst: number | undefined = undefined;
                                    if (liveProd.rate !== undefined && liveProd.rate !== null && !isNaN(Number(liveProd.rate))) {
                                      apiGst = Number(liveProd.rate);
                                    } else if (liveProd.gstRate !== undefined && liveProd.gstRate !== null && !isNaN(Number(liveProd.gstRate))) {
                                      apiGst = Number(liveProd.gstRate);
                                    } else if (liveProd.taxRate !== undefined && liveProd.taxRate !== null && !isNaN(Number(liveProd.taxRate))) {
                                      apiGst = Number(liveProd.taxRate);
                                    } else if (typeof liveProd.tax === "object" && liveProd.tax !== null && "rate" in liveProd.tax) {
                                      apiGst = Number((liveProd.tax as { rate?: number }).rate);
                                    } else if (liveProd.taxId && taxRateMapRef.current[liveProd.taxId] !== undefined) {
                                      apiGst = taxRateMapRef.current[liveProd.taxId];
                                    } else if (liveProd.taxId) {
                                      try {
                                        const liveTax = await mastersService.getById("taxes", liveProd.taxId);
                                        if (liveTax && liveTax.rate !== undefined && !isNaN(Number(liveTax.rate))) {
                                          apiGst = Number(liveTax.rate);
                                          taxRateMapRef.current[liveProd.taxId] = apiGst;
                                        }
                                      } catch {
                                        // fallback
                                      }
                                    }

                                    if (apiGst !== undefined && apiGst !== initialGst) {
                                      handleUpdateItem(idx, { gstRate: apiGst });
                                    }
                                  }
                                } catch {
                                  // Silently continue if network fails
                                }
                              }
                            }}
                          />
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItemRow(idx)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer transition-colors"
                          title="Remove line item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Bottom Tier: All Remaining Pricing, Quantity, Discount & Tax Fields */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-12 gap-3 pt-2.5 border-t border-border/60 items-end">
                        {/* 1. HSN / SAC Code (lg: 1 col) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-1 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block">
                            HSN/SAC
                          </label>
                          <Input
                            type="text"
                            placeholder="8421"
                            disabled={!hasProduct}
                            value={extractSafeString(row.hsn as StringOrRecord, "")}
                            onChange={(e) => handleUpdateItem(idx, { hsn: e.target.value })}
                            className="h-9 font-mono text-center text-xs uppercase bg-background shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                          />
                        </div>

                        {/* 2. Quantity with Stepper (- 4 +) (lg: 2 cols) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block text-center">
                            Qty
                          </label>
                          <div
                            className={cn(
                              "h-9 w-full rounded-md border border-input bg-background flex items-center shadow-2xs overflow-hidden focus-within:ring-1 focus-within:ring-ring transition-opacity",
                              !hasProduct && "opacity-50 pointer-events-none bg-muted/40 cursor-not-allowed"
                            )}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateItem(idx, {
                                  quantity: Math.max(1, (row.quantity || 1) - 1),
                                })
                              }
                              disabled={!hasProduct || row.quantity <= 1}
                              className="h-full w-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted active:bg-muted/80 disabled:opacity-30 disabled:pointer-events-none transition-colors border-r cursor-pointer shrink-0"
                              title="Decrease quantity"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min="1"
                              disabled={!hasProduct}
                              value={row.quantity}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                })
                              }
                              className="h-full w-full min-w-0 text-center text-xs font-black bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none px-1 disabled:cursor-not-allowed"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateItem(idx, {
                                  quantity: (row.quantity || 1) + 1,
                                })
                              }
                              disabled={!hasProduct}
                              className="h-full w-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted active:bg-muted/80 disabled:opacity-30 disabled:pointer-events-none transition-colors border-l cursor-pointer shrink-0"
                              title="Increase quantity"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {/* 3. Unit MRP (lg: 2 cols) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block text-right">
                            Unit MRP (₹)
                          </label>
                          <Input
                            type="number"
                            min="0"
                            disabled={!hasProduct}
                            placeholder="0"
                            value={hasProduct ? (row.mrp || 0) : ""}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                mrp: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="h-9 text-right text-xs bg-background shadow-2xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                          />
                        </div>

                        {/* 4. Discount (lg: 3 cols) */}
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

                        {/* 5. GST Slab & Live Tax (lg: 2 cols) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-muted-foreground">GST Slab</span>
                            {hasProduct && row.taxAmount > 0 && (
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
                            disabled={!hasProduct}
                            value={hasProduct && row.gstRate !== undefined ? String(row.gstRate) : undefined}
                            onValueChange={(val) =>
                              handleUpdateItem(idx, {
                                gstRate: val === "__none__" ? undefined : isNaN(parseFloat(val)) ? 0 : parseFloat(val),
                              })
                            }
                          >
                            <SelectTrigger
                              className={cn(
                                "h-9 w-full text-xs font-bold bg-background shadow-2xs",
                                (!hasProduct || row.gstRate === undefined) && "text-muted-foreground font-normal"
                              )}
                            >
                              <SelectValue placeholder={loadingMasters ? "Loading GST..." : "Select GST Slab..."} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">
                                <span className="text-muted-foreground">Select GST Slab...</span>
                              </SelectItem>
                              {taxOptions.map((opt) => (
                                <SelectItem key={opt.id || String(opt.rate)} value={String(opt.rate)}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                              {row.gstRate !== undefined && !taxOptions.some((o) => o.rate === row.gstRate) && (
                                <SelectItem value={String(row.gstRate)}>{row.gstRate}% GST (Custom)</SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* 6. Line Total (lg: 2 cols) */}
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
                })}
              </div>

              {/* Add Row Button & Quick Slabs Bar */}
              <div className="flex items-center justify-between pt-1 flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canAddRow}
                  onClick={handleAddItemRow}
                  className="gap-1.5 font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  title={!canAddRow ? "Please select a product first before adding another row" : "Add Product / Spare Row"}
                >
                  <Plus className="h-4 w-4" />
                  Add Product / Spare Row
                </Button>

                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{items.length} {items.length === 1 ? "item" : "items"} in quotation</span>
                </div>
              </div>
          </SectionCard>

          {/* Section 3: Discounts & Summary */}
          <SectionCard
            icon={Percent}
            title="3. Discounts, Terms & Financial Summary"
            accentClass="bg-amber-500/5 text-amber-700"
          >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left (7 cols): Controls & Configuration */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Additional Quote-Level Discount */}
                  <div className="p-4 rounded-xl border bg-muted/20">
                    <DiscountInput
                      variant="breakdown"
                      size="md"
                      label="Additional Quotation Discount"
                      type={extraDiscountType}
                      value={extraDiscountValue || 0}
                      onTypeChange={setExtraDiscountType}
                      onValueChange={setExtraDiscountValue}
                      savedAmount={calculations.extraDiscountAmount}
                      hint="Quotation discount is distributed proportionally across item taxable bases before GST calculation."
                      className="border-0 pt-0"
                    />
                  </div>

                  {/* Notes / Terms */}
                  <Field label="Quotation Notes / Terms & Conditions">
                    <Textarea
                      placeholder="Terms of payment, dispatch, warranty rules..."
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      rows={3}
                      className="text-xs leading-relaxed font-sans bg-background"
                    />
                  </Field>
                </div>

                {/* Right (5 cols): Modern High-Contrast Financial Summary Box */}
                <div className="lg:col-span-5 border rounded-2xl p-5 bg-card space-y-4 shadow-md sticky top-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <span className="text-xs uppercase font-extrabold text-foreground tracking-wider flex items-center gap-1.5">
                      <Calculator className="h-4 w-4 text-primary" />
                      Financial Summary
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

                  {/* Gross MRP */}
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">
                      {gstOption === "Included" ? "Subtotal Gross Value (MRP)" : "List Price / Gross Total"}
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

                  {/* Extra Quote Discount */}
                  {calculations.extraDiscountAmount > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-600 font-semibold pl-2.5 border-l-2 border-emerald-500">
                      <span>Quotation Discount</span>
                      <span>- ₹ {calculations.extraDiscountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}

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

                  {/* Grand Total */}
                  <div className="flex justify-between items-center pt-2 border-t-2 font-black text-foreground">
                    <div className="space-y-0.5">
                      <span className="text-sm block">Grand Total</span>
                      {gstOption === "Included" && (
                        <span className="text-[10px] font-normal text-muted-foreground block">
                          (Net Value with GST Included)
                        </span>
                      )}
                    </div>
                    <span className="text-2xl font-black text-primary tracking-tight">
                      ₹ {calculations.grandTotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Total Savings Banner */}
                  {calculations.totalOverallSavings > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center justify-between shadow-2xs">
                      <span className="flex items-center gap-1.5 font-bold">
                        <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>Total Client Savings</span>
                      </span>
                      <span className="font-black text-sm">
                        ₹ {calculations.totalOverallSavings.toLocaleString("en-IN")} ({calculations.savingsPercent}%)
                      </span>
                    </div>
                  )}
                </div>
              </div>
          </SectionCard>

          {/* Form Actions footer */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: isEditMode && (editingQuotationId || quotationIdToEdit) ? `/quotations/${editingQuotationCode || editingQuotationId || quotationIdToEdit}` : "/quotations" })}
              className="cursor-pointer font-bold border-border/70 hover:bg-muted"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={submitting || loadingExistingQuote}
              className="font-bold gap-1.5 cursor-pointer px-6 bg-primary hover:bg-primary/95 text-white shadow-md disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{isEditMode ? "Updating Quotation..." : "Creating Quotation..."}</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{isEditMode ? "Update Quotation" : "Save Quotation"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
