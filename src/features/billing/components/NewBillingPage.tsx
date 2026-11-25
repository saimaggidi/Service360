import { useRouter, useSearch } from "@tanstack/react-router";
import { useState, useMemo, useRef, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BalanceDueModal, type BalanceDueConfirmData } from "@/components/shared";
import {
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  Save,
  FileText,
  Building2,
  Building,
  Check,
  ClipboardList,
  MessageSquare,
  CreditCard,
  X,
  RotateCcw,
  User,
  Phone,
  Image as ImageIcon,
  Upload,
  Barcode,
  ScanBarcode,
  Search,
  Sparkles,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateISO, formatDisplayDate, toSafeDate } from "@/lib/date-utils";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";
import { DiscountInput } from "@/components/shared";
import { mastersService } from "@/features/masters/services/masters.service";
import { customerService } from "@/features/customers/services/customer.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { customerSparePartService } from "@/features/customers/services/customer-spare-part.service";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import type { InvoiceCategory } from "@/types/invoice.types";
import { salesService } from "@/features/sales/services/sales.service";
import type { MasterRecord, MasterListResult, MasterOptionItem, ItemSearchResultItem } from "@/types/masters.types";
import type { CustomerOptionItem } from "@/types/customer.types";
import type { CreateSalesOrderInput, SalesOrderItemInput, SalesOrderPaymentInput, SalesOrderDetailDto } from "@/types/sales.types";

export type StringOrRecord =
  | string
  | number
  | boolean
  | null
  | undefined
  | Record<string, string | number | boolean | null | undefined>;

function extractMasterRecords(res: MasterListResult | MasterRecord[] | null | undefined): MasterRecord[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

function extractOptionRecords(
  res: MasterOptionItem[] | MasterListResult | MasterRecord[] | { data?: MasterOptionItem[] | MasterRecord[] } | null | undefined
): Array<MasterOptionItem | MasterRecord> {
  if (Array.isArray(res)) return res;
  const data = (res as { data?: MasterOptionItem[] | MasterRecord[] })?.data;
  return Array.isArray(data) ? (data as Array<MasterOptionItem | MasterRecord>) : [];
}

function parseTaxRate(t: MasterOptionItem | MasterRecord | QuotationTaxOption | Record<string, string | number | boolean | null | undefined> | null | undefined): number {
  if (!t || typeof t !== "object") return 0;
  const obj = t as { rate?: number | string; name?: string; taxName?: string; label?: string; code?: string };
  if (obj.rate !== undefined && !isNaN(Number(obj.rate))) return Number(obj.rate);
  const match = String(obj.name || obj.taxName || obj.label || obj.code || "").match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

export function resolveProductGstRate(
  prod: CatalogProductItem | MasterRecord | ItemSearchResultItem | Record<string, string | number | boolean | null | undefined>,
  taxRateMap?: Record<string, number>
): number | undefined {
  if (!prod || typeof prod !== "object") return undefined;
  const p = prod as Record<string, string | number | boolean | null | undefined | { rate?: number; taxRate?: number; name?: string; id?: string }>;
  const direct = p.gstRate ?? p.taxRate ?? p.rate;
  if (direct !== undefined && !isNaN(Number(direct))) return Number(direct);

  const taxObj = typeof p.tax === "object" && p.tax ? (p.tax as { rate?: number; taxRate?: number; name?: string; id?: string }) : undefined;
  const taxRate = taxObj?.rate ?? taxObj?.taxRate;
  if (taxRate !== undefined && !isNaN(Number(taxRate))) return Number(taxRate);

  const taxStr = String(taxObj?.name || p.tax || "").trim();
  const taxId = String(taxObj?.id || p.taxId || "");
  if (taxId && taxRateMap?.[taxId] !== undefined) return taxRateMap[taxId];
  if (taxStr && taxRateMap?.[taxStr] !== undefined) return taxRateMap[taxStr];
  if (taxStr && taxRateMap?.[taxStr.toLowerCase()] !== undefined) return taxRateMap[taxStr.toLowerCase()];

  const match = taxStr.match(/(\d+(?:\.\d+)?)\s*%/);
  if (match) return parseFloat(match[1]);

  const num = typeof p.tax === "number" ? p.tax : parseFloat(taxStr);
  return !isNaN(num) && num >= 0 && num <= 100 ? num : undefined;
}

export interface QuotationTaxOption {
  id: string;
  name: string;
  rate: number;
  label: string;
}

export interface BillingCustomer {
  id: string;
  name: string;
  phone?: string;
}

export interface LineItem {
  id: string;
  productId?: string;
  sparePartId?: string;
  serviceTypeId?: string;
  itemType?: "product" | "spare_part" | "service" | string;
  category?: string;
  name: string;
  sku: string;
  hsn: string;
  cost: number;        // Offer Price / Unit Price after item discount
  mrp: number;         // Unit MRP
  qty: number;
  discountType: "percent" | "amount";
  discountValue: number;
  offerPrice: number;
  tax?: number;        // GST Rate % (e.g. 18)
  taxId?: string;      // UUID of the tax record from backend
  taxAmount: number;   // Calculated Tax for this line
  subtotal: number;    // Taxable base (qty * offerPrice)
  total: number;       // Line total with GST (taxable + taxAmount)
}

export type AppliedPayment = { method: string; amount: number };

export interface BillingPaymentMode {
  id: string;
  name: string;
  code?: string;
  isDefault?: boolean;
}

export function createEmptyLineItem(): LineItem {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: undefined,
    sparePartId: undefined,
    serviceTypeId: undefined,
    itemType: "product",
    name: "",
    sku: "",
    hsn: "",
    cost: 0,
    mrp: 0,
    qty: 1,
    discountType: "amount",
    discountValue: 0,
    offerPrice: 0,
    tax: undefined,
    taxId: undefined,
    taxAmount: 0,
    subtotal: 0,
    total: 0,
  };
}

export function calculateLineItem(
  target: LineItem,
  updates: Partial<LineItem>,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const name = updates.name !== undefined ? updates.name : target.name;
  const productId = updates.productId !== undefined ? updates.productId : target.productId;
  const sparePartId = updates.sparePartId !== undefined ? updates.sparePartId : target.sparePartId;
  const serviceTypeId = updates.serviceTypeId !== undefined ? updates.serviceTypeId : target.serviceTypeId;
  const itemType = updates.itemType !== undefined ? updates.itemType : target.itemType;
  const taxId = updates.taxId !== undefined ? updates.taxId : target.taxId;
  const sku = updates.sku !== undefined ? updates.sku : target.sku;
  const hsn = updates.hsn !== undefined ? updates.hsn : target.hsn;
  const qty = Math.max(1, updates.qty ?? target.qty ?? 1);
  let mrp = Math.max(0, updates.mrp ?? target.mrp ?? 0);
  let discountType = updates.discountType ?? target.discountType ?? "amount";
  let discountValue = target.discountValue ?? 0;
  let offerPrice = target.offerPrice ?? target.cost ?? mrp;
  const tax = updates.tax !== undefined ? updates.tax : target.tax;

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
  // Case 2: Explicitly updated offerPrice / cost
  else if (updates.offerPrice !== undefined || updates.cost !== undefined) {
    const rawPrice = updates.offerPrice !== undefined ? updates.offerPrice : (updates.cost ?? 0);
    offerPrice = Math.max(0, rawPrice);
    if (offerPrice > mrp) {
      mrp = offerPrice;
      discountValue = 0;
    } else if (mrp > 0 && offerPrice < mrp) {
      discountValue =
        discountType === "amount"
          ? mrp - offerPrice
          : Number((((mrp - offerPrice) / mrp) * 100).toFixed(2));
    } else {
      discountValue = 0;
    }
  }
  // Case 3: Explicitly updated discountValue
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
  // Case 4: Explicitly updated MRP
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

  const rawLineAmount = qty * offerPrice;
  const effectiveGst = tax !== undefined ? Math.max(0, tax) : 0;
  let taxableAmount = 0;
  let taxAmount = 0;
  let total = 0;

  if (gstOption === "Included") {
    total = rawLineAmount;
    taxableAmount = effectiveGst > 0 ? Math.round((total / (1 + effectiveGst / 100)) * 100) / 100 : total;
    taxAmount = Math.round((total - taxableAmount) * 100) / 100;
  } else {
    taxableAmount = rawLineAmount;
    taxAmount = effectiveGst > 0 ? Math.round((taxableAmount * effectiveGst) / 100) : 0;
    total = taxableAmount + taxAmount;
  }

  return {
    id: target.id,
    productId,
    sparePartId,
    serviceTypeId,
    itemType,
    taxId,
    name,
    sku,
    hsn,
    cost: offerPrice,
    mrp,
    qty,
    discountType,
    discountValue,
    offerPrice,
    tax,
    taxAmount,
    subtotal: taxableAmount,
    total,
  };
}

export function resolveItemType(
  prod: CatalogProductItem | MasterRecord | ItemSearchResultItem | Record<string, string | number | boolean | null | undefined> | null | undefined
): "product" | "spare_part" | "service" {
  if (!prod || typeof prod !== "object") return "product";
  const p = prod as Record<string, string | number | boolean | null | undefined>;
  const cat = String(p.category || "").toLowerCase();
  const type = String(p.itemType || p.type || "").toLowerCase();
  const code = String(p.code || p.sku || "").toLowerCase();
  if (cat.includes("spare") || type.includes("spare") || code.startsWith("spr")) return "spare_part";
  if (cat.includes("service") || type.includes("service") || code.startsWith("srv")) return "service";
  return "product";
}

export function matchesItem(
  item: LineItem,
  candidate: { id?: string; code?: string; name?: string }
): boolean {
  if (candidate.id) {
    if (item.sparePartId && item.sparePartId === candidate.id) return true;
    if (item.serviceTypeId && item.serviceTypeId === candidate.id) return true;
    if (item.productId && item.productId === candidate.id) return true;
  }
  if (candidate.code && item.sku && item.sku.toLowerCase() === candidate.code.toLowerCase()) return true;
  if (candidate.name && item.name && item.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()) return true;
  return false;
}

export function populateItemFromCatalog(
  item: LineItem,
  prod: CatalogProductItem,
  defaultGstRate?: number,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const itemType = resolveItemType(prod);
  const rawMrp = Number(prod.mrp ?? 0);
  const rawPrice = Number(prod.price ?? prod.sellPrice ?? prod.cost ?? 0);
  let mrp = rawMrp > 0 ? rawMrp : rawPrice > 0 ? rawPrice : 0;
  const salePrice = rawPrice > 0 ? rawPrice : mrp;
  if (salePrice > mrp) {
    mrp = salePrice;
  }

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

  const gstRate =
    prod.gstRate !== undefined && !isNaN(Number(prod.gstRate))
      ? Number(prod.gstRate)
      : defaultGstRate;

  const qty = Math.max(1, item.qty || 1);
  const rawLineAmount = qty * offerPrice;
  const effectiveGst = gstRate !== undefined ? Math.max(0, gstRate) : 0;
  let taxableAmount = 0;
  let taxAmount = 0;
  let total = 0;

  if (gstOption === "Included") {
    total = rawLineAmount;
    taxableAmount = effectiveGst > 0 ? Math.round((total / (1 + effectiveGst / 100)) * 100) / 100 : total;
    taxAmount = Math.round((total - taxableAmount) * 100) / 100;
  } else {
    taxableAmount = rawLineAmount;
    taxAmount = effectiveGst > 0 ? Math.round((taxableAmount * effectiveGst) / 100) : 0;
    total = taxableAmount + taxAmount;
  }

  return {
    id: item.id || `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: itemType === "product" ? prod.id : undefined,
    sparePartId: itemType === "spare_part" ? prod.id : undefined,
    serviceTypeId: itemType === "service" ? prod.id : undefined,
    itemType,
    name: prod.name,
    sku: prod.code || "",
    hsn: prod.hsn || (itemType === "service" ? "9987" : "8421"),
    cost: offerPrice,
    mrp,
    qty,
    discountType,
    discountValue,
    offerPrice,
    tax: gstRate,
    taxId: prod.taxId,
    taxAmount,
    subtotal: taxableAmount,
    total,
  };
}

/* ──────────────── Section Card component ──────────────── */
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

/* ─────────────────── Field label helper ─────────────────── */
function FL({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground/70">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

export function NewBillingPage() {
  const router = useRouter();
  const search = (useSearch({ strict: false }) || {}) as { editId?: string; id?: string };
  const editId = search.editId || search.id || "";
  const isEditMode = Boolean(editId);

  const today = formatDateISO(new Date());

  // Master Data: Taxes, Products, Payment Modes & Customers from live backend
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductItem[]>([]);
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [customers, setCustomers] = useState<CustomerOptionItem[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const taxRateMapRef = useRef<Record<string, number>>({});
  const [existingOrder, setExistingOrder] = useState<SalesOrderDetailDto | null>(null);

  // Section 1: Customer Details
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderDate, setOrderDate] = useState(today);

  // Phase 3 Flow Orchestration: B2C vs B2B & Cart Item Discrimination
  const [customerSegment, setCustomerSegment] = useState<"B2C" | "B2B">("B2C");
  const [tradeName, setTradeName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [customerGstin, setCustomerGstin] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [createCustomerProfileForSpares, setCreateCustomerProfileForSpares] = useState(false);

  // Debounced customer search state
  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);
  const [customerSuggestions, setCustomerSuggestions] = useState<CustomerOptionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const mobileInputRef = useRef<HTMLInputElement>(null);
  const customerNameInputRef = useRef<HTMLInputElement>(null);
  const suggestionsContainerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Click outside to dismiss customer suggestions popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsContainerRef.current &&
        !suggestionsContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Cleanup pending search timeouts on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  // Customer Mobile Number change handler with 300ms debounce
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);

    // Clear previous customer ID when changing the mobile number
    if (customerId) {
      setCustomerId("");
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const trimmed = val.trim();
    if (!trimmed) {
      setCustomerSuggestions([]);
      setIsSearchingCustomer(false);
      setShowSuggestions(false);
      return;
    }

    setIsSearchingCustomer(true);
    setShowSuggestions(true);

    // Debounce search by 300ms
    searchTimeoutRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      searchAbortRef.current = abortCtrl;
      try {
        const cleanQuery = trimmed.replace(/\D/g, "");

        // 1. Live customer API search
        const apiResults = await customerService.getOptions(
          { search: trimmed },
          { signal: abortCtrl.signal }
        );

        if (abortCtrl.signal.aborted) return;

        // 2. Pre-fetched customer options search
        const localMatches = customers.filter((c) => {
          if (!c.name && !c.phone) return false;
          const cleanPhone = (c.phone || "").replace(/\D/g, "");
          const nameMatches = (c.name || "").toLowerCase().includes(trimmed.toLowerCase());
          const phoneMatches =
            cleanQuery.length > 0 &&
            cleanPhone.length > 0 &&
            (cleanPhone.includes(cleanQuery) || cleanQuery.includes(cleanPhone));
          return nameMatches || phoneMatches;
        });

        // 3. Deduplicate by customer id
        const mergedMap = new Map<string, CustomerOptionItem>();
        [...localMatches, ...apiResults].forEach((c) => {
          if (c && c.id && !mergedMap.has(c.id)) {
            mergedMap.set(c.id, c);
          }
        });

        const matches = Array.from(mergedMap.values());

        if (matches.length > 0) {
          setCustomerSuggestions(matches);
          setIsSearchingCustomer(false);
          setShowSuggestions(true);
        } else {
          setCustomerSuggestions([]);
          setIsSearchingCustomer(false);
          setShowSuggestions(false);
        }
      } catch (err: unknown) {
        if (!abortCtrl.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[CustomerSearch] Search error:", msg);
          setIsSearchingCustomer(false);
        }
      }
    }, 300);
  };

  // Select an existing customer: auto-populates name and mobile, stores customerId internally
  const selectExistingCustomer = async (c: CustomerOptionItem) => {
    setCustomerId(c.id);
    setCustomerName(c.name || "");
    if (c.phone) {
      setCustomerPhone(c.phone);
    }
    setShowSuggestions(false);
    setCustomerSuggestions([]);

    try {
      const full = await customerService.resolveCustomer(c.id);
      if (full) {
        if (full.customerSegment === "B2B" || full.customerSegment === "B2C") {
          setCustomerSegment(full.customerSegment);
        } else if (full.gstin || full.tradeName) {
          setCustomerSegment("B2B");
        }
        if (full.tradeName) setTradeName(full.tradeName);
        if (full.contactPerson) setContactPerson(full.contactPerson);
        if (full.gstin) setCustomerGstin(full.gstin);
        if (full.email) setCustomerEmail(full.email);
        if (full.city) setCustomerCity(full.city);
      }
    } catch {
      // ignore
    }
  };

  // Fetch Master Taxes, Products, Payment Modes and Customers from Live Backend APIs
  useEffect(() => {
    let isMounted = true;
    async function loadMasterData() {
      try {
        setLoadingMasters(true);
        setLoadingCustomers(true);
        const [taxesRes, productsRes, paymentModesRes, customersRes] = await Promise.allSettled([
          mastersService.getOptions("taxes").catch(() => mastersService.list("taxes", { limit: 100 })),
          mastersService.itemSearch({ context: "sales", limit: 100 }),
          mastersService.getOptions("payment-modes"),
          customerService.getOptions(),
        ]);

        if (!isMounted) return;

        // 1. Process Customers from GET /api/customers/options
        if (customersRes.status === "fulfilled") {
          const rawCusts = Array.isArray(customersRes.value) ? customersRes.value : [];
          const activeCusts = rawCusts.filter((c) => c.isActive !== false && Boolean(c.name || c.id));
          setCustomers(activeCusts);
        }

        // 2. Process Taxes from GET /api/masters/taxes/options
        const taxRateMap: Record<string, number> = {};
        if (taxesRes.status === "fulfilled") {
          const rawTaxes = extractOptionRecords(taxesRes.value);
          rawTaxes.forEach((t) => {
            const rateVal = parseTaxRate(t);
            if (t.taxId) taxRateMap[String(t.taxId)] = rateVal;
            if (t.id) taxRateMap[String(t.id)] = rateVal;
            if (t.code) taxRateMap[String(t.code)] = rateVal;
            if (t.code) taxRateMap[String(t.code).toLowerCase()] = rateVal;
            if (t._id) taxRateMap[String(t._id)] = rateVal;
            if (t.name) taxRateMap[String(t.name).toLowerCase()] = rateVal;
            if (t.label) taxRateMap[String(t.label).toLowerCase()] = rateVal;
          });
          taxRateMapRef.current = taxRateMap;

          const mappedTaxes: QuotationTaxOption[] = rawTaxes
            .filter((t) => t.isActive !== false)
            .map((t) => {
              const rateVal = parseTaxRate(t);
              const nameVal = extractSafeString((t.name || t.taxName || t.label) as StringOrRecord, `GST ${rateVal}%`);
              const id = String(t.taxId || t.id || t._id || t.code || nameVal);
              const label = nameVal.toLowerCase().includes("gst")
                ? (nameVal.includes("%") ? nameVal : `${nameVal} (${rateVal}%)`)
                : `${rateVal}% GST (${nameVal})`;

              return {
                id,
                name: nameVal,
                rate: rateVal,
                label,
              };
            })
            .sort((a, b) => a.rate - b.rate);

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

        // 3. Process Products & Spares Catalog via GET /api/masters/item-search?context=sales&limit=100
        if (productsRes.status === "fulfilled") {
          const rawProds: ItemSearchResultItem[] = Array.isArray(productsRes.value) ? productsRes.value : [];
          const mappedProducts: CatalogProductItem[] = rawProds
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
            .map((r) => {
              const costVal = Number(r.cost ?? r.costPrice ?? 0);
              const mrpVal = Number(r.mrp ?? r.sellPrice ?? costVal ?? 0);
              const sellPriceVal = Number(r.sellPrice ?? r.price ?? mrpVal ?? 0);
              const priceVal = sellPriceVal > 0 ? sellPriceVal : mrpVal;
              const nameVal = extractSafeString((r.name || r.code) as StringOrRecord, "Product");
              const codeVal = extractSafeString((r.code || r.sku || r.barcode) as StringOrRecord, "") || undefined;
              const hsnVal = extractSafeString(r.hsn as StringOrRecord, "8421") || "8421";
              const categoryVal = extractSafeString((r.category || (r as { type?: string }).type) as StringOrRecord, "") || undefined;
              const gstRateVal = resolveProductGstRate(r, taxRateMap);
              const stockVal = r.stock !== undefined && r.stock !== null && !isNaN(Number(r.stock)) ? Number(r.stock) : undefined;

              return {
                id: String(r.id || r.code || r.name),
                name: nameVal,
                code: codeVal,
                mrp: mrpVal,
                sellPrice: sellPriceVal,
                cost: costVal,
                price: priceVal,
                hsn: hsnVal,
                category: categoryVal,
                gstRate: gstRateVal,
                taxId: r.taxId || (typeof r.tax === "object" && r.tax && "id" in r.tax ? String(r.tax.id) : undefined),
                stock: stockVal,
                storeStock: r.storeStock !== undefined && r.storeStock !== null ? Number(r.storeStock) : stockVal,
                fieldStock: r.fieldStock !== undefined && r.fieldStock !== null ? Number(r.fieldStock) : undefined,
                totalStock: r.totalStock !== undefined && r.totalStock !== null ? Number(r.totalStock) : undefined,
                negativeStockAllowed: Boolean(r.negativeStockAllowed),
              };
            });

          setCatalogProducts(mappedProducts);
        }

        // 4. Process Payment Modes from GET /api/masters/payment-modes/options
        if (paymentModesRes.status === "fulfilled") {
          const rawModes = extractOptionRecords(paymentModesRes.value);
          const mappedModes: BillingPaymentMode[] = rawModes
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code || r.label))
            .map((r) => ({
              id: String(r.paymentModeId || r.id || r._id || r.code || r.name),
              name: extractSafeString((r.name || r.label || r.title || r.code) as StringOrRecord, "Payment Mode"),
              code: extractSafeString(r.code as StringOrRecord, "") || undefined,
              isDefault: Boolean(r.isDefault),
            }));

          setPaymentModes(mappedModes);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("Failed to load masters for billing:", msg);
      } finally {
        if (isMounted) {
          setLoadingMasters(false);
          setLoadingCustomers(false);
        }
      }
    }

    loadMasterData();
    return () => {
      isMounted = false;
    };
  }, []);

  /* ── Section 2: Line Items ── */
  const [items, setItems] = useState<LineItem[]>([createEmptyLineItem()]);
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Included");

  // Discriminator: Detect whether any physical product is present in the line items
  const hasProducts = useMemo(() => {
    return items.some((i) => {
      const type = resolveItemType(i);
      return type === "product" && Boolean(i.productId || i.name.trim());
    });
  }, [items]);

  const handleToggleGstOption = (newOption: "Included" | "Excluded") => {
    setGstOption(newOption);
    setItems((prev) => prev.map((item) => calculateLineItem(item, {}, newOption)));
  };

  // Barcode / Quick-Add Search State
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [isBarcodeSearchOpen, setIsBarcodeSearchOpen] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsBarcodeSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live debounce search for barcode / quick-add via GET /api/masters/item-search?context=sales
  const [liveQuickResults, setLiveQuickResults] = useState<CatalogProductItem[]>([]);
  const [isSearchingQuick, setIsSearchingQuick] = useState(false);

  useEffect(() => {
    const q = barcodeQuery.trim();
    if (!q || q.length < 2) {
      setLiveQuickResults([]);
      setIsSearchingQuick(false);
      return;
    }

    setIsSearchingQuick(true);
    const timer = setTimeout(async () => {
      try {
        const results = await mastersService.itemSearch({
          q,
          context: "sales",
          limit: 10,
        });

        if (Array.isArray(results) && results.length > 0) {
          const mapped: CatalogProductItem[] = results.map((item) => {
            const costVal = Number(item.cost ?? item.costPrice ?? 0);
            const mrpVal = Number(item.mrp ?? item.sellPrice ?? costVal ?? 0);
            const sellPriceVal = Number(item.sellPrice ?? item.price ?? mrpVal ?? 0);
            const stockVal = item.stock !== undefined && item.stock !== null && !isNaN(Number(item.stock)) ? Number(item.stock) : undefined;
            return {
              id: String(item.id || item.code || item.name),
              name: String(item.name || "Item"),
              code: item.code || undefined,
              mrp: mrpVal,
              sellPrice: sellPriceVal,
              cost: costVal,
              price: sellPriceVal > 0 ? sellPriceVal : mrpVal,
              hsn: item.hsn || "8421",
              category: item.category || (item as { type?: string }).type || "Item",
              gstRate: resolveProductGstRate(item, taxRateMapRef.current),
              stock: stockVal,
              storeStock: item.storeStock !== undefined && item.storeStock !== null ? Number(item.storeStock) : stockVal,
              fieldStock: item.fieldStock !== undefined && item.fieldStock !== null ? Number(item.fieldStock) : undefined,
              totalStock: item.totalStock !== undefined && item.totalStock !== null ? Number(item.totalStock) : undefined,
              negativeStockAllowed: Boolean(item.negativeStockAllowed),
            };
          });
          setLiveQuickResults(mapped);
        } else {
          setLiveQuickResults([]);
        }
      } catch {
        setLiveQuickResults([]);
      } finally {
        setIsSearchingQuick(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [barcodeQuery]);

  // Filtered products for quick-add / barcode suggestions (merges local catalog & live search)
  const filteredQuickProducts = useMemo(() => {
    const q = barcodeQuery.trim().toLowerCase();
    if (!q) return [];
    const localMatches = catalogProducts.filter((p) => {
      const nameMatch = p.name.toLowerCase().includes(q);
      const codeMatch = p.code && p.code.toLowerCase().includes(q);
      const hsnMatch = p.hsn && p.hsn.toLowerCase().includes(q);
      const catMatch = p.category && p.category.toLowerCase().includes(q);
      return nameMatch || codeMatch || hsnMatch || catMatch;
    });

    const seenIds = new Set<string>(localMatches.map((p) => p.id));
    const merged = [...localMatches];
    for (const item of liveQuickResults) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        merged.push(item);
      }
    }
    return merged.slice(0, 16);
  }, [barcodeQuery, catalogProducts, liveQuickResults]);

  const handleUpdateItem = (idx: number, updates: Partial<LineItem>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        return calculateLineItem(item, updates, gstOption);
      })
    );
  };

  const handleSelectProduct = (idx: number, prod: CatalogProductItem) => {
    // Check if another existing row already has this item (ID-based deduplication)
    const existingIdx = items.findIndex((it, i) => i !== idx && matchesItem(it, prod));

    if (existingIdx !== -1) {
      const existing = items[existingIdx];
      const newQty = (existing.qty || 1) + 1;
      const updated = calculateLineItem(existing, { qty: newQty }, gstOption);

      setItems((prev) => {
        const remaining = prev.filter((_, i) => i !== idx);
        const nextList = remaining.length > 0 ? remaining : [createEmptyLineItem()];
        return nextList.map((it) => (it.id === existing.id ? updated : it));
      });

      toast.info(`"${prod.name}" is already in the invoice. Increased quantity to ${newQty}.`);
      return;
    }

    const currentItem = items[idx] || createEmptyLineItem();
    const resolvedGst = prod.gstRate ?? resolveProductGstRate(prod, taxRateMapRef.current);
    const updated = populateItemFromCatalog(currentItem, prod, resolvedGst, gstOption);
    setItems((prev) => prev.map((item, i) => (i === idx ? updated : item)));
  };

  const handleClearItemProduct = (idx: number) => {
    const cleared = createEmptyLineItem();
    setItems((prev) => prev.map((item, i) => (i === idx ? cleared : item)));
  };

  const handleAddItemRow = () => {
    setItems((prev) => [...prev, createEmptyLineItem()]);
  };

  const handleRemoveItemRow = (idx: number) => {
    if (items.length <= 1) {
      setItems([createEmptyLineItem()]);
      toast.info("Cleared row. At least one line item row is maintained.");
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  // Quick add / Barcode Scanner add function
  const handleQuickAddProduct = (prod: CatalogProductItem) => {
    // Check if product already exists in line items (ID-based deduplication)
    const existingIdx = items.findIndex((i) => matchesItem(i, prod));

    if (existingIdx !== -1) {
      // Increment quantity
      const existing = items[existingIdx];
      const newQty = (existing.qty || 1) + 1;
      const updatedRow = calculateLineItem(existing, { qty: newQty }, gstOption);
      setItems((prev) => prev.map((item, idx) => (idx === existingIdx ? updatedRow : item)));
      toast.info(`Increased "${prod.name}" quantity to ${newQty}.`);
    } else {
      // If there is an empty row, populate it instead of appending
      const emptyIdx = items.findIndex((i) => !i.productId && !i.sparePartId && !i.serviceTypeId && !i.name.trim());
      const resolvedGst = prod.gstRate ?? resolveProductGstRate(prod, taxRateMapRef.current);

      if (emptyIdx !== -1) {
        setItems((prev) =>
          prev.map((it, idx) => (idx === emptyIdx ? populateItemFromCatalog(it, prod, resolvedGst, gstOption) : it))
        );
      } else {
        setItems((prev) => [...prev, populateItemFromCatalog(createEmptyLineItem(), prod, resolvedGst, gstOption)]);
      }
      toast.success(`Added "${prod.name}" to line items`);
    }

    setBarcodeQuery("");
    setIsBarcodeSearchOpen(false);
    barcodeInputRef.current?.focus();
  };

  // Barcode / Keyboard Enter Handler
  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const query = barcodeQuery.trim().toLowerCase();
      if (!query) return;

      const matched =
        catalogProducts.find((p) => (p.code && p.code.toLowerCase() === query) || p.name.toLowerCase() === query || p.id.toLowerCase() === query) ||
        filteredQuickProducts[0];

      if (matched) {
        handleQuickAddProduct(matched);
      } else {
        toast.error(`No item found matching barcode/SKU: "${barcodeQuery}"`);
      }
    } else if (e.key === "Escape") {
      setIsBarcodeSearchOpen(false);
    }
  };

  const canAddRow = items.length > 0 && items.every((i) => Boolean(i.productId || i.sparePartId || i.serviceTypeId || i.name.trim()));

  /* ── Section 3: Remarks ── */
  const [notes, setNotes] = useState("");

  /* ── Section 4: Payment ── */
  const [payMethod, setPayMethod] = useState("");
  const activePayMethod =
    payMethod ||
    paymentModes.find((m) => m.isDefault)?.name ||
    paymentModes[0]?.name ||
    "";
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [appliedPayments, setAppliedPayments] = useState<AppliedPayment[]>([]);

  /* ── Upload Invoice Image states and handlers ── */
  const [invoiceFile, setInvoiceFile] = useState<{ name: string; url: string; type: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileChange = (file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Unsupported file format. Please upload JPG, PNG, or PDF.");
      return;
    }
    const url = URL.createObjectURL(file);
    setInvoiceFile({
      name: file.name,
      url: url,
      type: file.type,
    });
    toast.success(`File "${file.name}" uploaded successfully.`);
  };

  const handleRemoveFile = () => {
    if (invoiceFile) {
      URL.revokeObjectURL(invoiceFile.url);
      setInvoiceFile(null);
      toast.info("Invoice attachment file removed.");
    }
  };

  const handleReplaceFile = () => {
    fileInputRef.current?.click();
  };

  const addPayment = () => {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) { toast.error("Enter a valid amount."); return; }
    const methodToApply = activePayMethod || "Cash Payment";
    setAppliedPayments([...appliedPayments, { method: methodToApply, amount: amt }]);
    setPayAmount("");
    toast.success(`₹${amt.toLocaleString("en-IN")} (${methodToApply}) added.`);
  };

  const removePayment = (idx: number) =>
    setAppliedPayments(appliedPayments.filter((_, i) => i !== idx));

  /* ── Breakdown calculations ── */
  const [billDiscountType, setBillDiscountType] = useState<"percent" | "amount">("amount");
  const [billDiscountValue, setBillDiscountValue] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number | "">(0);

  // Pre-load existing sales order / invoice when in edit mode
  useEffect(() => {
    let isMounted = true;
    if (!editId) return;

    async function loadExistingInvoice() {
      try {
        const found = await salesService.getOrderById(editId);
        if (!found || !isMounted) return;
        setExistingOrder(found);

        if (found.status === "Completed") {
          toast.error("This sales invoice is Completed and permanently locked. Only draft invoices can be edited.", {
            description: "Redirecting to invoice details view..."
          });
          router.navigate({ to: "/billing/$id", params: { id: found.code || found.id || editId } });
          return;
        }

        if (found.customerId) setCustomerId(found.customerId);
        if (found.customerName) setCustomerName(found.customerName);
        if (found.customerPhone) setCustomerPhone(found.customerPhone);

        if (found.orderDate) {
          setOrderDate(formatDateISO(found.orderDate));
        }

        if (found.notes) setNotes(found.notes);
        if (found.otherCharges) setOtherCharges(found.otherCharges);
        if (found.discountAmount) setBillDiscountValue(Number(found.discountAmount));

        if (Array.isArray(found.items) && found.items.length > 0) {
          const mappedItems: LineItem[] = found.items.map((it, idx) => {
            const price = Number(it.unitPrice || 0);
            const qty = Math.max(1, Number(it.quantity || 1));
            const gstRate = Number(it.gstRate || 0);
            const subtotal = Number(it.taxableAmount || price * qty);
            const taxAmount = Number(it.taxAmount || (subtotal * gstRate) / 100);
            const total = Number(it.lineTotal || subtotal + taxAmount);
            return {
              id: `item-${Date.now()}-${idx}`,
              productId: it.productId || undefined,
              sparePartId: it.sparePartId || undefined,
              serviceTypeId: it.serviceTypeId || undefined,
              name: it.itemName || "Item",
              sku: it.sku || "",
              hsn: it.hsn || "8421",
              mrp: it.unitMrp || price,
              price,
              cost: price,
              qty,
              discountType: "amount",
              discountValue: it.discountAmount || 0,
              offerPrice: price,
              tax: gstRate,
              taxId: it.taxId || undefined,
              taxAmount,
              subtotal,
              total,
              itemType: it.itemType || "product",
            };
          });
          setItems(mappedItems);
        }

        if (Array.isArray(found.payments) && found.payments.length > 0) {
          const mappedPmts: AppliedPayment[] = found.payments.map((p) => {
            const mode = paymentModes.find((m) => m.id === p.paymentModeId);
            return {
              method: mode?.name || "Payment",
              amount: Number(p.amount),
              paymentModeId: p.paymentModeId,
            };
          });
          setAppliedPayments(mappedPmts);
        }
      } catch (err: unknown) {
        console.warn("Failed to load invoice for editing:", err instanceof Error ? err.message : String(err));
      }
    }

    loadExistingInvoice();
    return () => {
      isMounted = false;
    };
  }, [editId, paymentModes]);

  // In "Included" mode, gross product total is sum of line totals (MRP-based inclusive total)
  // In "Excluded" mode, gross subtotal is sum of line subtotals (taxable base)
  const grossProductTotal = useMemo(() => {
    return items.reduce((s, i) => s + (i.total || 0), 0);
  }, [items]);

  const grossSubtotalExcl = useMemo(() => {
    return items.reduce((s, i) => s + (i.subtotal || 0), 0);
  }, [items]);

  const discountBase = gstOption === "Included" ? grossProductTotal : grossSubtotalExcl;
  const mrp = discountBase;

  const discountAmt = useMemo(() => {
    if (billDiscountType === "percent") {
      const safePct = Math.min(100, Math.max(0, Number(billDiscountValue) || 0));
      return Math.round((discountBase * safePct) / 100);
    } else {
      const safeAmt = Math.max(0, Number(billDiscountValue) || 0);
      return Math.min(discountBase, safeAmt);
    }
  }, [discountBase, billDiscountType, billDiscountValue]);

  const discountPct = useMemo(() => {
    if (billDiscountType === "percent") {
      return Math.min(100, Math.max(0, Number(billDiscountValue) || 0));
    }
    return discountBase > 0 ? Math.round((discountAmt / discountBase) * 100) : 0;
  }, [discountBase, discountAmt, billDiscountType, billDiscountValue]);

  const netProductValue = Math.max(0, discountBase - discountAmt);
  const discountRatio = discountBase > 0 ? netProductValue / discountBase : 1;

  const { taxableAmt, gstAmt } = useMemo(() => {
    let totalTaxable = 0;
    let totalGst = 0;

    items.forEach((item) => {
      const effectiveGst = item.tax !== undefined ? Math.max(0, item.tax) : 0;
      if (gstOption === "Included") {
        const itemNetTotal = (item.total || 0) * discountRatio;
        const itemTaxable = effectiveGst > 0 ? itemNetTotal / (1 + effectiveGst / 100) : itemNetTotal;
        const itemTax = itemNetTotal - itemTaxable;
        totalTaxable += itemTaxable;
        totalGst += itemTax;
      } else {
        const itemTaxable = (item.subtotal || 0) * discountRatio;
        const itemTax = (itemTaxable * effectiveGst) / 100;
        totalTaxable += itemTaxable;
        totalGst += itemTax;
      }
    });

    return {
      taxableAmt: Math.round(totalTaxable),
      gstAmt: Math.round(totalGst),
    };
  }, [items, discountRatio, gstOption]);

  const otherAmt = Number(otherCharges) || 0;
  const grandTotal = gstOption === "Included"
    ? Math.round(netProductValue + otherAmt)
    : Math.round(taxableAmt + gstAmt + otherAmt);
  const totalPaid = useMemo(() => appliedPayments.reduce((s, p) => s + p.amount, 0), [appliedPayments]);
  const duePayment = Math.max(0, grandTotal - totalPaid);

  /* ── Balance Due Alert Modal State ── */
  const [isDueModalOpen, setIsDueModalOpen] = useState(false);
  const [dueRepaymentDate, setDueRepaymentDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return formatDateISO(d);
  });
  const [dueRepaymentNotes, setDueRepaymentNotes] = useState("");

  const [submittingAction, setSubmittingAction] = useState<"complete" | "draft" | null>(null);
  const isSubmitting = submittingAction !== null;
  const isSubmittingRef = useRef(false);

  /* ── Save / Create Sales Order via POST /api/sales-orders ── */
  const saveInvoice = async (
    status: "Draft" | "Completed",
    dueDetails?: {
      dueDate?: string;
      dueNotes?: string;
    }
  ) => {
    if (isSubmittingRef.current || isSubmitting) return;
    isSubmittingRef.current = true;
    try {
      setSubmittingAction(status === "Completed" ? "complete" : "draft");

      let finalCustomerId: string | null = (customerId && customerId !== "__walkin__") ? customerId : null;
      let finalCustomerName = customerName.trim();
      let finalCustomerPhone = customerPhone.trim();

      // Phase 3 Orchestration: Auto-create Customer Profile if New & Applicable
      const shouldCreateProfile =
        !finalCustomerId && (
          customerSegment === "B2B" ||
          (customerSegment === "B2C" && (hasProducts || createCustomerProfileForSpares))
        );

      if (shouldCreateProfile) {
        if (customerSegment === "B2B") {
          const b2bTrade = tradeName.trim() || finalCustomerName;
          if (!b2bTrade) {
            toast.error("Please enter Business / Trade Name for B2B billing.");
            setSubmittingAction(null);
            return;
          }
          finalCustomerName = b2bTrade;
        }

        if (!finalCustomerPhone) {
          toast.error("Please enter customer mobile number to create profile.");
          setSubmittingAction(null);
          return;
        }

        try {
          const newCust = await customerService.createCustomer({
            name: finalCustomerName || (customerSegment === "B2B" ? "Business Customer" : "Customer"),
            phone: finalCustomerPhone,
            customerSegment: customerSegment,
            tradeName: customerSegment === "B2B" ? (tradeName.trim() || finalCustomerName) : null,
            contactPerson: customerSegment === "B2B" ? (contactPerson.trim() || finalCustomerName) : finalCustomerName,
            gstin: customerGstin.trim() || null,
            email: customerEmail.trim() || null,
            city: customerCity.trim() || null,
          });

          if (newCust && newCust.id) {
            finalCustomerId = newCust.id;
            setCustomerId(newCust.id);
            toast.success(
              customerSegment === "B2B"
                ? `B2B Profile "${finalCustomerName}" automatically created!`
                : `Customer Profile "${finalCustomerName}" automatically created!`
            );
          }
        } catch (custCreateErr: unknown) {
          const cMsg = custCreateErr instanceof Error ? custCreateErr.message : String(custCreateErr);
          console.warn("[Billing] Auto-create customer profile fallback:", cMsg);
        }
      }

      const isGuest = !finalCustomerId;
      const customerObj = {
        id: isGuest ? null : finalCustomerId,
        name: finalCustomerName || (isGuest ? "Guest Customer" : "Customer"),
        phone: finalCustomerPhone || undefined,
      };

      const isUuid = (val: string | null | undefined): boolean =>
        typeof val === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

      // Build taxRate map lookup for taxId
      const taxLookup = new Map<number, string>(
        taxOptions.filter((opt) => opt.id).map((opt) => [opt.rate, opt.id])
      );

      // Map items strictly according to SalesOrderItemInput schema
      const mappedItems: SalesOrderItemInput[] = items
        .filter((i) => Boolean(i.productId || i.sparePartId || i.serviceTypeId || i.name.trim()))
        .map((i) => {
          const rate = i.tax !== undefined ? Number(i.tax) : 0;
          const matchedTaxId = (i.taxId && isUuid(i.taxId)) ? i.taxId : taxLookup.get(rate);
          const resolvedTaxId = matchedTaxId && isUuid(matchedTaxId) ? matchedTaxId : null;

          // unitPrice is selling price per unit, GST exclusive
          const unitPrice =
            gstOption === "Included" && rate > 0
              ? Math.round(((i.offerPrice || i.cost || i.mrp) / (1 + rate / 100)) * 100) / 100
              : i.offerPrice || i.cost || i.mrp;

          const itemType = resolveItemType(i);
          const rawId = itemType === "spare_part" ? (i.sparePartId || i.productId) : itemType === "service" ? (i.serviceTypeId || i.productId) : (i.productId || i.sparePartId);
          const validId = rawId && isUuid(rawId) ? rawId.trim() : null;

          return {
            itemType,
            productId: itemType === "product" ? validId : null,
            sparePartId: itemType === "spare_part" ? validId : null,
            serviceTypeId: itemType === "service" ? validId : null,
            itemName: i.name.trim() || "Item",
            sku: i.sku || null,
            hsn: i.hsn || null,
            taxId: resolvedTaxId,
            quantity: Math.max(1, i.qty || 1),
            unitPrice,
            unitMrp: i.mrp || unitPrice,
            discountAmount: Math.max(0, ((i.mrp || unitPrice) - (i.offerPrice || unitPrice)) * (i.qty || 1)),
            gstRate: rate,
            taxableAmount: i.subtotal,
            taxAmount: i.taxAmount,
            lineTotal: i.total,
          };
        });

      if (mappedItems.length === 0) {
        toast.error("Please add at least one line item.");
        return;
      }

      // Map payments strictly according to SalesOrderPaymentInput schema
      const mappedPayments: SalesOrderPaymentInput[] = appliedPayments
        .filter((p) => p.amount > 0)
        .map((p) => {
          const mode = paymentModes.find((m) => m.name.toLowerCase() === p.method.toLowerCase());
          const pModeId = mode?.id && isUuid(mode.id) ? mode.id : paymentModes[0]?.id || "";
          return {
            paymentModeId: pModeId,
            amount: p.amount,
            paymentDate: Math.floor(Date.now() / 1000),
          };
        });

      const halfTax = Math.round((gstAmt / 2) * 100) / 100;

      const payload: CreateSalesOrderInput = {
        customerId: customerObj.id,
        customerName: customerObj.name,
        customerPhone: customerObj.phone,
        orderDate: Math.floor((toSafeDate(orderDate)?.getTime() ?? Date.now()) / 1000),
        grossAmount: discountBase,
        discountAmount: discountAmt,
        taxableAmount: taxableAmt,
        taxAmount: gstAmt,
        cgstAmount: halfTax,
        sgstAmount: halfTax,
        igstAmount: 0,
        otherCharges: otherAmt,
        roundOff: 0,
        grandTotal,
        status,
        notes: (notes + (dueDetails?.dueNotes ? `\n[Due: ₹${duePayment.toLocaleString("en-IN")} on ${dueDetails.dueDate || "—"} - ${dueDetails.dueNotes}]` : "")).trim() || undefined,
        items: mappedItems,
        payments: mappedPayments.length > 0 ? mappedPayments : undefined,
      };

      const recordCustomerPurchasesAndInvoice = async (
        orderIdentifier: string,
        salesOrderId: string | null,
        custTargetId: string | null,
        dueInfo?: { dueDate?: string; dueNotes?: string }
      ) => {
        const hasProd = items.some((i) => resolveItemType(i) === "product" && Boolean(i.productId || i.name.trim()));
        const hasSpare = items.some((i) => resolveItemType(i) === "spare_part" && Boolean(i.sparePartId || i.productId || i.name.trim()));

        let invCategory: InvoiceCategory = "General";
        if (hasProd && hasSpare) {
          invCategory = "Combined Sale";
        } else if (hasProd) {
          invCategory = "Product Sale";
        } else if (hasSpare) {
          invCategory = "Spare Part Sale";
        } else if (items.some((i) => resolveItemType(i) === "service")) {
          invCategory = "Service Booking";
        }

        // For B2C with a registered/created customer profile: auto-link sold products & spare parts
        // Walk-in billing buyers (custTargetId === null) only record Invoice + DuePayment without creating a customer profile.
        const isB2BSale = customerSegment === "B2B";

        if (custTargetId && !isB2BSale && status === "Completed") {
          // 1. Auto-link sold products to Customer Profile (B2C)
          // When salesOrderId is present, backend applyCompletion automatically generated the Pending Setup units atomically.
          // Only if salesOrderId was not generated (e.g. offline fallback) do we create client-side records.
          if (!salesOrderId || !isUuid(salesOrderId)) {
            const productItems = items.filter(
              (i) => resolveItemType(i) === "product" && Boolean(i.productId || i.name.trim())
            );
            if (productItems.length > 0) {
              try {
                const rows: Parameters<typeof customerProductService.create>[0][] = [];
                productItems.forEach((prod) => {
                  const qty = Math.max(1, prod.qty || 1);
                  for (let u = 1; u <= qty; u++) {
                    rows.push({
                      customerId: custTargetId,
                      productType: "catalog",
                      productId: isUuid(prod.productId) ? prod.productId : null,
                      productName: prod.name.trim() || "Purchased Equipment",
                      sku: prod.sku || undefined,
                      unitIndex: u,
                      quantity: 1,
                      price: prod.offerPrice || prod.cost || prod.mrp || 0,
                      invoiceNumber: orderIdentifier,
                      salesOrderId: null,
                      purchaseDate: formatDateISO(new Date()),
                      status: "Pending Setup",
                      installationRequired: true,
                      installationStatus: "Pending",
                      registrationStatus: "Pending",
                      warrantyTimeline: null,
                      warrantyStartDate: null,
                    });
                  }
                });
                const createdProducts = await Promise.all(rows.map((r) => customerProductService.create(r)));
                toast.success(`Registered ${rows.length} purchased equipment asset(s) to customer profile!`);
                // Compatible spare parts are automatically mapped by backend in customerProductService.create()
              } catch (linkErr: unknown) {
                const lMsg = linkErr instanceof Error ? linkErr.message : String(linkErr);
                console.warn("[Billing] Could not link equipment to customer profile:", lMsg);
              }
            }
          }

          // 2. Auto-link sold spare parts to Customer Profile (B2C)
          const spareItems = items.filter(
            (i) => resolveItemType(i) === "spare_part" && Boolean(i.sparePartId || i.productId || i.name.trim())
          );
          if (spareItems.length > 0) {
            try {
              const repDueDate = new Date();
              repDueDate.setMonth(repDueDate.getMonth() + 6);
              const repDueStr = formatDateISO(repDueDate);

              await Promise.all(
                spareItems.map((part) => {
                  const partCodeCandidate =
                    "code" in part && typeof (part as { code?: unknown }).code === "string"
                      ? (part as { code: string }).code
                      : undefined;
                  const cleanPartCode =
                    part.sku && !isUuid(part.sku)
                      ? part.sku
                      : partCodeCandidate && !isUuid(partCodeCandidate)
                        ? partCodeCandidate
                        : undefined;

                  return customerSparePartService.create({
                    customerId: custTargetId,
                    sparePartId: isUuid(part.sparePartId) ? part.sparePartId : (isUuid(part.productId) ? part.productId : null),
                    salesOrderId: salesOrderId && isUuid(salesOrderId) ? salesOrderId : null,
                    invoiceNumber: orderIdentifier,
                    partName: part.name.trim() || "Spare Part",
                    partCode: cleanPartCode,
                    sku: cleanPartCode,
                    partCategory: part.category || "Filters",
                    quantity: Math.max(1, part.qty || 1),
                    unitPrice: part.offerPrice || part.cost || part.mrp || 0,
                    salePrice: part.offerPrice || part.cost || part.mrp || 0,
                    totalPrice: part.total || ((part.offerPrice || part.cost || part.mrp || 0) * (part.qty || 1)),
                    saleDate: formatDateISO(new Date()),
                    replacementDueDate: repDueStr,
                    status: "Installed",
                    notes: `Purchased via Invoice ${orderIdentifier}`,
                  });
                })
              );
              toast.success(`Registered ${spareItems.length} purchased spare part(s) to customer profile!`);
            } catch (spareErr: unknown) {
              const sMsg = spareErr instanceof Error ? spareErr.message : String(spareErr);
              console.warn("[Billing] Could not link spare parts to customer profile:", sMsg);
            }
          }
        } else {
          console.info(`[Billing] B2B bulk invoice ${orderIdentifier} for ${finalCustomerName}. Invoice-only tracking: central stock and financial ledgers updated, individual asset rows omitted.`);
        }

        // 3. Centralized Unified Invoice & Due Payment
        try {
          const selectedModeName = mappedPayments[0]?.paymentModeId
            ? (paymentModes.find((m) => m.id === mappedPayments[0].paymentModeId)?.name || "Cash")
            : "Cash";

          await unifiedInvoiceService.createInvoice({
            invoiceNumber: orderIdentifier,
            customerId: custTargetId,
            customerName: finalCustomerName || "Walk-in Customer",
            customerPhone: finalCustomerPhone || null,
            customerEmail: customerEmail.trim() || null,
            customerAddress: customerCity.trim() || null,
            invoiceCategory: invCategory,
            sourceType: "sales_order",
            sourceId: salesOrderId && isUuid(salesOrderId) ? salesOrderId : null,
            dueDate: dueInfo?.dueDate || null,
            subtotal: taxableAmt,
            taxAmount: gstAmt,
            discountAmount: discountAmt,
            grandTotal: grandTotal,
            amountPaid: totalPaid,
            paymentMode: selectedModeName,
            dueNote: dueInfo?.dueNotes?.trim() || null,
            notes: notes.trim() || null,
          });

          // Also populate local invoice mirror for Registered Customer Profile Instant UI
          if (custTargetId) {
            const localInv = {
              id: orderIdentifier,
              customer: finalCustomerName,
              date: formatDateISO(new Date()),
              dueDate: dueInfo?.dueDate || formatDateISO(new Date(Date.now() + 15 * 86400000)),
              amount: grandTotal,
              paid: totalPaid,
              balanceDue: Math.max(0, grandTotal - totalPaid),
              status: totalPaid >= grandTotal ? "Paid" : totalPaid > 0 ? "Partially Paid" : "Pending",
              category: invCategory,
              paymentMode: selectedModeName,
              itemsCount: mappedItems.length,
            };
            const key = `invoices_${custTargetId}`;
            const curr = JSON.parse(localStorage.getItem(key) || "[]") as Array<{ id?: string }>;
            localStorage.setItem(key, JSON.stringify([localInv, ...curr.filter((x) => x.id !== orderIdentifier)]));
          }
        } catch (invErr: unknown) {
          console.warn("[Billing] Unified invoice sync error:", invErr);
        }
      };

      if (isEditMode && editId) {
        // 1. Update order contents with PUT /api/sales-orders/:id (with status: "Completed" or "Draft")
        const updated = await salesService.updateOrder(editId, payload);
        let invoiceIdentifier = updated.code || updated.id || editId;

        // 2. If new payments were added in edit mode, sync payment delta
        const existingPaid = Number(
          existingOrder?.amountPaid ??
            (existingOrder?.payments || []).reduce(
              (acc: number, p: SalesOrderPaymentInput) => acc + Number(p.amount || 0),
              0
            )
        );
        if (mappedPayments.length > 0 && totalPaid > existingPaid) {
          const diffAmount = totalPaid - existingPaid;
          const primaryModeId = mappedPayments[0]?.paymentModeId;
          if (primaryModeId) {
            try {
              await salesService.addPayment(editId, {
                paymentModeId: primaryModeId,
                amount: diffAmount,
                paymentDate: Math.floor(Date.now() / 1000),
              });
            } catch (payErr: unknown) {
              console.warn("Could not add payment delta:", payErr);
            }
          }
        }

        // 3. If user clicked "Save Changes & Generate Invoice" (send to sell / Completed):
        if (status === "Completed") {
          if (updated.status !== "Completed") {
            try {
              const completed = await salesService.completeOrder(editId);
              invoiceIdentifier = completed?.code || completed?.id || invoiceIdentifier;
            } catch (compErr: unknown) {
              const compMsg = compErr instanceof Error ? compErr.message : String(compErr);
              console.error("Complete order failed:", compMsg);
              throw new Error(`Invoice updated, but completing it failed: ${compMsg}`);
            }
          }
          await recordCustomerPurchasesAndInvoice(invoiceIdentifier, editId, finalCustomerId, dueDetails);
          toast.success(`Sales Invoice "${invoiceIdentifier}" generated and sent to sales!`, {
            description: "Status is now Completed and inventory stock has been deducted.",
          });
        } else {
          toast.success(`Draft Invoice "${invoiceIdentifier}" saved as draft.`);
        }

        router.navigate({ to: "/billing/$id", params: { id: invoiceIdentifier } });
      } else {
        const created = await salesService.createOrder(payload);
        const invoiceIdentifier = created.code || created.id;

        // Auto-link sold products, spare parts (for registered/created customers) and unified invoice/due (for all completed sales)
        if (status === "Completed") {
          await recordCustomerPurchasesAndInvoice(invoiceIdentifier, created.id, finalCustomerId, dueDetails);
        }

        if (status === "Draft") {
          toast.success(`Draft Invoice "${invoiceIdentifier}" saved successfully!`);
        } else {
          toast.success(`Sales Invoice "${invoiceIdentifier}" created successfully!`, {
            description: "Status is now Completed and inventory stock has been deducted.",
          });
        }
        router.navigate({ to: "/billing/$id", params: { id: invoiceIdentifier } });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to ${isEditMode ? "update" : "create"} sales order: ${msg}`);
    } finally {
      isSubmittingRef.current = false;
      setSubmittingAction(null);
    }
  };

  const handleSaveAsDraft = () => {
    const isB2B = customerSegment === "B2B";
    const primaryName = isB2B ? (tradeName.trim() || customerName.trim()) : customerName.trim();
    if (!primaryName && !customerPhone.trim()) {
      toast.error(isB2B ? "Please enter business trade name or mobile number." : "Please enter a customer mobile number or name.");
      mobileInputRef.current?.focus();
      return;
    }
    void saveInvoice("Draft");
  };

  const handleGenerateInvoice = () => {
    const isB2B = customerSegment === "B2B";
    if (isB2B) {
      if (!tradeName.trim() && !customerName.trim()) {
        toast.error("Please enter Business / Trade Name for B2B billing.");
        return;
      }
    } else {
      if (!customerName.trim() && (hasProducts || createCustomerProfileForSpares || duePayment > 0)) {
        toast.error(
          duePayment > 0
            ? "Please enter customer name so the due payment can be tracked."
            : "Please enter customer name to create customer profile."
        );
        customerNameInputRef.current?.focus();
        return;
      }
    }

    if (!customerPhone.trim()) {
      toast.error("Please enter customer mobile number.");
      mobileInputRef.current?.focus();
      return;
    }
    const hasItems = items.some((i) => Boolean(i.name.trim() || i.productId || i.sparePartId || i.serviceTypeId));
    if (!hasItems) {
      toast.error("Add at least one product line item.");
      return;
    }

    if (duePayment > 0) {
      setIsDueModalOpen(true);
      return;
    }

    void saveInvoice("Completed");
  };

  const handleConfirmDueAndGenerate = ({ repaymentDate, notes: noteContent }: BalanceDueConfirmData) => {
    setDueRepaymentDate(repaymentDate);
    setDueRepaymentNotes(noteContent);
    setIsDueModalOpen(false);

    void saveInvoice("Completed", {
      dueDate: repaymentDate,
      dueNotes: noteContent,
    });
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: isEditMode && editId ? "/billing/$id" : "/billing", params: { id: editId } })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">
            {isEditMode ? "Edit Sales Invoice" : "Create Sales Invoice"}
          </span>
        </div>
      }
      subtitle={
        isEditMode
          ? "Update GST-compliant sales invoice — modify customer details, items, and payments."
          : "Issue a new GST-compliant sales invoice — select customer, configure products, process payments."
      }
    >
      <div className="space-y-5 pb-28">

        {/* SECTION 1: Customer Details */}
        <SectionCard icon={Building2} title="1. Customer & Invoice Logistics" accentClass="bg-primary/5 text-primary">
          <div className="space-y-4">
            {/* Top Segmented Control: Customer Type (B2C vs B2B) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-foreground">Customer Segment:</span>
                <div className="inline-flex rounded-lg border border-input p-0.5 bg-muted/60 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerSegment("B2C");
                      if (customerSegment === "B2B") {
                        setCustomerId("");
                        setCustomerName("");
                        setCustomerPhone("");
                      }
                    }}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded transition-all cursor-pointer",
                      customerSegment === "B2C"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <User className="h-3.5 w-3.5" />
                    B2C (Retail Customer)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerSegment("B2B");
                      if (customerSegment === "B2C") {
                        setCustomerId("");
                        setCustomerName("");
                        setCustomerPhone("");
                      }
                    }}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded transition-all cursor-pointer",
                      customerSegment === "B2B"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Building className="h-3.5 w-3.5" />
                    B2B (Corporate / Business)
                  </button>
                </div>
              </div>

              {/* Segment guidance indicator */}
              <div className="text-[11px] text-muted-foreground">
                {customerSegment === "B2C" ? (
                  hasProducts ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Products detected • Customer profile will be auto-created & equipment linked
                    </span>
                  ) : (
                    <span>Spare parts / Services sale • Optional customer profile</span>
                  )
                ) : (
                  <span className="text-primary font-semibold flex items-center gap-1">
                    <Building className="h-3.5 w-3.5" /> GST B2B Invoice • Business Profile Auto-Sync
                  </span>
                )}
              </div>
            </div>

            {/* Input Grid: B2C Mode */}
            {customerSegment === "B2C" ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                {/* 1. Customer Mobile Number */}
                <div ref={suggestionsContainerRef} className="relative space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Customer Mobile Number <span className="text-destructive">*</span>
                    </label>
                    {Boolean(customerId) ? (
                      <Badge
                        variant="outline"
                        className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs"
                      >
                        Existing Customer
                      </Badge>
                    ) : customerPhone.trim().length >= 7 && !isSearchingCustomer && customerSuggestions.length === 0 ? (
                      <Badge
                        variant="outline"
                        className="bg-blue-50 text-blue-700 border-blue-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs"
                      >
                        New Customer
                      </Badge>
                    ) : null}
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      ref={mobileInputRef}
                      type="tel"
                      placeholder="Enter mobile number..."
                      value={customerPhone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      onFocus={() => {
                        if (customerSuggestions.length > 0) {
                          setShowSuggestions(true);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setShowSuggestions(false);
                        } else if (e.key === "Enter" && customerSuggestions.length > 0) {
                          e.preventDefault();
                          selectExistingCustomer(customerSuggestions[0]);
                        }
                      }}
                      className="pl-9 pr-8 h-10 text-xs font-medium bg-background"
                    />
                    {isSearchingCustomer && (
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      </div>
                    )}
                  </div>

                  {/* Suggestions Dropdown for Existing Customers */}
                  {showSuggestions && customerSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg">
                      <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/40">
                        Matching Customers ({customerSuggestions.length})
                      </div>
                      {customerSuggestions.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => selectExistingCustomer(c)}
                          className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/70 cursor-pointer border-b border-border/40 last:border-b-0 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                              {(c.name || "C").charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">{c.name}</p>
                              <p className="text-[11px] text-muted-foreground font-mono">
                                {c.phone || "No phone"}
                              </p>
                            </div>
                          </div>
                          {c.city && (
                            <span className="text-[10px] text-muted-foreground ml-2 shrink-0">{c.city}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Customer Name */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Customer Name <span className="text-destructive">*</span>
                    </label>
                  </div>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      ref={customerNameInputRef}
                      placeholder="Enter customer name..."
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="pl-9 h-10 text-xs font-medium bg-background"
                    />
                  </div>
                </div>

                {/* 3. Invoice Date */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Invoice Date <span className="text-destructive">*</span>
                    </label>
                  </div>
                  <Input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="h-10 text-xs font-medium bg-background"
                  />
                </div>

                {/* Checkbox when Spare Parts only (Flow Diagram Branch) */}
                {!hasProducts && (
                  <div className="col-span-full pt-1">
                    <div className="flex items-center gap-2.5 p-3 rounded-lg border border-border/80 bg-muted/20">
                      <input
                        type="checkbox"
                        id="createCustProfileSpares"
                        checked={createCustomerProfileForSpares}
                        onChange={(e) => setCreateCustomerProfileForSpares(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <label htmlFor="createCustProfileSpares" className="text-xs font-medium text-foreground cursor-pointer select-none">
                        Create Customer Profile for this spare parts / services sale?
                        <span className="text-muted-foreground ml-1.5 block sm:inline">
                          (If unchecked, this will be saved as a quick Guest Invoice without creating a profile)
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Input Grid: B2B Mode */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 items-start">
                {/* Business / Trade Name */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Company / Trade Name <span className="text-destructive">*</span>
                    </label>
                    {Boolean(customerId) ? (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs">
                        Existing B2B
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300 text-[10px] font-semibold px-1.5 py-0 shadow-2xs">
                        Auto-Create B2B
                      </Badge>
                    )}
                  </div>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="e.g. Apex Industrial Solutions Pvt Ltd"
                      value={tradeName}
                      onChange={(e) => {
                        setTradeName(e.target.value);
                        setCustomerName(e.target.value);
                      }}
                      className="pl-9 h-10 text-xs font-medium bg-background"
                    />
                  </div>
                </div>

                {/* GSTIN */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Business GSTIN
                    </label>
                  </div>
                  <Input
                    placeholder="e.g. 29ABCDE1234F1Z5"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    className="h-10 text-xs font-medium bg-background font-mono uppercase"
                  />
                </div>

                {/* Contact Person */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Contact Person
                    </label>
                  </div>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="e.g. Ramesh Chandra (Manager)"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="pl-9 h-10 text-xs font-medium bg-background"
                    />
                  </div>
                </div>

                {/* Mobile / Phone */}
                <div ref={suggestionsContainerRef} className="relative space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Business Mobile / Phone <span className="text-destructive">*</span>
                    </label>
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      ref={mobileInputRef}
                      type="tel"
                      placeholder="Enter phone number..."
                      value={customerPhone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className="pl-9 pr-8 h-10 text-xs font-medium bg-background"
                    />
                  </div>
                  {/* Suggestions for B2B */}
                  {showSuggestions && customerSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg">
                      <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/40">
                        Matching B2B Customers ({customerSuggestions.length})
                      </div>
                      {customerSuggestions.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => {
                            selectExistingCustomer(c);
                            if (c.name) setTradeName(c.name);
                          }}
                          className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/70 cursor-pointer border-b border-border/40 last:border-b-0 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                              {(c.name || "B").charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">{c.name}</p>
                              <p className="text-[11px] text-muted-foreground font-mono">{c.phone || "No phone"}</p>
                            </div>
                          </div>
                          {c.city && <span className="text-[10px] text-muted-foreground ml-2 shrink-0">{c.city}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Business Email
                    </label>
                  </div>
                  <Input
                    type="email"
                    placeholder="accounts@company.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="h-10 text-xs font-medium bg-background"
                  />
                </div>

                {/* Invoice Date */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground/70">
                      Invoice Date <span className="text-destructive">*</span>
                    </label>
                  </div>
                  <Input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="h-10 text-xs font-medium bg-background"
                  />
                </div>
              </div>
            )}
          </div>
        </SectionCard>

        {/* SECTION 2: Product Service Line Items */}
        <SectionCard
          icon={ClipboardList}
          title="2. Product / Service Line Items"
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

              <span className="text-[10px] font-mono font-bold bg-muted px-2 py-0.5 rounded border border-border/70 text-muted-foreground">
                {items.length} {items.length === 1 ? "Line Item" : "Line Items"}
              </span>
            </div>
          }
        >
          <div className="space-y-4">

            {/* Quick Barcode / Global Search Bar */}
            <div className="bg-gradient-to-r from-emerald-500/10 via-primary/5 to-transparent border border-emerald-500/30 rounded-xl p-3.5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <ScanBarcode className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      Barcode Scanner & Quick-Add Search
                      <Badge variant="outline" className="text-[10px] font-mono font-medium px-1.5 py-0 bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300">
                        Active POS Mode
                      </Badge>
                    </span>
                    <p className="text-[10px] text-muted-foreground">
                      Point barcode scanner or type SKU / name & press <kbd className="font-mono bg-muted px-1 rounded text-[9px] border">Enter</kbd> to add directly to invoice
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative" ref={searchContainerRef}>
                <div className="relative">
                  <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                  <Input
                    ref={barcodeInputRef}
                    type="text"
                    placeholder="Scan barcode or type SKU / product name (e.g. AP-X7, Purifier) & press Enter..."
                    value={barcodeQuery}
                    onChange={(e) => {
                      setBarcodeQuery(e.target.value);
                      setIsBarcodeSearchOpen(true);
                    }}
                    onFocus={() => setIsBarcodeSearchOpen(true)}
                    onKeyDown={handleBarcodeKeyDown}
                    className="pl-9 pr-28 h-10 text-xs font-medium bg-background shadow-xs border-emerald-500/40 focus-visible:ring-emerald-500"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {barcodeQuery && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer"
                        onClick={() => {
                          setBarcodeQuery("");
                          setIsBarcodeSearchOpen(false);
                          barcodeInputRef.current?.focus();
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground border">
                      ↵ Enter to Add
                    </span>
                  </div>
                </div>

                {/* Live Dropdown Suggestions */}
                {isBarcodeSearchOpen && barcodeQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                    {filteredQuickProducts.length === 0 ? (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        No catalog item found matching "{barcodeQuery}". Press Enter to try exact search or pick from combobox below.
                      </div>
                    ) : (
                      <div className="divide-y divide-border/60">
                        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/60 flex justify-between items-center sticky top-0 z-10 backdrop-blur-xs border-b border-border/50">
                          <span>Matching Items ({filteredQuickProducts.length})</span>
                          <span>Click or Press Enter to Add</span>
                        </div>
                        {filteredQuickProducts.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => handleQuickAddProduct(p)}
                            className="px-3.5 py-2.5 hover:bg-muted/70 cursor-pointer flex items-center justify-between gap-3 text-xs transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-foreground truncate">{p.name}</div>
                              <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono mt-0.5 flex-wrap">
                                {p.code && <span className="bg-muted px-1 rounded">SKU: {p.code}</span>}
                                {p.hsn && <span>HSN: {p.hsn}</span>}
                                {p.category && <span className="text-muted-foreground/80">• {p.category}</span>}
                                {Boolean(p.category && String(p.category).toLowerCase().includes("spare")) ||
                                Boolean((p as { type?: string }).type && String((p as { type?: string }).type).toLowerCase().includes("spare")) ||
                                (p.fieldStock !== undefined && p.fieldStock > 0) ||
                                (p.storeStock !== undefined && p.totalStock !== undefined) ? (
                                  <div className="inline-flex items-center gap-1 shrink-0 flex-wrap">
                                    <span
                                      className={`px-1.5 py-0.2 rounded font-sans font-semibold text-[10px] border ${
                                        Number(p.storeStock ?? p.stock ?? 0) > 0
                                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                      }`}
                                    >
                                      Store: {p.storeStock ?? p.stock ?? 0}
                                    </span>
                                    <span className="px-1.5 py-0.2 rounded font-sans font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] border border-amber-500/20">
                                      Field: {p.fieldStock ?? 0}
                                    </span>
                                    <span className="px-1.5 py-0.2 rounded font-sans font-bold bg-primary/10 text-primary dark:text-primary text-[10px] border border-primary/20">
                                      Total: {p.totalStock ?? (Number(p.storeStock ?? p.stock ?? 0) + Number(p.fieldStock ?? 0))}
                                    </span>
                                  </div>
                                ) : (
                                  p.stock !== undefined && (
                                    p.stock <= 0 ? (
                                      <span className="px-1.5 py-0.2 rounded font-sans font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] border border-rose-500/20">
                                        Out of Stock
                                      </span>
                                    ) : (
                                      <span className="px-1.5 py-0.2 rounded font-sans font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] border border-emerald-500/20">
                                        Stock: {p.stock}
                                      </span>
                                    )
                                  )
                                )}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-black text-primary text-sm">
                                ₹{(p.mrp || p.price || 0).toLocaleString("en-IN")}
                              </div>
                              {p.gstRate !== undefined && (
                                <div className="text-[10px] text-muted-foreground font-bold">
                                  {p.gstRate}% GST
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Line Items List */}
            <div className="space-y-3">
              {items.map((row, idx) => {
                const hasProduct = Boolean(row.productId || row.sparePartId || row.serviceTypeId || row.name.trim());
                const discountSaved = Math.max(0, (row.mrp - (row.offerPrice || row.cost || 0)) * (row.qty || 1));

                return (
                  <div
                    key={row.id || idx}
                    className="rounded-xl border border-border/70 bg-card p-3.5 space-y-3 shadow-xs hover:border-primary/30 transition-colors"
                  >
                    {/* Top Tier: Product Picker Combobox (100% width) + Delete Button */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-muted-foreground/80 shrink-0 w-6 text-center font-mono">
                        #{idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <ProductSelectCombobox
                          value={row.sparePartId || row.serviceTypeId || row.productId}
                          valueName={row.name}
                          products={catalogProducts}
                          loading={loadingMasters}
                          context="sales"
                          placeholder="Search or pick product / spare part from master catalog..."
                          allowClear={true}
                          showPrice={true}
                          showCode={true}
                          showCategory={true}
                          className="w-full text-xs font-semibold bg-background shadow-2xs"
                          onClear={() => handleClearItemProduct(idx)}
                          onSelect={(selectedProd) => handleSelectProduct(idx, selectedProd)}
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

                    {/* Bottom Tier: All Pricing, Quantity, Discount & Tax Fields */}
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
                          value={row.hsn}
                          onChange={(e) => handleUpdateItem(idx, { hsn: e.target.value })}
                          className="h-9 font-mono text-center text-xs uppercase bg-background shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                        />
                      </div>

                      {/* 2. Unit MRP (₹) (lg: 2 cols) */}
                      <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground block text-right">
                          Unit MRP (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-medium">₹</span>
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            disabled={!hasProduct}
                            placeholder="0"
                            value={hasProduct ? (row.mrp || 0) : ""}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                mrp: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="h-9 pl-6 text-right text-xs bg-background shadow-2xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                          />
                        </div>
                      </div>

                      {/* 3. Quantity with Stepper (- 4 +) (lg: 2 cols) */}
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
                                qty: Math.max(1, (row.qty || 1) - 1),
                              })
                            }
                            disabled={!hasProduct || row.qty <= 1}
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
                            value={row.qty}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                            className="h-full w-full min-w-0 text-center text-xs font-black bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none px-1 disabled:cursor-not-allowed"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItem(idx, {
                                qty: (row.qty || 1) + 1,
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
                      <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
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
                          value={hasProduct && row.tax !== undefined ? String(row.tax) : undefined}
                          onValueChange={(val) =>
                            handleUpdateItem(idx, {
                              tax: val === "__none__" ? undefined : parseFloat(val) || 0,
                            })
                          }
                        >
                          <SelectTrigger
                            className={cn(
                              "h-9 w-full text-xs font-bold bg-background shadow-2xs",
                              (!hasProduct || row.tax === undefined) && "text-muted-foreground font-normal"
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
                            {row.tax !== undefined && !taxOptions.some((o) => o.rate === row.tax) && (
                              <SelectItem value={String(row.tax)}>{row.tax}% GST (Custom)</SelectItem>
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
                          Base: ₹{Math.round(row.subtotal).toLocaleString("en-IN")}
                          {gstOption === "Included" && row.tax !== undefined && row.tax > 0 ? " (GST Incl.)" : ""}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Item Button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddItemRow}
              className="w-full h-10 border-dashed border-2 gap-2 text-xs font-bold hover:bg-muted/60 cursor-pointer shadow-2xs"
            >
              <Plus className="h-4 w-4" />
              Add Another Product Item
            </Button>

          </div>
        </SectionCard>

        {/* SECTION 3: Remarks */}
        <SectionCard icon={MessageSquare} title="3. Remarks & Notes" accentClass="bg-amber-500/5 text-amber-700">
          <Textarea
            placeholder="Enter customer special instructions, delivery conditions, billing notes, remarks..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </SectionCard>

        {/* SECTION 4: Payment + Final Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Payment Processing */}
          <div className="lg:col-span-3">
            <SectionCard icon={CreditCard} title="Payment Processing" accentClass="bg-blue-500/5 text-blue-700">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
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
                        className="pl-6"
                      />
                    </div>
                  </FL>
                </div>

                <div className="flex gap-3">
                  <Button
                    className="gap-2 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white font-semibold px-6 cursor-pointer"
                    onClick={addPayment}
                  >
                    <Plus className="h-4 w-4" />
                    Add Payment
                  </Button>
                  <Button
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
                          <button onClick={() => removePayment(i)} className="ml-1 text-muted-foreground hover:text-destructive transition-colors">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Upload Invoice Image */}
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
                          <Button variant="outline" size="sm" onClick={handleReplaceFile} className="h-7 text-[10px] px-2.5 font-bold cursor-pointer">Replace</Button>
                          <Button variant="ghost" size="icon" onClick={handleRemoveFile} className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      {invoiceFile.type.startsWith("image/") && (
                        <div className="relative aspect-video w-full rounded-md border overflow-hidden bg-muted/30 max-h-36">
                          <img src={invoiceFile.url} className="h-full w-full object-cover" />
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
                      <span className="text-xs font-semibold">Drag & drop receipt/document here or <span className="text-primary underline">browse</span></span>
                      <span className="text-[10px] text-muted-foreground">Supported: JPG, PNG, PDF up to 10MB</span>
                    </div>
                  )}
                </div>

              </div>
            </SectionCard>
          </div>

          {/* Final Breakdown */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 bg-primary/5 text-primary border-b border-border/60">
                <span className="text-xs font-black uppercase tracking-widest">Final Bill Breakdown</span>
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
              <CardContent className="p-5 space-y-4">

                {/* MRP / Gross Subtotal */}
                <div className="flex justify-between items-center text-sm font-semibold">
                  <span className="text-muted-foreground">
                    {gstOption === "Included" ? "Subtotal Gross Value (MRP)" : "Subtotal Gross Value"}
                  </span>
                  <span className="text-foreground">₹{discountBase.toLocaleString("en-IN")}</span>
                </div>

                {/* Discount */}
                <DiscountInput
                  type={billDiscountType}
                  value={billDiscountValue}
                  onTypeChange={setBillDiscountType}
                  onValueChange={setBillDiscountValue}
                  savedAmount={discountAmt}
                  maxAmount={discountBase}
                />

                {/* Net Product Value if discount applied */}
                {discountAmt > 0 && (
                  <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                    <span>Net Product Value</span>
                    <span className="text-foreground font-semibold">₹{netProductValue.toLocaleString("en-IN")}</span>
                  </div>
                )}

                {/* Taxable */}
                <div className="flex justify-between items-center text-xs pt-2 border-t border-border/40 font-semibold">
                  <span className="text-muted-foreground">
                    {gstOption === "Included" ? "Taxable Base (Excl. GST)" : "Taxable Value"}
                  </span>
                  <span className="text-foreground">₹{taxableAmt.toLocaleString("en-IN")}</span>
                </div>

                {/* GST */}
                <div className="flex justify-between items-center text-xs font-semibold">
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">
                      {gstOption === "Included" ? "Total GST" : "Calculated GST Tax"}
                    </span>
                    {gstOption === "Included" && (
                      <Badge variant="outline" className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">
                        Included in Price
                      </Badge>
                    )}
                  </div>
                  <span className={cn("font-semibold", gstOption === "Included" ? "text-foreground" : "text-primary")}>
                    {gstOption === "Excluded" ? "+" : ""}₹{gstAmt.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Other Charges */}
                <div className="space-y-1.5 pt-2 border-t border-border/40">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Other / Delivery Charges (₹)</span>
                    <span className="font-bold text-foreground/80">₹{otherAmt}</span>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    value={otherCharges === 0 ? "" : otherCharges}
                    onChange={(e) => setOtherCharges(e.target.value === "" ? "" : Number(e.target.value) || 0)}
                    placeholder="0.00"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Grand Total */}
                <div className="flex justify-between items-center text-sm font-extrabold pt-3 border-t border-border/80 text-foreground">
                  <div>
                    <span>Grand Total</span>
                    {gstOption === "Included" && (
                      <span className="block text-[10px] font-normal text-muted-foreground">
                        Net Price + Delivery (GST Included)
                      </span>
                    )}
                  </div>
                  <span className="text-primary text-base font-black">₹{grandTotal.toLocaleString("en-IN")}</span>
                </div>

                {/* Paid */}
                <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground pt-1">
                  <span>Amount Paid</span>
                  <span className="text-emerald-600">₹{totalPaid.toLocaleString("en-IN")}</span>
                </div>

                {/* Due */}
                <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground border-b pb-3">
                  <span>Balance Due</span>
                  <span className={duePayment > 0 ? "text-destructive font-bold" : "text-muted-foreground"}>
                    ₹{duePayment.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-1 gap-2 pt-2">
                  <Button
                    onClick={handleGenerateInvoice}
                    disabled={isSubmitting}
                    className="w-full bg-primary hover:bg-primary/95 text-white font-bold h-10 cursor-pointer shadow-md gap-1.5"
                  >
                    {submittingAction === "complete" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {isEditMode ? "Save Changes & Generate Invoice" : "Save & Generate Invoice"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={handleSaveAsDraft}
                    className="w-full border-border/70 hover:bg-muted font-bold h-9 cursor-pointer gap-1.5"
                  >
                    {submittingAction === "draft" && (
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    )}
                    Save as Draft
                  </Button>
                </div>

              </CardContent>
            </Card>
          </div>

        </div>

      </div>

      {/* Reusable Balance Due Modal */}
      <BalanceDueModal
        open={isDueModalOpen}
        onOpenChange={setIsDueModalOpen}
        totalAmount={grandTotal}
        totalPaid={totalPaid}
        balanceDue={duePayment}
        initialDate={dueRepaymentDate}
        initialNotes={dueRepaymentNotes}
        onConfirm={handleConfirmDueAndGenerate}
      />
    </AppShell>
  );
}
