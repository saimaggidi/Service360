import { useRouter, useSearch, Link } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { useState, useMemo, useRef, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { useInventorySettings } from "@/features/inventory/hooks/useInventorySettings";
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
import {
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  Save,
  FileText,
  Building2,
  ClipboardList,
  MessageSquare,
  CreditCard,
  BarChart3,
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
  Info,
  AlertCircle,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";
import { DiscountInput } from "@/components/shared";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult, MasterOptionItem, ItemSearchResultItem } from "@/types/masters.types";
import { purchaseService } from "@/features/finance/services/purchase.service";
import type {
  CreatePurchaseOrderInput,
  PurchaseOrderDto,
  PurchaseOrderPaymentInput,
} from "@/types/purchase.types";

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

export interface QuotationTaxOption {
  id: string;
  name: string;
  rate: number;
  label: string;
}

export interface SupplierOption {
  id: string;
  name: string;
  city?: string;
  phone?: string;
  email?: string;
  gstin?: string;
}

function extractOptionRecords(res: unknown): MasterOptionItem[] {
  if (Array.isArray(res)) return res as MasterOptionItem[];
  const data = res as { data?: unknown; items?: unknown; rows?: unknown; records?: unknown } | undefined;
  const arr = data?.data || data?.items || data?.rows || data?.records;
  return Array.isArray(arr) ? (arr as MasterOptionItem[]) : [];
}

function parseTaxRate(t: unknown): number {
  const obj = t as { rate?: number | string; name?: string; taxName?: string; label?: string; code?: string } | undefined;
  if (!obj || typeof obj !== "object") return 0;
  if (obj.rate !== undefined && !isNaN(Number(obj.rate))) return Number(obj.rate);
  const match = String(obj.name || obj.taxName || obj.label || obj.code || "").match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

export function resolveProductGstRate(
  prod: CatalogProductItem | MasterRecord | ItemSearchResultItem | Record<string, unknown>,
  taxRateMap?: Record<string, number>
): number | undefined {
  if (!prod || typeof prod !== "object") return undefined;
  const p = prod as Record<string, unknown>;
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

export interface LineItem {
  id: string;
  productId?: string;
  sparePartId?: string;
  name: string;
  sku: string;
  hsn: string;
  cost: number;        // Offer Price / Unit Cost after item discount
  mrp: number;         // Unit MRP
  sellPrice?: number;  // Unit Selling Price from master catalog
  qty: number;
  discountType: "percent" | "amount";
  discountValue: number;
  offerPrice: number;
  tax?: number;        // GST Rate % (e.g. 18)
  taxId?: string;      // UUID of the tax record from backend
  taxAmount: number;   // Calculated Tax for this line
  subtotal: number;    // Taxable base (qty * offerPrice)
  total: number;       // Line total with GST (taxable + taxAmount)
  itemType?: string;   // "product" | "spare_part" | "service"
  batchNumber?: string;
  manufacturingDate?: string;
  expiryDate?: string;
}

export interface AppliedPayment {
  method: string;
  paymentModeId: string;
  amount: number;
}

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
    name: "",
    sku: "",
    hsn: "",
    cost: 0,
    mrp: 0,
    sellPrice: 0,
    qty: 1,
    discountType: "amount",
    discountValue: 0,
    offerPrice: 0,
    tax: undefined,
    taxId: undefined,
    taxAmount: 0,
    subtotal: 0,
    total: 0,
    itemType: "product",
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
  const sku = updates.sku !== undefined ? updates.sku : target.sku;
  const hsn = updates.hsn !== undefined ? updates.hsn : target.hsn;
  const qty = Math.max(1, updates.qty ?? target.qty ?? 1);
  const cost = Math.max(0, updates.cost !== undefined ? updates.cost : (updates.offerPrice ?? target.cost ?? 0));
  const tax = updates.tax !== undefined ? updates.tax : target.tax;

  const rawLineAmount = qty * cost;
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
    name,
    sku,
    hsn,
    cost,
    mrp: updates.mrp !== undefined ? updates.mrp : target.mrp,
    sellPrice: updates.sellPrice !== undefined ? updates.sellPrice : target.sellPrice,
    qty,
    discountType: "amount",
    discountValue: 0,
    offerPrice: cost,
    tax,
    taxId: updates.taxId !== undefined ? updates.taxId : target.taxId,
    taxAmount,
    subtotal: taxableAmount,
    total,
    itemType: updates.itemType ?? target.itemType,
    batchNumber: updates.batchNumber !== undefined ? updates.batchNumber : target.batchNumber,
    manufacturingDate:
      updates.manufacturingDate !== undefined ? updates.manufacturingDate : target.manufacturingDate,
    expiryDate: updates.expiryDate !== undefined ? updates.expiryDate : target.expiryDate,
  };
}

export function isSparePartItem(
  prod: CatalogProductItem | MasterRecord | ItemSearchResultItem | Record<string, unknown> | null | undefined
): boolean {
  if (!prod || typeof prod !== "object") return false;
  const p = prod as Record<string, unknown>;
  const tag = `${p.category || ""} ${p.itemType || ""} ${p.type || ""}`.toLowerCase();
  const code = String(p.code || p.sku || "").toLowerCase();
  return tag.includes("spare") || code.startsWith("spr");
}

export function matchesItem(
  item: LineItem,
  candidate: { id?: string; code?: string; name?: string }
): boolean {
  const cId = candidate.id;
  const idMatch = Boolean(cId && (item.sparePartId === cId || item.productId === cId));
  const codeMatch = Boolean(candidate.code && item.sku && item.sku.toLowerCase() === candidate.code.toLowerCase());
  const nameMatch = Boolean(candidate.name && item.name && item.name.trim().toLowerCase() === candidate.name.trim().toLowerCase());
  return idMatch || codeMatch || nameMatch;
}

export function populateItemFromCatalog(
  item: LineItem,
  prod: CatalogProductItem,
  defaultGstRate?: number,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const isSpare = isSparePartItem(prod);
  const cost = Math.max(0, Number(prod.price ?? prod.cost ?? prod.mrp ?? 0));
  const mrp = Number(prod.mrp ?? 0);
  const sellPrice = Number(prod.sellPrice ?? prod.price ?? mrp);
  const gstRate =
    prod.gstRate !== undefined && !isNaN(Number(prod.gstRate))
      ? Number(prod.gstRate)
      : defaultGstRate;

  const qty = Math.max(1, item.qty || 1);
  const rawLineAmount = qty * cost;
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
    productId: !isSpare ? prod.id : undefined,
    sparePartId: isSpare ? prod.id : undefined,
    name: prod.name,
    sku: prod.code || "",
    hsn: prod.hsn || "",
    cost,
    mrp,
    sellPrice,
    qty,
    discountType: "amount",
    discountValue: 0,
    offerPrice: cost,
    tax: gstRate,
    taxId: prod.taxId,
    taxAmount,
    subtotal: taxableAmount,
    total,
    itemType: isSpare ? "spare_part" : (prod.category || "product"),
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

/* ═══════════════════════ MAIN PAGE ═══════════════════════ */
export function NewPurchasePage() {
  const router = useRouter();
  const search = (useSearch({ strict: false }) || {}) as { editId?: string; id?: string };
  const editId = search.editId || search.id || "";
  const isEditMode = Boolean(editId);

  const today = new Date().toISOString().split("T")[0];
  const taxRateMapRef = useRef<Record<string, number>>({});

  /* ── Master Catalogs State ── */
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductItem[]>([]);
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);

  /* ── Load Suppliers from GET /api/masters/suppliers/options ── */
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [submittingAction, setSubmittingAction] = useState<"complete" | "draft" | null>(null);
  const isSubmitting = submittingAction !== null;
  const [isOrderCompleted, setIsOrderCompleted] = useState(false);
  const [existingPo, setExistingPo] = useState<PurchaseOrderDto | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadMasters() {
      try {
        setLoadingMasters(true);
        setLoadingSuppliers(true);

        const [suppliersRes, taxesRes, paymentModesRes, productsRes] = await Promise.allSettled([
          mastersService.getOptions("suppliers"),
          mastersService.getOptions("taxes").catch(() => mastersService.list("taxes", { limit: 100 })),
          mastersService.getOptions("payment-modes"),
          mastersService.itemSearch({ context: "purchase", limit: 100 }),
        ]);

        if (!isMounted) return;

        // 1. Process Suppliers from GET /api/masters/suppliers/options
        if (suppliersRes.status === "fulfilled") {
          const rawSuppliers = extractOptionRecords(suppliersRes.value);
          const mappedSuppliers: SupplierOption[] = rawSuppliers
            .filter((s) => s.isActive !== false && Boolean(s.name || s.label))
            .map((s) => {
              const id = String(s.supplierId || s.id || s._id || s.code || "");
              const name = extractSafeString((s.name || s.label || s.title) as StringOrRecord, "Supplier");
              const city = extractSafeString((s.city || s.location || "") as StringOrRecord, "");
              const phone = extractSafeString((s.phone || s.contactPhone || s.mobile || "") as StringOrRecord, "");
              const email = extractSafeString((s.email || "") as StringOrRecord, "");
              const gstin = extractSafeString((s.gstin || s.gst || "") as StringOrRecord, "");
              return {
                id,
                name,
                city: city || undefined,
                phone: phone || undefined,
                email: email || undefined,
                gstin: gstin || undefined,
              };
            })
            .filter((s) => Boolean(s.id && s.name));

          setSuppliers(mappedSuppliers);
        }

        // 2. Process Taxes from Live Backend API (GET /api/masters/taxes/options)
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

        // 3. Process Payment Modes from GET /api/masters/payment-modes/options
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

        // 4. Process Products & Spares Catalog via GET /api/masters/item-search?context=purchase&limit=100
        if (productsRes.status === "fulfilled") {
          const rawProds: ItemSearchResultItem[] = Array.isArray(productsRes.value) ? productsRes.value : [];
          const mappedProducts: CatalogProductItem[] = rawProds
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
            .map((r) => {
              const costVal = Number(r.cost ?? r.costPrice ?? r.price ?? r.sellPrice ?? r.mrp ?? 0);
              const mrpVal = Number(r.mrp ?? r.sellPrice ?? costVal ?? 0);
              const priceVal = costVal > 0 ? costVal : Number(r.sellPrice ?? mrpVal ?? 0);
              const nameVal = extractSafeString((r.name || r.code) as StringOrRecord, "Product");
              const codeVal = extractSafeString((r.code || r.sku || r.barcode) as StringOrRecord, "") || undefined;
              const hsnVal = extractSafeString(r.hsn as StringOrRecord, "") || "";
              const categoryVal = extractSafeString((r.category || (r as { type?: string }).type) as StringOrRecord, "") || undefined;
              const gstRateVal = resolveProductGstRate(r, taxRateMap);

              return {
                id: String(r.id || r.code || r.name),
                name: nameVal,
                code: codeVal,
                mrp: mrpVal,
                sellPrice: Number(r.sellPrice ?? r.price ?? mrpVal ?? 0),
                cost: costVal,
                price: priceVal,
                hsn: hsnVal,
                category: categoryVal,
                gstRate: gstRateVal,
                taxId: r.taxId || (typeof r.tax === "object" && r.tax && "id" in r.tax ? String(r.tax.id) : undefined),
                stock: r.stock !== undefined && r.stock !== null && !isNaN(Number(r.stock)) ? Number(r.stock) : undefined,
                storeStock: r.storeStock !== undefined && r.storeStock !== null ? Number(r.storeStock) : (r.stock !== undefined ? Number(r.stock) : undefined),
                fieldStock: r.fieldStock !== undefined && r.fieldStock !== null ? Number(r.fieldStock) : undefined,
                totalStock: r.totalStock !== undefined && r.totalStock !== null ? Number(r.totalStock) : undefined,
                negativeStockAllowed: Boolean(r.negativeStockAllowed),
              };
            });

          setCatalogProducts(mappedProducts);
        }
      } catch (err: unknown) {
        console.error("Failed to load catalog master options:", err);
      } finally {
        if (isMounted) {
          setLoadingMasters(false);
          setLoadingSuppliers(false);
        }
      }
    }

    loadMasters();
    return () => {
      isMounted = false;
    };
  }, []);

  const defaultGstRate = useMemo(() => {
    const found18 = taxOptions.find((t) => t.rate === 18);
    if (found18) return 18;
    return taxOptions.length > 0 ? taxOptions[0].rate : 18;
  }, [taxOptions]);

  const uniqueTaxOptions = useMemo(() => {
    return taxOptions;
  }, [taxOptions]);

  /* ── Section 1: Vendor & Logistics ── */
  const [supplierId, setSupplierId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const isGuest = supplierId === "__guest__";
  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === supplierId),
    [suppliers, supplierId]
  );

  /* ── Section 2: Procurement Line Items ── */
  const [items, setItems] = useState<LineItem[]>([createEmptyLineItem()]);
  const { isBatchMode } = useInventorySettings();
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Included");

  const handleToggleGstOption = (newOption: "Included" | "Excluded") => {
    setGstOption(newOption);
    setItems((prev) => prev.map((item) => calculateLineItem(item, {}, newOption)));
  };

  /* ── Barcode Scanner / Quick Add State ── */
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [isBarcodeSearchOpen, setIsBarcodeSearchOpen] = useState(false);
  const [quickSearchResults, setQuickSearchResults] = useState<CatalogProductItem[]>([]);
  const [isSearchingQuick, setIsSearchingQuick] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Live item-search via GET /api/masters/item-search?q=<text>&context=purchase&limit=10
  useEffect(() => {
    const q = barcodeQuery.trim();
    if (!q) {
      setQuickSearchResults([]);
      setIsSearchingQuick(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingQuick(true);
      try {
        const results = await mastersService.itemSearch({
          q,
          context: "purchase",
          limit: 10,
        });

        if (Array.isArray(results) && results.length > 0) {
          const mapped: CatalogProductItem[] = results.map((item) => {
            const costVal = Number(item.cost ?? item.costPrice ?? item.price ?? item.mrp ?? 0);
            const mrpVal = Number(item.mrp ?? item.price ?? item.costPrice ?? 0);
            const gst =
              item.gstRate ??
              item.taxRate ??
              (typeof item.tax === "object" && item.tax && "rate" in item.tax
                ? Number((item.tax as { rate?: number }).rate)
                : undefined);

            return {
              id: String(item.id || item.code || item.name),
              name: item.name || "Product",
              code: item.code || item.sku || undefined,
              mrp: mrpVal,
              price: costVal,
              sellPrice: Number(item.sellPrice ?? item.price ?? mrpVal ?? 0),
              cost: costVal,
              hsn: item.hsn || "",
              category: item.category || item.type || undefined,
              isActive: item.isActive !== false,
              gstRate: gst,
              taxId: item.taxId ? String(item.taxId) : undefined,
              stock: item.stock !== undefined && item.stock !== null && !isNaN(Number(item.stock)) ? Number(item.stock) : undefined,
              storeStock: item.storeStock !== undefined && item.storeStock !== null ? Number(item.storeStock) : (item.stock !== undefined ? Number(item.stock) : undefined),
              fieldStock: item.fieldStock !== undefined && item.fieldStock !== null ? Number(item.fieldStock) : undefined,
              totalStock: item.totalStock !== undefined && item.totalStock !== null ? Number(item.totalStock) : undefined,
              negativeStockAllowed: Boolean(item.negativeStockAllowed),
            };
          });
          setQuickSearchResults(mapped);
        } else {
          setQuickSearchResults([]);
        }
      } catch (err) {
        console.warn("[NewPurchasePage] Quick item-search error:", err);
      } finally {
        setIsSearchingQuick(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [barcodeQuery]);

  const filteredQuickProducts = useMemo(() => {
    const q = barcodeQuery.trim().toLowerCase();
    if (!q) return [];

    const localMatches = catalogProducts.filter((p) => {
      const nameMatch = p.name.toLowerCase().includes(q);
      const codeMatch = p.code ? p.code.toLowerCase().includes(q) : false;
      const hsnMatch = p.hsn ? p.hsn.toLowerCase().includes(q) : false;
      return nameMatch || codeMatch || hsnMatch;
    });

    if (quickSearchResults.length === 0) return localMatches.slice(0, 16);

    const seen = new Set<string>();
    const combined: CatalogProductItem[] = [];

    for (const p of quickSearchResults) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    for (const p of localMatches) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined.slice(0, 16);
  }, [barcodeQuery, catalogProducts, quickSearchResults]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsBarcodeSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleQuickAddProduct = (prod: CatalogProductItem) => {
    // Check if this item already exists in items (ID-based deduplication)
    const existingIdx = items.findIndex((it) => matchesItem(it, prod));

    if (existingIdx !== -1) {
      const existing = items[existingIdx];
      const newQty = existing.qty + 1;
      const updated = calculateLineItem(existing, { qty: newQty }, gstOption);
      setItems((prev) => prev.map((it, idx) => (idx === existingIdx ? updated : it)));
      toast.info(`Increased "${prod.name}" quantity to ${newQty}.`);
      setBarcodeQuery("");
      setIsBarcodeSearchOpen(false);
      barcodeInputRef.current?.focus();
      return;
    }

    const resolvedGst = prod.gstRate ?? resolveProductGstRate(prod, taxRateMapRef.current) ?? defaultGstRate;
    const emptyIndex = items.findIndex((i) => !i.productId && !i.sparePartId && !i.name.trim());

    if (emptyIndex !== -1) {
      setItems((prev) =>
        prev.map((it, idx) => (idx === emptyIndex ? populateItemFromCatalog(it, prod, resolvedGst, gstOption) : it))
      );
    } else {
      setItems((prev) => [...prev, populateItemFromCatalog(createEmptyLineItem(), prod, resolvedGst, gstOption)]);
    }

    setBarcodeQuery("");
    setIsBarcodeSearchOpen(false);
    toast.success(`Added "${prod.name}" (${resolvedGst}% GST) to purchase order.`);
    barcodeInputRef.current?.focus();
  };

  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = barcodeQuery.trim().toLowerCase();
      if (!q) return;

      const exactMatch = catalogProducts.find(
        (p) =>
          (p.code && p.code.toLowerCase() === q) ||
          p.name.toLowerCase() === q ||
          (p.hsn && p.hsn.toLowerCase() === q)
      );

      const firstItem = exactMatch || filteredQuickProducts[0];
      if (firstItem) {
        handleQuickAddProduct(firstItem);
        return;
      }

      const customLineItem: LineItem = calculateLineItem(createEmptyLineItem(), {
        name: barcodeQuery.trim(),
        sku: barcodeQuery.trim().toUpperCase(),
        qty: 1,
        mrp: 0,
        cost: 0,
        tax: defaultGstRate,
      }, gstOption);

      const emptyIndex = items.findIndex((i) => !i.productId && !i.sparePartId && !i.name.trim());
      if (emptyIndex !== -1) {
        setItems((prev) => prev.map((it, idx) => (idx === emptyIndex ? customLineItem : it)));
      } else {
        setItems((prev) => [...prev, customLineItem]);
      }

      setBarcodeQuery("");
      setIsBarcodeSearchOpen(false);
      toast.info(`Added custom product item "${customLineItem.name}". Enter unit cost and GST details.`);
    }
  };

  const handleSelectProduct = (idx: number, selectedProd: CatalogProductItem) => {
    // Check if another existing row already has this item (ID-based deduplication)
    // In Batch-wise mode, allow the same product on multiple rows for different batches.
    const existingIdx = isBatchMode
      ? -1
      : items.findIndex((it, i) => i !== idx && matchesItem(it, selectedProd));

    if (existingIdx !== -1) {
      const existing = items[existingIdx];
      const newQty = existing.qty + 1;
      const updated = calculateLineItem(existing, { qty: newQty }, gstOption);

      setItems((prev) => {
        const remaining = prev.filter((_, i) => i !== idx);
        const nextList = remaining.length > 0 ? remaining : [createEmptyLineItem()];
        return nextList.map((it) => (it.id === existing.id ? updated : it));
      });

      toast.info(`"${selectedProd.name}" is already in the purchase order. Increased quantity to ${newQty}.`);
      return;
    }

    const productGst = selectedProd.gstRate ?? resolveProductGstRate(selectedProd, taxRateMapRef.current);
    const effectiveGst = productGst !== undefined ? productGst : defaultGstRate;

    const populated = populateItemFromCatalog(items[idx], selectedProd, effectiveGst, gstOption);
    if (productGst !== undefined) {
      populated.tax = productGst;
    }

    setItems((prev) =>
      prev.map((it, i) => (i === idx ? calculateLineItem(populated, { tax: populated.tax }, gstOption) : it))
    );
  };

  const handleClearItemProduct = (idx: number) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? createEmptyLineItem() : it)));
  };

  const handleUpdateItem = (idx: number, updates: Partial<LineItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? calculateLineItem(it, updates, gstOption) : it)));
  };

  const handleAddItemRow = () => {
    setItems((prev) => [...prev, createEmptyLineItem()]);
  };

  const handleRemoveItemRow = (idx: number) => {
    if (items.length <= 1) {
      setItems([createEmptyLineItem()]);
      toast.info("Line item cleared.");
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  /* ── Auto-populate from Request Order Conversion ── */
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedConverted = localStorage.getItem("converted_order_request");
      if (savedConverted) {
        try {
          const req = JSON.parse(savedConverted);
          if (req.supplierType === "Guest") {
            setSupplierId("__guest__");
            setGuestName(req.supplierName || "");
            setGuestPhone(req.guestPhone || "");
          } else {
            const foundSup = suppliers.find((s) => s.name === req.supplierName || s.id === req.supplierId);
            if (foundSup) setSupplierId(foundSup.id);
            else if (req.supplierId) setSupplierId(req.supplierId);
          }
          if (Array.isArray(req.items) && req.items.length > 0) {
            interface ReqItemInput {
              productId?: string;
              sparePartId?: string;
              productName?: string;
              name?: string;
              sku?: string;
              hsn?: string;
              cost?: number;
              unitPrice?: number;
              mrp?: number;
              qty?: number;
              tax?: number;
            }
            const populated = req.items.map((it: ReqItemInput) => {
              const costVal = Number(it.cost || it.unitPrice || 0);
              const mrpVal = Number(it.mrp || costVal || 0);
              const qtyVal = Number(it.qty || 1);
              const taxVal = it.tax !== undefined ? Number(it.tax) : 18;
              return calculateLineItem(createEmptyLineItem(), {
                productId: it.productId || "",
                sparePartId: it.sparePartId || "",
                name: it.productName || it.name || "",
                sku: it.sku || "",
                hsn: it.hsn || "",
                cost: costVal,
                mrp: mrpVal,
                qty: qtyVal,
                offerPrice: costVal,
                tax: taxVal,
              });
            });
            setItems(populated);
          }
          localStorage.removeItem("converted_order_request");
        } catch (err) {
          console.error("Error parsing converted request:", err);
        }
      }
    }
  }, [suppliers]);

  /* ── Section 3: Remarks ── */
  const [notes, setNotes] = useState("");

  /* ── Section 4: Payment ── */
  const [payMethod, setPayMethod] = useState("");
  const activePayMethod =
    payMethod ||
    paymentModes.find((m) => m.isDefault)?.name ||
    paymentModes[0]?.name ||
    "UPI";
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [appliedPayments, setAppliedPayments] = useState<AppliedPayment[]>([]);

  /* ── Drag & Drop Invoice / Bill Attachment ── */
  const [invoiceFile, setInvoiceFile] = useState<UploadedAttachmentState | null>(null);
  const [uploadingInvoiceFile, setUploadingInvoiceFile] = useState(false);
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

  const handleFileChange = async (file: File) => {
    setUploadingInvoiceFile(true);
    try {
      const uploaded = await uploadSingleMediaDocument("purchase_invoice_attachment", file, {
        category: "Dispatch / Challan",
      });
      if (invoiceFile?.mediaId) {
        await removeMediaAttachmentSafe(invoiceFile.mediaId);
      }
      setInvoiceFile(uploaded);
      toast.success(`File "${uploaded.name}" uploaded successfully.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload attachment.");
    } finally {
      setUploadingInvoiceFile(false);
    }
  };

  const handleRemoveFile = () => {
    if (invoiceFile) {
      const prevId = invoiceFile.mediaId;
      setInvoiceFile(null);
      void removeMediaAttachmentSafe(prevId);
      toast.info("Invoice attachment removed.");
    }
  };

  useEffect(() => {
    if (!isMediaUuid(editId)) return;
    let cancelled = false;
    mediaService
      .list("purchase_invoice_attachment", editId)
      .then((list) => {
        if (!cancelled && list.length > 0) {
          const first = list[0];
          setInvoiceFile({
            mediaId: first.mediaId,
            name: first.originalName || "Dispatch / Challan",
            url: first.url,
            type: first.contentType || "application/pdf",
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [editId]);

  const handleReplaceFile = () => {
    fileInputRef.current?.click();
  };

  /* ── Breakdown Calculations ── */
  const [billDiscountType, setBillDiscountType] = useState<"percent" | "amount">("amount");
  const [billDiscountValue, setBillDiscountValue] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number | "">(0);
  const otherAmt = typeof otherCharges === "number" ? otherCharges : 0;

  // Pre-load existing purchase order when in edit mode
  useEffect(() => {
    let isMounted = true;
    if (!editId) return;

    async function loadExistingPo() {
      try {
        const found = await purchaseService.getById(editId);
        if (!found || !isMounted) return;

        setExistingPo(found);

        const isComp =
          found.deliveryStatus?.toLowerCase() === "completed" ||
          (found as { status?: string }).status?.toLowerCase() === "completed";
        if (isComp) {
          setIsOrderCompleted(true);
        }

        if (found.supplierId) {
          setSupplierId(found.supplierId);
        } else if (found.supplierName) {
          setSupplierId("__guest__");
          setGuestName(found.supplierName);
          if (found.supplierPhone) setGuestPhone(found.supplierPhone);
        }

        if (found.orderDate) {
          const dStr = typeof found.orderDate === "number"
            ? new Date(found.orderDate * 1000).toISOString().split("T")[0]
            : String(found.orderDate).split("T")[0];
          setOrderDate(dStr);
        }

        if (found.notes) setNotes(found.notes);
        if (found.otherCharges) setOtherCharges(found.otherCharges);
        const poDiscount = found.discountAmt ?? (found as { discountAmount?: number }).discountAmount ?? found.discountValue;
        if (poDiscount) {
          setBillDiscountValue(Number(poDiscount));
        }

        if (Array.isArray(found.items) && found.items.length > 0) {
          const mappedItems: LineItem[] = found.items.map((it, idx) => {
            const cost = Number(it.unitCost || 0);
            const qty = Math.max(1, Number(it.quantity || 1));
            const gstRate = Number(it.gstRate ?? 18);
            const subtotal = Number(it.taxableAmount || cost * qty);
            const taxAmount = Number(it.taxAmount || (subtotal * gstRate) / 100);
            const total = Number(it.lineTotal || subtotal + taxAmount);
            const rawItem = it as {
              itemId?: string;
              id?: string;
              name?: string;
              productName?: string;
              discountAmount?: number;
              batchNumber?: string | null;
              manufacturingDate?: string | null;
              expiryDate?: string | null;
            };
            return {
              id: rawItem.itemId || rawItem.id || `item-${Date.now()}-${idx}`,
              productId: it.productId || undefined,
              sparePartId: it.sparePartId || undefined,
              name: it.itemName || rawItem.name || rawItem.productName || "Item",
              sku: it.sku || "",
              hsn: it.hsn || "",
              cost,
              mrp: it.unitMrp || cost,
              sellPrice: it.unitMrp || cost,
              qty,
              discountType: "amount",
              discountValue: Number(rawItem.discountAmount ?? 0),
              offerPrice: cost,
              tax: gstRate,
              taxId: it.taxId || undefined,
              taxAmount,
              subtotal,
              total,
              itemType: it.itemType || "product",
              batchNumber: rawItem.batchNumber || undefined,
              manufacturingDate: rawItem.manufacturingDate || undefined,
              expiryDate: rawItem.expiryDate || undefined,
            };
          });
          setItems(mappedItems);
        }

        if (Array.isArray(found.payments) && found.payments.length > 0) {
          const mappedPmts: AppliedPayment[] = found.payments.map((p, idx) => {
            const mode = paymentModes.find((m) => m.id === p.paymentModeId);
            return {
              method: mode?.name || p.paymentModeId || `Payment ${idx + 1}`,
              paymentModeId: p.paymentModeId,
              paymentDate: p.paymentDate,
              amount: Number(p.amount),
            };
          });
          setAppliedPayments(mappedPmts);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("Failed to load existing purchase order for editing:", msg);
      }
    }

    loadExistingPo();
    return () => {
      isMounted = false;
    };
  }, [editId]);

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

  const grandTotal = gstOption === "Included"
    ? Math.round(netProductValue + otherAmt)
    : Math.round(taxableAmt + gstAmt + otherAmt);

  const totalPaid = useMemo(
    () => appliedPayments.reduce((s, p) => s + p.amount, 0),
    [appliedPayments]
  );
  const duePayment = Math.max(0, grandTotal - totalPaid);

  /* Add payment */
  const addPayment = () => {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      toast.warning("Please enter a valid payment amount.");
      return;
    }
    if (amt > duePayment) {
      toast.warning(
        `Amount cannot exceed remaining due (₹${duePayment.toLocaleString("en-IN")}).`
      );
      return;
    }
    const methodToApply = activePayMethod || "UPI";
    const modeObj =
      paymentModes.find(
        (m) =>
          m.name.toLowerCase() === methodToApply.toLowerCase() ||
          m.id === methodToApply ||
          (m.code && m.code.toLowerCase() === methodToApply.toLowerCase())
      ) || paymentModes[0];
    const modeId = modeObj?.id || "";
    setAppliedPayments([...appliedPayments, { method: modeObj?.name || methodToApply, paymentModeId: modeId, amount: amt }]);
    setPayAmount("");
    toast.success(`Payment of ₹${amt.toLocaleString("en-IN")} applied.`);
  };

  const removePayment = (index: number) => {
    setAppliedPayments(appliedPayments.filter((_, i) => i !== index));
  };

  /* ── Submit Purchase Order via POST /api/purchase-orders ── */
  const submitPurchaseOrder = async (status: "Draft" | "Completed") => {
    if (!supplierId) {
      toast.error("Please select a Supplier / Vendor.");
      return;
    }
    if (isGuest && !guestName.trim()) {
      toast.error("Please enter guest name.");
      return;
    }
    const validItems = items.filter((i) => Boolean(i.name.trim() || i.productId || i.sparePartId));
    if (validItems.length === 0) {
      toast.error("Please add at least one line item.");
      return;
    }
    if (isBatchMode && status === "Completed") {
      const missingBatch = validItems.find((i) => !String(i.batchNumber ?? "").trim());
      if (missingBatch) {
        toast.error(`Batch number is required for "${missingBatch.name || "item"}" in Batch-wise Inventory mode.`);
        return;
      }
      const badExpiry = validItems.find(
        (i) => i.manufacturingDate && i.expiryDate && i.expiryDate < i.manufacturingDate,
      );
      if (badExpiry) {
        toast.error(`Expiry date cannot be before MFG date for "${badExpiry.name || "item"}".`);
        return;
      }
    }

    const supplierObj = isGuest
      ? { id: null, name: guestName.trim() || "Guest Supplier", city: "", phone: guestPhone.trim(), email: "" }
      : suppliers.find((s) => s.id === supplierId) ?? { id: supplierId, name: "Supplier", city: "", phone: "", email: "" };

    // Convert string date "YYYY-MM-DD" to Unix epoch timestamp (seconds) for backend
    const poDateTimestamp = Math.floor(new Date(orderDate).getTime() / 1000);

    // Build a taxRate→taxId lookup from loaded tax options
    const rateTaxIdMap: Record<number, string> = Object.fromEntries(
      taxOptions.filter((t) => t.id && t.rate !== undefined).map((t) => [t.rate, t.id])
    );

    const cgstAmt = Math.round((gstAmt / 2) * 100) / 100;
    const sgstAmt = Math.round((gstAmt - cgstAmt) * 100) / 100;

    const inputPayload: CreatePurchaseOrderInput = {
      supplierId: isGuest ? null : supplierObj.id,
      supplierName: supplierObj.name,
      supplierPhone: isGuest ? guestPhone.trim() : supplierObj.phone || "",
      poDate: poDateTimestamp,
      status,
      notes: notes.trim() || undefined,
      grossAmount: Math.round(grossProductTotal),
      discountAmount: discountAmt,
      taxableAmount: taxableAmt,
      taxAmount: gstAmt,
      cgstAmount: cgstAmt,
      sgstAmount: sgstAmt,
      igstAmount: 0,
      otherCharges: otherAmt,
      grandTotal,
      items: validItems.map((i) => {
        const resolvedTaxId = i.taxId || (i.tax !== undefined ? rateTaxIdMap[i.tax] : undefined);
        const isSpare = isSparePartItem(i) || Boolean(i.sparePartId);
        const itemType = isSpare ? "spare_part" : "product";
        const gstRate = Number(i.tax ?? 0);
        const resolvedId = (isSpare ? i.sparePartId || i.productId : i.productId || i.sparePartId) || undefined;

        return {
          itemType,
          itemName: i.name,
          gstRate,
          ...(isSpare && resolvedId ? { sparePartId: resolvedId } : {}),
          ...(!isSpare && resolvedId ? { productId: resolvedId } : {}),
          sku: i.sku || undefined,
          hsn: i.hsn || undefined,
          quantity: i.qty,
          unitCost: i.cost,
          unitMrp: i.mrp || undefined,
          discountAmount: Number(i.discountValue || 0),
          taxId: resolvedTaxId || undefined,
          taxableAmount: i.subtotal,
          taxAmount: i.taxAmount,
          lineTotal: i.total,
          ...(isBatchMode
            ? {
                batchNumber: i.batchNumber?.trim() || null,
                manufacturingDate: i.manufacturingDate || null,
                expiryDate: i.expiryDate || null,
              }
            : {}),
        };
      }),
      payments:
        appliedPayments.length > 0
          ? appliedPayments.map((p) => ({
              paymentModeId: p.paymentModeId,
              paymentDate: (p as { paymentDate?: number }).paymentDate ?? poDateTimestamp,
              amount: p.amount,
            }))
          : undefined,
    };

    setSubmittingAction(status === "Completed" ? "complete" : "draft");
    try {
      if (isEditMode && editId) {
        // 1. Update purchase order header, items & payments atomically via PUT /api/purchase-orders/:id
        const updatedPo = await purchaseService.update(editId, inputPayload);
        const attachTargetId = isMediaUuid(updatedPo.id) ? updatedPo.id : editId;
        if (isMediaUuid(attachTargetId)) {
          await attachMediaIdsSafe(
            "purchase_invoice_attachment",
            attachTargetId,
            invoiceFile?.mediaId ? [invoiceFile.mediaId] : [],
            "dispatch attachment",
          );
        }
        let poIdentifier = updatedPo.code || updatedPo.orderNo || updatedPo.id || editId;

        // 2. Status transition: If "Completed" and still Draft, move Draft -> Completed via PATCH /api/purchase-orders/:id/complete
        if (status === "Completed") {
          if (!isOrderCompleted && updatedPo.deliveryStatus?.toLowerCase() !== "completed") {
            try {
              const completedPo = await purchaseService.complete(editId);
              poIdentifier = completedPo?.code || completedPo?.orderNo || completedPo?.id || poIdentifier;
            } catch (compErr: unknown) {
              const compMsg = compErr instanceof Error ? compErr.message : String(compErr);
              console.error("Complete purchase order failed:", compMsg);
              throw new Error(`Order updated, but completing it failed: ${compMsg}`);
            }
          }

          toast.success(`Purchase Order "${poIdentifier}" placed and completed successfully!`, {
            description: "Status is now Completed and inventory stock has been added.",
          });
          router.navigate({ to: "/purchase/$id", params: { id: poIdentifier || editId } });
        } else {
          toast.success(`Draft Purchase Order "${poIdentifier}" updated as draft.`);
          try {
            localStorage.setItem("service360_draft_preview_id", updatedPo.id || editId);
          } catch {
            // ignore localStorage error
          }
          router.navigate({ to: "/purchase/$id", params: { id: poIdentifier || editId } });
        }
      } else {
        const createdPo = await purchaseService.create(inputPayload);
        if (invoiceFile?.mediaId && isMediaUuid(createdPo.id)) {
          await attachMediaIdsSafe(
            "purchase_invoice_attachment",
            createdPo.id,
            [invoiceFile.mediaId],
            "dispatch attachment",
          );
        }
        const poIdentifier = createdPo.code || createdPo.orderNo || createdPo.id;
        if (status === "Draft") {
          toast.success(`Draft Purchase Order "${poIdentifier}" saved successfully!`);
          router.navigate({
            to: "/purchase/$id",
            params: { id: poIdentifier || createdPo.id },
            search: { backTo: "/purchase" } as Record<string, string>,
            replace: true,
          });
        } else {
          toast.success(`Purchase Order "${poIdentifier}" placed and completed successfully!`, {
            description: "Status is now Completed and inventory stock has been added.",
          });
          router.navigate({
            to: "/purchase/$id",
            params: { id: poIdentifier || createdPo.id },
            search: { backTo: "/purchase" } as Record<string, string>,
            replace: true,
          });
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to ${isEditMode ? "update" : "create"} purchase order: ${msg}`);
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleSaveAsDraft = () => submitPurchaseOrder("Draft");
  const handlePlaceOrder = () => submitPurchaseOrder("Completed");

  const canAccessForm = isEditMode
    ? hasPermission("purchase:edit")
    : hasPermission("purchase:create");

  if (!canAccessForm) {
    return (
      <AppShell
        title={
          <div className="flex items-center gap-3">
            <BackButton fallbackTo="/purchase" />
            <span className="font-bold tracking-tight">
              {isEditMode ? "Edit Purchase Order" : "Raise Purchase Order"}
            </span>
          </div>
        }
      >
        <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center shadow-sm mt-10 space-y-3">
          <div className="text-lg font-bold text-destructive">Access Restricted</div>
          <p className="text-xs text-muted-foreground">
            Your role does not have permission to {isEditMode ? "edit purchase orders" : "create purchase orders"}. Contact your administrator if you need access.
          </p>
          <Link
            to="/purchase"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Back to Purchase
          </Link>
        </div>
      </AppShell>
    );
  }

  /* ════════════════════ JSX ════════════════════ */
  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton fallbackTo="/purchase" />
          <span className="font-bold tracking-tight">
            {isEditMode ? "Edit Purchase Order" : "Raise Purchase Order"}
          </span>
        </div>
      }
    >
      <div className="space-y-5 pb-12">
        {/* Completed Order Notice */}
        {isEditMode && isOrderCompleted && (
          <div className="flex items-center gap-3 p-4 bg-blue-500/10 border border-blue-500/30 text-blue-900 dark:text-blue-200 rounded-xl text-xs font-medium shadow-sm">
            <Info className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
            <div>
              <p className="font-semibold text-sm">Editing Completed Purchase Order</p>
              <p className="text-muted-foreground mt-0.5">
                Inventory stock and supplier payables will be reconciled automatically on save (allowed within 30 days of completion).
              </p>
            </div>
          </div>
        )}

        {/* ──────────────────────────────────── */}
        {/* SECTION 1: Vendor & Logistics        */}
        {/* ──────────────────────────────────── */}
        <SectionCard icon={Building2} title="1. Vendor & Logistics" accentClass="bg-primary/5 text-primary">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Supplier select from GET /api/masters/suppliers/options */}
            <FL label="Supplier / Vendor" required>
              <Select value={supplierId} onValueChange={setSupplierId} disabled={loadingSuppliers}>
                <SelectTrigger className="h-10 text-xs bg-background">
                  <SelectValue placeholder={loadingSuppliers ? "Loading suppliers..." : "Select supplier…"} />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}{s.city ? ` — ${s.city}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

            {/* Guest fields — shown only when Guest selected */}
            {isGuest ? (
              <>
                <FL label="Guest Name" required>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter name…"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="pl-9 h-10 text-xs font-medium"
                    />
                  </div>
                </FL>
                <FL label="Guest Phone Number" required>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="+91 XXXXX XXXXX"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="pl-9 h-10 text-xs font-medium"
                    />
                  </div>
                </FL>
              </>
            ) : (
              <FL label="Supplier Contact Phone">
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    readOnly
                    placeholder="Auto-filled from vendor master…"
                    value={selectedSupplier?.phone || (supplierId ? "Not Available" : "")}
                    className="pl-9 h-10 text-xs bg-muted/30 font-medium text-foreground/80 cursor-default"
                  />
                </div>
              </FL>
            )}

            {/* Order Date */}
            <FL label="Order Date" required>
              <Input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="h-10 text-xs font-medium"
              />
            </FL>
          </div>
        </SectionCard>

        {/* ──────────────────────────────────── */}
        {/* SECTION 2: Line Items (POS Mode)     */}
        {/* ──────────────────────────────────── */}
        <SectionCard
          icon={ClipboardList}
          title="2. Procurement Line Items"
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
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Unit cost already includes GST"
                >
                  GST Included
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleGstOption("Excluded")}
                  className={cn(
                    "px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-all",
                    gstOption === "Excluded"
                      ? "bg-primary text-primary-foreground shadow-xs"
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
                        Active Procurement POS Mode
                      </Badge>
                    </span>
                    <p className="text-[10px] text-muted-foreground">
                      Point barcode scanner or type SKU / name & press <kbd className="font-mono bg-muted px-1 rounded text-[9px] border">Enter</kbd> to add directly to PO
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
                    {isSearchingQuick && <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 mr-1" />}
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
                        No catalog item found matching "{barcodeQuery}". Press Enter to add as custom item or select from combobox below.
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
                                ₹{(p.price || p.mrp || 0).toLocaleString("en-IN")}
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
                const hasProduct = Boolean(row.productId || row.sparePartId || row.name.trim());

                return (
                  <div
                    key={row.id || idx}
                    className="rounded-xl border border-border/70 bg-card p-3.5 space-y-3 shadow-xs hover:border-primary/30 transition-colors"
                  >
                    {/* Top Tier: Product Picker Combobox + Delete Button */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-muted-foreground/80 shrink-0 w-6 text-center font-mono">
                        #{idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <ProductSelectCombobox
                          value={row.sparePartId || row.productId}
                          valueName={row.name}
                          products={catalogProducts}
                          loading={loadingMasters}
                          context="purchase"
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

                    {/* Bottom Tier: All Pricing, Quantity & Tax Fields (Unit Cost, Quantity, GST Rate, Line Total) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-3 pt-2.5 border-t border-border/60 items-end">
                      {/* 1. HSN / SAC Code */}
                      <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground block truncate">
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

                      {/* 2. Unit Cost (₹) with Pricing Info Hover */}
                      <div className="col-span-1 sm:col-span-1 md:col-span-2 lg:col-span-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <label className="text-[11px] font-bold text-foreground flex items-center gap-1">
                              Unit Cost (₹)
                              <span className="text-destructive">*</span>
                            </label>
                            <TooltipProvider delayDuration={100}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    className="text-muted-foreground/80 hover:text-primary transition-colors cursor-pointer inline-flex items-center justify-center p-0.5 rounded hover:bg-muted"
                                    aria-label="Pricing info"
                                  >
                                    <Info className="h-3.5 w-3.5 text-primary" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent
                                  side="top"
                                  align="start"
                                  className="p-2.5 bg-popover text-popover-foreground border shadow-md rounded-md space-y-1.5 z-50 min-w-[150px]"
                                >
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60 pb-1">
                                    Catalog Reference
                                  </div>
                                  {hasProduct ? (
                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center justify-between gap-3">
                                        <span className="text-muted-foreground font-medium">Unit MRP:</span>
                                        <span className="font-bold text-foreground tabular-nums">
                                          ₹{(row.mrp || 0).toLocaleString("en-IN")}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between gap-3">
                                        <span className="text-muted-foreground font-medium">Sell Price:</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                          ₹{(row.sellPrice ?? row.mrp ?? 0).toLocaleString("en-IN")}
                                        </span>
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-muted-foreground italic">
                                      Select an item to view MRP & Sell Price
                                    </span>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-xs">
                            ₹
                          </span>
                          <Input
                            type="number"
                            min={0}
                            step="any"
                            disabled={!hasProduct}
                            value={row.cost === 0 && !hasProduct ? "" : row.cost}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                cost: parseFloat(e.target.value) || 0,
                                offerPrice: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="h-9 pl-6 font-bold text-xs bg-background shadow-2xs text-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                            placeholder="0.00"
                          />
                        </div>
                      </div>

                      {/* 3. Quantity Stepper */}
                      <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                        <label className="text-[11px] font-bold text-foreground block">
                          Quantity
                        </label>
                        <div className="flex items-center rounded-md border border-input shadow-2xs bg-background h-9">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!hasProduct || row.qty <= 1}
                            onClick={() => handleUpdateItem(idx, { qty: Math.max(1, row.qty - 1) })}
                            className="h-8 w-8 rounded-none border-r text-muted-foreground hover:bg-muted cursor-pointer shrink-0 disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            disabled={!hasProduct}
                            value={row.qty}
                            onChange={(e) =>
                              handleUpdateItem(idx, { qty: Math.max(1, parseInt(e.target.value) || 1) })
                            }
                            className="h-8 border-0 text-center font-bold text-xs shadow-none focus-visible:ring-0 disabled:opacity-50"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!hasProduct}
                            onClick={() => handleUpdateItem(idx, { qty: row.qty + 1 })}
                            className="h-8 w-8 rounded-none border-l text-muted-foreground hover:bg-muted cursor-pointer shrink-0 disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {/* 4. GST Rate % */}
                      <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-muted-foreground truncate">
                            GST Rate (%)
                          </span>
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
                          value={row.tax !== undefined ? String(row.tax) : String(defaultGstRate)}
                          onValueChange={(val) =>
                            handleUpdateItem(idx, { tax: parseFloat(val) || 0 })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs bg-background shadow-2xs disabled:opacity-50 font-bold text-foreground">
                            <SelectValue placeholder={row.tax !== undefined ? `${row.tax}% GST` : `${defaultGstRate}% GST`} />
                          </SelectTrigger>
                          <SelectContent>
                            {uniqueTaxOptions.map((t) => (
                              <SelectItem key={t.id} value={String(t.rate)}>
                                {t.label}
                              </SelectItem>
                            ))}
                            {row.tax !== undefined && !uniqueTaxOptions.some((t) => t.rate === row.tax) && (
                              <SelectItem value={String(row.tax)}>
                                {row.tax === 0 ? "0% (Exempt)" : `${row.tax}% GST`}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* 5. Line Total with GST */}
                      <div className="col-span-2 sm:col-span-4 md:col-span-1 lg:col-span-3 space-y-1 text-right">
                        <span className="text-[10px] text-muted-foreground block uppercase font-bold tracking-wider">
                          Line Total
                        </span>
                        <div className="h-9 flex flex-col justify-center items-end bg-muted/30 px-3 rounded-md border border-border/40">
                          <span className="font-black text-foreground text-sm leading-none">
                            ₹{row.total.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[9px] text-muted-foreground mt-0.5">
                            Base: ₹{Math.round(row.subtotal).toLocaleString("en-IN")}
                            {gstOption === "Included" && row.tax !== undefined && row.tax > 0 ? " (GST Incl.)" : ""}
                          </span>
                        </div>
                      </div>
                    </div>
                    {isBatchMode && hasProduct && (
                      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-2.5">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground block">
                            Batch Number <span className="text-rose-500">*</span>
                          </label>
                          <Input
                            value={row.batchNumber || ""}
                            onChange={(e) => handleUpdateItem(idx, { batchNumber: e.target.value })}
                            placeholder="e.g. B2026-01"
                            className="h-8 text-xs font-mono bg-background"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground block">
                            MFG Date <span className="text-muted-foreground font-normal">(Optional)</span>
                          </label>
                          <Input
                            type="date"
                            value={row.manufacturingDate || ""}
                            onChange={(e) => handleUpdateItem(idx, { manufacturingDate: e.target.value })}
                            className="h-8 text-xs bg-background"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground block">
                            Expiry Date <span className="text-muted-foreground font-normal">(Optional)</span>
                          </label>
                          <Input
                            type="date"
                            value={row.expiryDate || ""}
                            onChange={(e) => handleUpdateItem(idx, { expiryDate: e.target.value })}
                            className="h-8 text-xs bg-background"
                          />
                        </div>
                      </div>
                    )}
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
              Add Another Procurement Item
            </Button>
          </div>
        </SectionCard>

        {/* ──────────────────────────────────── */}
        {/* SECTION 3: Remarks & Delivery Notes  */}
        {/* ──────────────────────────────────── */}
        <SectionCard icon={MessageSquare} title="3. Remarks & Procurement Notes" accentClass="bg-amber-500/5 text-amber-700">
          <Textarea
            placeholder="Enter procurement notes, delivery instructions, PO terms, or internal vendor remarks…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="resize-none text-xs bg-background"
          />
        </SectionCard>

        {/* ──────────────────────────────────── */}
        {/* SECTION 4: Payment + Final Breakdown */}
        {/* ──────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Payment Processing */}
          <div className="lg:col-span-3">
            <SectionCard icon={CreditCard} title="Payment Processing" accentClass="bg-blue-500/5 text-blue-700">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FL label="Select Method">
                    <Select value={activePayMethod} onValueChange={setPayMethod} disabled={loadingMasters}>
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
                        className="pl-6"
                      />
                    </div>
                  </FL>
                </div>

                <div className="flex gap-3">
                  <Button
                    className="gap-2 font-semibold px-6 cursor-pointer text-xs h-9"
                    onClick={addPayment}
                  >
                    <Plus className="h-4 w-4" />
                    Add Payment
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 cursor-pointer border-border/70 text-xs h-9"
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
                          <button onClick={() => removePayment(i)} className="ml-1 text-muted-foreground hover:text-destructive transition-colors cursor-pointer">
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
                    Upload Dispatch / Challan Attachment {uploadingInvoiceFile ? "(Uploading…)" : ""}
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
                  {gstOption === "Included" ? "GST Included" : "GST Excluded (+Tax)"}
                </Badge>
              </div>
              <CardContent className="p-5 space-y-4">

                {/* Gross Subtotal */}
                <div className="flex justify-between items-center text-sm font-semibold">
                  <span className="text-muted-foreground">
                    Subtotal Gross Value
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
                    disabled={isSubmitting}
                    onClick={handlePlaceOrder}
                    className="w-full font-bold h-10 cursor-pointer shadow-md gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submittingAction === "complete" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {isEditMode ? (isOrderCompleted ? "Save Changes & Reconcile Stock" : "Save Changes & Place Purchase Order") : "Save & Place Purchase Order"}
                  </Button>
                  {!(isEditMode && isOrderCompleted) && (
                    <Button
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={handleSaveAsDraft}
                      className="w-full border-border/70 hover:bg-muted font-bold h-9 cursor-pointer gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submittingAction === "draft" && (
                        <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      )}
                      {isEditMode ? "Update as Draft" : "Save as Draft"}
                    </Button>
                  )}
                </div>

              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </AppShell>
  );
}
