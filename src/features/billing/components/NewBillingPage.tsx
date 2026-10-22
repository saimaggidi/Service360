import { useRouter } from "@tanstack/react-router";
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
import { customers as defaultCustomers } from "@/lib/mock-data";
import { formatDateISO, formatDisplayDate } from "@/lib/date-utils";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";
import { DiscountInput } from "@/components/shared";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult } from "@/types/masters.types";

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

export interface BillingCustomer {
  id: string;
  name: string;
  phone?: string;
}

export interface LineItem {
  id: string;
  productId?: string;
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
    productId: "",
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

export function populateItemFromCatalog(
  item: LineItem,
  prod: CatalogProductItem,
  defaultGstRate?: number,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const rawMrp = Number(prod.mrp ?? 0);
  const rawPrice = Number(prod.price ?? 0);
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
    productId: prod.id,
    name: prod.name,
    sku: prod.code || "",
    hsn: prod.hsn || "8421",
    cost: offerPrice,
    mrp,
    qty,
    discountType,
    discountValue,
    offerPrice,
    tax: gstRate,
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
  const today = formatDateISO(new Date());

  // Master Data: Taxes, Products & Payment Modes
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductItem[]>([]);
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);

  // Load customers list
  const [customers, setCustomers] = useState<BillingCustomer[]>([]);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      if (saved) {
        setCustomers(JSON.parse(saved));
      } else {
        const mapped: BillingCustomer[] = defaultCustomers.map(c => ({
          id: c.id,
          name: c.name,
          phone: c.phone || "+91 90000 12345"
        }));
        setCustomers(mapped);
      }
    }
  }, []);

  // Fetch Master Taxes, Products and Payment Modes
  useEffect(() => {
    let isMounted = true;
    async function loadMasterData() {
      try {
        setLoadingMasters(true);
        const [taxesRes, productsRes, paymentModesRes] = await Promise.allSettled([
          mastersService.list("taxes", { limit: 100 }),
          mastersService.list("products", { limit: 100 }),
          mastersService.list("payment-modes", { limit: 100 }),
        ]);

        if (!isMounted) return;

        const taxRateMap: Record<string, number> = {};

        if (taxesRes.status === "fulfilled") {
          const rawTaxes = extractMasterRecords(taxesRes.value);
          rawTaxes.forEach((t) => {
            const rateVal =
              t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate))
                ? Number(t.rate)
                : undefined;
            if (rateVal !== undefined) {
              if (t.id) taxRateMap[String(t.id)] = rateVal;
              if (t.code) taxRateMap[String(t.code)] = rateVal;
              if (t._id) taxRateMap[String(t._id)] = rateVal;
              if (t.name) taxRateMap[String(t.name).toLowerCase()] = rateVal;
            }
          });

          const mappedTaxes: QuotationTaxOption[] = rawTaxes
            .filter((t) => t.isActive !== false)
            .map((t) => {
              const rateVal =
                t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate))
                  ? Number(t.rate)
                  : 0;
              const nameVal = extractSafeString((t.name || t.taxName) as StringOrRecord, `GST ${rateVal}%`);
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
            .sort((a, b) => b.rate - a.rate);

          setTaxOptions(mappedTaxes);
        }

        if (productsRes.status === "fulfilled") {
          const rawProds = extractMasterRecords(productsRes.value);
          const mappedProducts: CatalogProductItem[] = rawProds
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
            .map((r) => {
              const mrpVal = Number(r.mrp ?? r.sellPrice ?? r.price ?? 0);
              const priceVal = Number(r.sellPrice ?? r.price ?? r.mrp ?? 0);
              const nameVal = extractSafeString((r.name || r.code) as StringOrRecord, "Product");
              const codeVal = extractSafeString((r.code || r.sku) as StringOrRecord, "") || undefined;
              const hsnVal = extractSafeString(r.hsn as StringOrRecord, "8421") || "8421";
              const categoryVal = extractSafeString((r.category || r.categoryId) as StringOrRecord, "") || undefined;
              let gstRateVal: number | undefined = undefined;
              if (r.rate !== undefined && r.rate !== null && !isNaN(Number(r.rate))) {
                gstRateVal = Number(r.rate);
              } else if (r.gstRate !== undefined && r.gstRate !== null && !isNaN(Number(r.gstRate))) {
                gstRateVal = Number(r.gstRate);
              } else if (r.taxRate !== undefined && r.taxRate !== null && !isNaN(Number(r.taxRate))) {
                gstRateVal = Number(r.taxRate);
              } else if (typeof r.tax === "object" && r.tax !== null && "rate" in r.tax) {
                gstRateVal = Number((r.tax as { rate?: number }).rate);
              } else if (r.taxId && taxRateMap[r.taxId] !== undefined) {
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
                gstRate: gstRateVal,
                taxId: r.taxId ? String(r.taxId) : undefined,
              };
            });

          setCatalogProducts(mappedProducts);
        }

        if (paymentModesRes.status === "fulfilled") {
          const rawModes = extractMasterRecords(paymentModesRes.value);
          const mappedModes: BillingPaymentMode[] = rawModes
            .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
            .map((r) => ({
              id: String(r.id || r._id || r.code || r.name),
              name: extractSafeString((r.name || r.code) as StringOrRecord, "Payment Mode"),
              code: extractSafeString(r.code as StringOrRecord, "") || undefined,
              isDefault: Boolean(r.isDefault),
            }));

          setPaymentModes(mappedModes);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("Failed to load masters for billing:", msg);
      } finally {
        if (isMounted) setLoadingMasters(false);
      }
    }

    loadMasterData();
    return () => {
      isMounted = false;
    };
  }, []);

  /* ── Section 1: Customer Details ── */
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  // Distribution warehouse input is hidden in UI per user request, but retained in state
  const [warehouse, setWarehouse] = useState("Bengaluru Main Warehouse");
  const [orderDate, setOrderDate] = useState(today);

  // Auto-fill customer name when existing customer phone number is entered
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    const cleanPhone = val.replace(/\D/g, "");
    if (cleanPhone.length >= 7) {
      const matched = customers.find((c) => {
        if (!c.phone) return false;
        const cClean = c.phone.replace(/\D/g, "");
        return cClean.endsWith(cleanPhone) || cleanPhone.endsWith(cClean) || cClean === cleanPhone;
      });
      if (matched && matched.name) {
        setCustomerName(matched.name);
        toast.info(`Found customer: "${matched.name}"`);
      }
    }
  };

  const handleNameChange = (val: string) => {
    setCustomerName(val);
    if (!customerPhone && val.trim().length >= 3) {
      const matched = customers.find(
        (c) => c.name.toLowerCase() === val.trim().toLowerCase()
      );
      if (matched && matched.phone) {
        setCustomerPhone(matched.phone);
      }
    }
  };

  /* ── Section 2: Line Items ── */
  const [items, setItems] = useState<LineItem[]>([createEmptyLineItem()]);
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Included");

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

  // Filtered products for quick-add / barcode suggestions
  const filteredQuickProducts = useMemo(() => {
    const q = barcodeQuery.trim().toLowerCase();
    if (!q) return [];
    return catalogProducts
      .filter((p) => {
        const nameMatch = p.name.toLowerCase().includes(q);
        const codeMatch = p.code && p.code.toLowerCase().includes(q);
        const hsnMatch = p.hsn && p.hsn.toLowerCase().includes(q);
        const catMatch = p.category && p.category.toLowerCase().includes(q);
        return nameMatch || codeMatch || hsnMatch || catMatch;
      })
      .slice(0, 8);
  }, [barcodeQuery, catalogProducts]);

  const handleUpdateItem = (idx: number, updates: Partial<LineItem>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        return calculateLineItem(item, updates, gstOption);
      })
    );
  };

  const handleSelectProduct = (idx: number, prod: CatalogProductItem) => {
    const currentItem = items[idx] || createEmptyLineItem();
    const updated = populateItemFromCatalog(currentItem, prod, undefined, gstOption);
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
    // Check if product already exists in line items
    const existingIdx = items.findIndex(
      (i) => (i.productId && i.productId === prod.id) || (i.name && i.name.toLowerCase() === prod.name.toLowerCase())
    );

    if (existingIdx !== -1) {
      // Increment quantity
      const existing = items[existingIdx];
      const newQty = (existing.qty || 1) + 1;
      const updatedRow = calculateLineItem(existing, { qty: newQty }, gstOption);
      setItems((prev) => prev.map((item, idx) => (idx === existingIdx ? updatedRow : item)));
      toast.success(`Incremented quantity: "${prod.name}" (Qty: ${newQty})`);
    } else {
      // If the last row is completely empty, populate it instead of appending
      const lastRow = items[items.length - 1];
      const isLastRowBlank = items.length === 1 && !lastRow.productId && !lastRow.name.trim();

      const populated = populateItemFromCatalog(isLastRowBlank ? lastRow : createEmptyLineItem(), prod, undefined, gstOption);

      if (isLastRowBlank) {
        setItems([populated]);
      } else {
        setItems((prev) => [...prev, populated]);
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

      // 1. Try exact match on SKU/code
      let matched = catalogProducts.find((p) => p.code && p.code.toLowerCase() === query);
      // 2. Try exact match on name
      if (!matched) {
        matched = catalogProducts.find((p) => p.name.toLowerCase() === query);
      }
      // 3. Try exact match on ID
      if (!matched) {
        matched = catalogProducts.find((p) => p.id.toLowerCase() === query);
      }
      // 4. Fallback to first filtered suggestion
      if (!matched && filteredQuickProducts.length > 0) {
        matched = filteredQuickProducts[0];
      }

      if (matched) {
        handleQuickAddProduct(matched);
      } else {
        toast.error(`No product found matching barcode/SKU: "${barcodeQuery}"`);
      }
    } else if (e.key === "Escape") {
      setIsBarcodeSearchOpen(false);
    }
  };

  const canAddRow = items.length > 0 && items.every((i) => Boolean(i.productId || i.name.trim()));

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

  /* ── Save Invoice Logic ── */
  const saveInvoice = (
    status: "Draft" | "Paid" | "Partial" | "Unpaid",
    dueDetails?: {
      dueDate?: string;
      dueNotes?: string;
    }
  ) => {
    const customerObj = {
      name: customerName.trim() || "Walk-in Customer",
      phone: customerPhone.trim(),
    };

    const invoiceId = `INV-${Math.floor(9000 + Math.random() * 1000)}`;
    
    // Determine exact payment status based on applied amounts
    const finalStatus = status === "Draft" 
      ? "Draft" 
      : totalPaid >= grandTotal 
        ? "Paid" 
        : totalPaid > 0 
          ? "Partial" 
          : "Unpaid";

    const resolvedDueDate = dueDetails?.dueDate || (duePayment > 0 ? dueRepaymentDate : "—");

    const newInvoice = {
      id: invoiceId,
      customer: customerObj.name,
      customerPhone: customerObj.phone,
      date: orderDate,
      amount: grandTotal,
      paid: totalPaid,
      status: finalStatus,
      due: resolvedDueDate,
      dueDate: resolvedDueDate,
      dueAmount: duePayment,
      dueNotes: dueDetails?.dueNotes || "",
      warehouse,
      items,
      mrp: discountBase,
      discountPct,
      discountAmt,
      discountType: billDiscountType,
      discountValue: billDiscountValue,
      taxableAmt,
      gstAmt,
      gstOption,
      otherCharges: otherAmt,
      payments: appliedPayments,
      notes: notes + (dueDetails?.dueNotes ? `\n[Due: ₹${duePayment.toLocaleString("en-IN")} on ${resolvedDueDate} - ${dueDetails.dueNotes}]` : ""),
      attachmentFile: invoiceFile ? { name: invoiceFile.name, url: invoiceFile.url } : null
    };

    if (typeof window !== "undefined") {
      localStorage.setItem(`invoice_${invoiceId}`, JSON.stringify(newInvoice));
      
      const savedBilling = localStorage.getItem("billing_invoices_list");
      const listBilling = savedBilling ? JSON.parse(savedBilling) : [];
      listBilling.unshift(newInvoice);
      localStorage.setItem("billing_invoices_list", JSON.stringify(listBilling));

      const savedList = localStorage.getItem("invoices_list");
      const list = savedList ? JSON.parse(savedList) : [];
      list.unshift(newInvoice);
      localStorage.setItem("invoices_list", JSON.stringify(list));
    }

    return newInvoice;
  };

  const handleSaveAsDraft = () => {
    if (!customerName.trim() && !customerPhone.trim()) {
      toast.error("Please enter a customer name or phone number.");
      return;
    }
    const inv = saveInvoice("Draft");
    toast.success(`Draft Invoice ${inv.id} saved.`);
    router.navigate({ to: "/billing" });
  };

  const handleGenerateInvoice = () => {
    if (!customerName.trim()) {
      toast.error("Please enter customer name.");
      return;
    }
    const hasItems = items.some((i) => Boolean(i.name.trim() || i.productId));
    if (!hasItems) {
      toast.error("Add at least one product line item.");
      return;
    }

    // Intercept when there is an unpaid balance
    if (duePayment > 0) {
      setIsDueModalOpen(true);
      return;
    }

    const inv = saveInvoice("Paid");
    toast.success(`Invoice ${inv.id} created successfully!`);
    router.navigate({ to: "/billing" });
  };

  const handleConfirmDueAndGenerate = ({ repaymentDate, notes: noteContent }: BalanceDueConfirmData) => {
    setDueRepaymentDate(repaymentDate);
    setDueRepaymentNotes(noteContent);

    const inv = saveInvoice(totalPaid > 0 ? "Partial" : "Unpaid", {
      dueDate: repaymentDate,
      dueNotes: noteContent,
    });

    setIsDueModalOpen(false);
    toast.success(`Invoice ${inv.id} created successfully!`);
    router.navigate({ to: "/billing" });
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/billing" })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">Create Sales Invoice</span>
        </div>
      }
      subtitle="Issue a new GST-compliant sales invoice — select customer, configure products, process payments."
    >
      <div className="space-y-5 pb-28">

        {/* SECTION 1: Customer Details (Single row: Customer Name, Phone, Invoice Date) */}
        <SectionCard icon={Building2} title="1. Customer & Invoice Logistics" accentClass="bg-primary/5 text-primary">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* 1. Customer Name */}
            <FL label="Customer Name" required>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Enter customer name…"
                  value={customerName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="pl-9 h-10 text-xs font-medium"
                />
              </div>
            </FL>

            {/* 2. Customer Phone Number */}
            <FL label="Customer Phone Number" required>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Enter phone number (auto-fills if existing)…"
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className="pl-9 h-10 text-xs font-medium"
                />
              </div>
            </FL>

            {/* 3. Invoice Date */}
            <FL label="Invoice Date" required>
              <Input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="h-10 text-xs font-medium"
              />
            </FL>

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
                        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/40 flex justify-between">
                          <span>Matching Products ({filteredQuickProducts.length})</span>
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
                              <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono mt-0.5">
                                {p.code && <span className="bg-muted px-1 rounded">SKU: {p.code}</span>}
                                {p.hsn && <span>HSN: {p.hsn}</span>}
                                {p.category && <span className="text-muted-foreground/80">• {p.category}</span>}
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
                const hasProduct = Boolean(row.productId || row.name.trim());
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
                          value={row.productId}
                          valueName={row.name}
                          products={catalogProducts}
                          loading={loadingMasters}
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
                    className="w-full bg-primary hover:bg-primary/95 text-white font-bold h-10 cursor-pointer shadow-md gap-1.5"
                  >
                    <Save className="h-4 w-4" />
                    Save & Generate Invoice
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleSaveAsDraft}
                    className="w-full border-border/70 hover:bg-muted font-bold h-9 cursor-pointer gap-1.5"
                  >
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
