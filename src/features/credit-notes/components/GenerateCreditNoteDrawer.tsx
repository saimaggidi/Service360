import { useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DiscountInput, type DiscountType } from "@/components/shared";
import { ProductSelectCombobox, type CatalogProductItem } from "@/components/shared/catalog";
import { cn } from "@/lib/utils";
import { formatDateISO, formatDisplayDate } from "@/lib/date-utils";
import { customerService } from "@/features/customers/services/customer.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { mastersService } from "@/features/masters/services/masters.service";
import {
  buildPaymentModeOptions,
  buildTaxOptionsAndMap,
  calculateLineItem,
  computeLineBreakdown,
  createEmptyLineItem,
  extractOptionRecords,
  mapItemSearchResultsToCatalog,
  matchesItem,
  populateItemFromCatalog,
  resolveProductGstRate,
  type BillingPaymentMode,
  type LineItem,
  type QuotationTaxOption,
} from "@/features/billing/utils/billing-line-items";
import { CREDIT_NOTE_REASONS, creditNoteService } from "@/features/credit-notes/services/credit-note.service";
import { mapCreditNoteItemsToLineItems } from "@/features/credit-notes/utils/credit-note-helpers";
import { ConvertCreditNoteToInvoiceModal } from "./ConvertCreditNoteToInvoiceModal";
import type {
  ConvertToInvoiceResponse,
  CreditNoteItemType,
  CreditNoteLineItemInput,
  CreditNoteRecord,
  CreditNoteType,
} from "@/types/credit-note.types";
import type { CustomerOptionItem } from "@/types/customer.types";
import type { CustomerProduct } from "@/types/customer-product.types";
import { toast } from "sonner";
import { sanitizePhoneInput } from "@/lib/phone";
import {
  ArrowLeft,
  ArrowRight,
  BadgeIndianRupee,
  Barcode,
  CheckCircle2,
  ClipboardList,
  FileText,
  IndianRupee,
  Loader2,
  Minus,
  Phone,
  Plus,
  Printer,
  ReceiptText,
  Send,
  Trash2,
  User,
  X,
} from "lucide-react";

export interface GenerateCreditNotePreselectedCustomer {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  gstin?: string | null;
  address?: string | null;
}

export interface GenerateCreditNoteDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (savedCn: CreditNoteRecord) => void | Promise<void>;
  onConverted?: (result: ConvertToInvoiceResponse) => void | Promise<void>;
  preselectedCustomer?: GenerateCreditNotePreselectedCustomer | null;
  creditNoteToEdit?: CreditNoteRecord | null;
}

const formatInr = (n: number | undefined | null) => {
  if (n === undefined || n === null || Number.isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

const getInitials = (n: string) =>
  (n || "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function CustomerSuggestionsDropdown({
  suggestions,
  onSelect,
}: {
  suggestions: CustomerOptionItem[];
  onSelect: (c: CustomerOptionItem) => void;
}) {
  if (suggestions.length === 0) return null;
  return (
    <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg">
      <div className="bg-muted/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Matching Customers ({suggestions.length})
      </div>
      {suggestions.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onSelect(c)}
          className="flex w-full items-center justify-between border-b border-border/40 px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-muted/70 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {getInitials(c.name) || "C"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{c.name}</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                {c.phone || "No phone"}
              </p>
            </div>
          </div>
          {c.city && (
            <span className="ml-2 shrink-0 text-[10px] text-muted-foreground">{c.city}</span>
          )}
        </button>
      ))}
    </div>
  );
}

function SummaryRow({ k, v, bold, tone }: { k: string; v: string; bold?: boolean; tone?: string }) {
  return (
    <div className={cn("flex items-center justify-between", bold && "text-base font-bold")}>
      <span className={cn(!bold && "text-muted-foreground")}>{k}</span>
      <span className={cn("tabular-nums", tone)}>{v}</span>
    </div>
  );
}

function MiniMetric({ k, v, tone }: { k: string; v: string; tone?: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className={cn("mt-0.5 text-lg font-bold tabular-nums", tone)}>{v}</div>
    </div>
  );
}

function DetailField({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="font-medium">{v}</div>
    </div>
  );
}

export function GenerateCreditNoteDrawer({
  open,
  onOpenChange,
  onSave,
  onConverted,
  preselectedCustomer,
  creditNoteToEdit,
}: GenerateCreditNoteDrawerProps) {
  const isEditMode = Boolean(creditNoteToEdit);
  const [step, setStep] = useState(0);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerGstin, setCustomerGstin] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  const [customerOptions, setCustomerOptions] = useState<CustomerOptionItem[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductItem[]>([]);
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [paymentModes, setPaymentModes] = useState<BillingPaymentMode[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [loadingEditDetails, setLoadingEditDetails] = useState(false);
  const taxRateMapRef = useRef<Record<string, number>>({});

  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);
  const [customerSuggestions, setCustomerSuggestions] = useState<CustomerOptionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearchField, setActiveSearchField] = useState<"phone" | "name" | null>(null);

  // Step 1: Credit Note Type (Option A Product-Based vs Option B Direct Amount) & Line Items
  const [noteType, setNoteType] = useState<CreditNoteType>("product");
  const [description, setDescription] = useState("");
  const [customerProductId, setCustomerProductId] = useState<string | null>(null);
  const [sourceSalesOrderId, setSourceSalesOrderId] = useState<string | null>(null);
  const [customerProducts, setCustomerProducts] = useState<CustomerProduct[]>([]);
  const [loadingCustomerProducts, setLoadingCustomerProducts] = useState(false);
  const [items, setItems] = useState<LineItem[]>([createEmptyLineItem()]);
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Included");
  const [billDiscountType, setBillDiscountType] = useState<DiscountType>("amount");
  const [billDiscountValue, setBillDiscountValue] = useState<number>(0);

  // Quick search bar state (matching Billing /api/masters/item-search?context=sales)
  const [quickQuery, setQuickQuery] = useState("");
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [liveQuickResults, setLiveQuickResults] = useState<CatalogProductItem[]>([]);
  const quickSearchContainerRef = useRef<HTMLDivElement>(null);
  const quickSearchInputRef = useRef<HTMLInputElement>(null);

  // Step 2 & 3: Credit / Advance & Issuance
  const [advance, setAdvance] = useState(0);
  const [reason, setReason] = useState<string>(CREDIT_NOTE_REASONS[0]);
  const [payMode, setPayMode] = useState("");
  const activePayMode =
    payMode ||
    paymentModes.find((m) => m.isDefault)?.name ||
    paymentModes[0]?.name ||
    "";
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");
  const [issued, setIssued] = useState(false);
  const [isIssuing, setIsIssuing] = useState(false);
  const isSavingRef = useRef(false);
  const [invoiced, setInvoiced] = useState(false);
  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [conversionResult, setConversionResult] = useState<ConvertToInvoiceResponse | null>(null);
  const [savedCnRecord, setSavedCnRecord] = useState<CreditNoteRecord | null>(null);
  const displayCnCode = savedCnRecord?.code ?? creditNoteToEdit?.code ?? "Auto-generated";
  const displayInvNumber = savedCnRecord?.convertedInvoiceNumber ?? "";

  const suggestionsContainerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const resolvingCustomerRef = useRef("");
  const hydratedKeyRef = useRef<string | null>(null);

  const cleanPhoneDigits = customerPhone.replace(/\D/g, "");
  const isExistingCustomer = Boolean(customerId);
  const isNewCustomerDetected =
    !isExistingCustomer &&
    cleanPhoneDigits.length >= 7 &&
    !isSearchingCustomer &&
    customerSuggestions.length === 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsContainerRef.current &&
        !suggestionsContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
      if (
        quickSearchContainerRef.current &&
        !quickSearchContainerRef.current.contains(event.target as Node)
      ) {
        setIsQuickSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  // Load live customers, taxes & catalog items (products + spare parts + services) using Billing APIs
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function loadDrawerMasterData() {
      setLoadingMasters(true);
      const [taxesRes, itemsRes, paymentModesRes, customersRes] = await Promise.allSettled([
        mastersService.getOptions("taxes").catch(() => mastersService.list("taxes", { limit: 100 })),
        mastersService.itemSearch({ context: "sales", limit: 100 }),
        mastersService.getOptions("payment-modes"),
        customerService.getOptions({ isActive: true }),
      ]);
      if (!isMounted) return;

      let taxMap: Record<string, number> = {};
      if (taxesRes.status === "fulfilled") {
        const rawTaxes = extractOptionRecords(taxesRes.value);
        const parsedTaxes = buildTaxOptionsAndMap(rawTaxes);
        taxMap = parsedTaxes.taxRateMap;
        taxRateMapRef.current = taxMap;
        setTaxOptions(parsedTaxes.taxOptions);
      }

      if (itemsRes.status === "fulfilled") {
        const rawItems = Array.isArray(itemsRes.value) ? itemsRes.value : [];
        setCatalogProducts(mapItemSearchResultsToCatalog(rawItems, taxMap));
      }

      if (paymentModesRes.status === "fulfilled") {
        setPaymentModes(buildPaymentModeOptions(extractOptionRecords(paymentModesRes.value)));
      }

      if (customersRes.status === "fulfilled") {
        setCustomerOptions(
          customersRes.value.filter((c) => c.isActive !== false && Boolean(c.name || c.id))
        );
      }
      setLoadingMasters(false);
    }

    void loadDrawerMasterData();
    return () => {
      isMounted = false;
    };
  }, [open]);

  // Hydrate wizard state cleanly for Edit Mode or Preselected Customer on drawer open
  useEffect(() => {
    if (!open) {
      hydratedKeyRef.current = null;
      setLoadingEditDetails(false);
      return;
    }

    const applyCreditNoteRecord = (note: CreditNoteRecord) => {
      const targetGst = note.gstOption === "Excluded" ? "Excluded" : "Included";
      setStep(0);
      setNoteType(note.noteType === "direct" ? "direct" : "product");
      setDescription(note.description || "");
      setCustomerProductId(note.customerProductId || null);
      setSourceSalesOrderId(note.sourceSalesOrderId || null);
      setCustomerId(note.customerId || "");
      setCustomerName(note.customerName || "");
      setCustomerPhone(note.customerPhone || "");
      setCustomerEmail(note.customerEmail || "");
      setCustomerCity(note.customerCity || "");
      setCustomerGstin(note.customerGstin || "");
      setCustomerAddress(note.customerAddress || "");
      setGstOption(targetGst);
      setBillDiscountType(note.billDiscountType === "percent" ? "percent" : "amount");
      setBillDiscountValue(Number(note.billDiscountValue || 0));
      setItems(
        note.noteType === "direct"
          ? [createEmptyLineItem()]
          : mapCreditNoteItemsToLineItems(note.items, targetGst)
      );
      setAdvance(Number(note.creditAmount || 0));
      setReason(note.reason || CREDIT_NOTE_REASONS[0]);
      setPayMode(note.paymentMode || "");
      setReferenceNo(note.referenceNo || "");
      setNotes(note.notes || "");
      setIssued(false);
      setInvoiced(false);
      setSavedCnRecord(note);
    };

    if (creditNoteToEdit) {
      const editKey = `edit:${creditNoteToEdit.creditNoteId}`;
      if (hydratedKeyRef.current === editKey) return;
      hydratedKeyRef.current = editKey;

      let isMounted = true;
      if (Array.isArray(creditNoteToEdit.items) && creditNoteToEdit.items.length > 0) {
        applyCreditNoteRecord(creditNoteToEdit);
      } else {
        applyCreditNoteRecord(creditNoteToEdit);
        setLoadingEditDetails(true);
        creditNoteService
          .getById(creditNoteToEdit.creditNoteId)
          .then((fullNote) => {
            if (isMounted) applyCreditNoteRecord(fullNote);
          })
          .catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : "Failed to load credit note items";
            toast.error(msg);
          })
          .finally(() => {
            if (isMounted) setLoadingEditDetails(false);
          });
      }
      return () => {
        isMounted = false;
      };
    }

    if (preselectedCustomer) {
      const custKey = `cust:${preselectedCustomer.id}`;
      if (hydratedKeyRef.current === custKey) return;
      hydratedKeyRef.current = custKey;

      setCustomerId(preselectedCustomer.id);
      setCustomerName(preselectedCustomer.name || "");
      setCustomerPhone(preselectedCustomer.phone || "");
      setCustomerEmail(preselectedCustomer.email || "");
      setCustomerCity(preselectedCustomer.city || "");
      setCustomerGstin(preselectedCustomer.gstin || "");
      setCustomerAddress(preselectedCustomer.address || "");
    }
  }, [open, creditNoteToEdit, preselectedCustomer]);

  // Live debounce search for quick-add barcode / SKU / name search
  useEffect(() => {
    const q = quickQuery.trim();
    if (!q || q.length < 2) {
      setLiveQuickResults([]);
      return;
    }

    const abortCtrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const results = await mastersService.itemSearch(
          { q, context: "sales", limit: 10 },
          { signal: abortCtrl.signal }
        );
        if (abortCtrl.signal.aborted) return;
        setLiveQuickResults(
          Array.isArray(results) ? mapItemSearchResultsToCatalog(results, taxRateMapRef.current) : []
        );
      } catch {
        if (!abortCtrl.signal.aborted) setLiveQuickResults([]);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      abortCtrl.abort();
    };
  }, [quickQuery]);

  const filteredQuickProducts = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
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
    return merged.slice(0, 12);
  }, [quickQuery, catalogProducts, liveQuickResults]);

  const runCustomerSearch = (queryValue: string, field: "phone" | "name") => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (searchAbortRef.current) searchAbortRef.current.abort();

    const trimmed = queryValue.trim();
    const minLen = field === "name" ? 2 : 1;
    if (trimmed.length < minLen) {
      setCustomerSuggestions([]);
      setIsSearchingCustomer(false);
      setShowSuggestions(false);
      return;
    }

    setActiveSearchField(field);
    setIsSearchingCustomer(true);
    setShowSuggestions(true);

    searchTimeoutRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      searchAbortRef.current = abortCtrl;
      try {
        const cleanQuery = trimmed.replace(/\D/g, "");
        const apiResults = await customerService.getOptions(
          { search: trimmed },
          { signal: abortCtrl.signal }
        );
        if (abortCtrl.signal.aborted) return;

        const localMatches = customerOptions.filter((c) => {
          if (!c.name && !c.phone) return false;
          const cleanPhone = (c.phone || "").replace(/\D/g, "");
          const nameMatches = (c.name || "").toLowerCase().includes(trimmed.toLowerCase());
          const phoneMatches =
            cleanQuery.length > 0 &&
            cleanPhone.length > 0 &&
            (cleanPhone.includes(cleanQuery) || cleanQuery.includes(cleanPhone));
          return nameMatches || phoneMatches;
        });

        const mergedMap = new Map<string, CustomerOptionItem>();
        [...localMatches, ...apiResults].forEach((c) => {
          if (c && c.id && !mergedMap.has(c.id)) {
            mergedMap.set(c.id, c);
          }
        });

        const matches = Array.from(mergedMap.values());
        setCustomerSuggestions(matches);
        setIsSearchingCustomer(false);
        setShowSuggestions(matches.length > 0);
      } catch (err) {
        if (!abortCtrl.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[GenerateCreditNoteDrawer] Search error:", msg);
          setIsSearchingCustomer(false);
        }
      }
    }, 300);
  };

  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    if (customerId) {
      resolvingCustomerRef.current = "";
      setCustomerId("");
    }
    runCustomerSearch(val, "phone");
  };

  const handleNameChange = (val: string) => {
    setCustomerName(val);
    if (!customerId) {
      runCustomerSearch(val, "name");
    }
  };

  const clearSelectedCustomer = () => {
    resolvingCustomerRef.current = "";
    setCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setCustomerCity("");
    setCustomerGstin("");
    setCustomerAddress("");
    setCustomerSuggestions([]);
    setShowSuggestions(false);
  };

  const selectExistingCustomer = async (c: CustomerOptionItem) => {
    resolvingCustomerRef.current = c.id;
    setCustomerId(c.id);
    setCustomerName(c.name || "");
    if (c.phone) setCustomerPhone(c.phone);
    if (c.email) setCustomerEmail(c.email);
    if (c.city) setCustomerCity(c.city);
    if (c.address) setCustomerAddress(c.address);
    setShowSuggestions(false);
    setCustomerSuggestions([]);

    try {
      const full = await customerService.resolveCustomer(c.id);
      if (resolvingCustomerRef.current !== c.id || !full) return;
      if (full.name) setCustomerName(full.name);
      if (full.phone) setCustomerPhone(full.phone);
      if (full.email) setCustomerEmail(full.email);
      if (full.city) setCustomerCity(full.city);
      if (full.gstin || full.gstId) setCustomerGstin(full.gstin || full.gstId || "");
      if (full.billingAddress || full.address) {
        setCustomerAddress(full.billingAddress || full.address);
      }
    } catch {
      // Keep basic CustomerOptionItem details populated
    }
  };

  // Line Item Handlers (parity with NewBillingPage)
  const handleToggleGstOption = (newOption: "Included" | "Excluded") => {
    setGstOption(newOption);
    setItems((prev) => prev.map((item) => calculateLineItem(item, {}, newOption)));
  };

  const handleUpdateItem = (idx: number, updates: Partial<LineItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? calculateLineItem(item, updates, gstOption) : item))
    );
  };

  const handleSelectProduct = (idx: number, prod: CatalogProductItem) => {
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
      toast.info(`"${prod.name}" is already listed. Increased quantity to ${newQty}.`);
      return;
    }

    const currentItem = items[idx] || createEmptyLineItem();
    const resolvedGst = prod.gstRate ?? resolveProductGstRate(prod, taxRateMapRef.current);
    const updated = populateItemFromCatalog(currentItem, prod, resolvedGst, gstOption);
    setItems((prev) => prev.map((item, i) => (i === idx ? updated : item)));
  };

  const handleClearItemProduct = (idx: number) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? createEmptyLineItem() : item)));
  };

  const handleAddItemRow = () => {
    setItems((prev) => [...prev, createEmptyLineItem()]);
  };

  const handleRemoveItemRow = (idx: number) => {
    if (items.length <= 1) {
      setItems([createEmptyLineItem()]);
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleQuickAddProduct = (prod: CatalogProductItem) => {
    const existingIdx = items.findIndex((i) => matchesItem(i, prod));
    if (existingIdx !== -1) {
      const existing = items[existingIdx];
      const newQty = (existing.qty || 1) + 1;
      const updatedRow = calculateLineItem(existing, { qty: newQty }, gstOption);
      setItems((prev) => prev.map((item, idx) => (idx === existingIdx ? updatedRow : item)));
      toast.info(`Increased "${prod.name}" quantity to ${newQty}.`);
    } else {
      const emptyIdx = items.findIndex(
        (i) => !i.productId && !i.sparePartId && !i.serviceTypeId && !i.name.trim()
      );
      const resolvedGst = prod.gstRate ?? resolveProductGstRate(prod, taxRateMapRef.current);
      if (emptyIdx !== -1) {
        setItems((prev) =>
          prev.map((it, idx) =>
            idx === emptyIdx ? populateItemFromCatalog(it, prod, resolvedGst, gstOption) : it
          )
        );
      } else {
        setItems((prev) => [
          ...prev,
          populateItemFromCatalog(createEmptyLineItem(), prod, resolvedGst, gstOption),
        ]);
      }
      toast.success(`Added "${prod.name}" to line items.`);
    }

    setQuickQuery("");
    setIsQuickSearchOpen(false);
    quickSearchInputRef.current?.focus();
  };

  const handleQuickSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = quickQuery.trim().toLowerCase();
      if (!q) return;
      const matched =
        catalogProducts.find(
          (p) =>
            (p.code && p.code.toLowerCase() === q) ||
            p.name.toLowerCase() === q ||
            p.id.toLowerCase() === q
        ) || filteredQuickProducts[0];
      if (matched) {
        handleQuickAddProduct(matched);
      } else {
        toast.error(`No item found matching "${quickQuery}"`);
      }
    } else if (e.key === "Escape") {
      setIsQuickSearchOpen(false);
    }
  };

  useEffect(() => {
    if (!open || !customerId) {
      setCustomerProducts([]);
      return;
    }
    let active = true;
    setLoadingCustomerProducts(true);
    customerProductService
      .listByCustomer(customerId)
      .then((list) => {
        if (active) setCustomerProducts(list);
      })
      .catch(() => {
        if (active) setCustomerProducts([]);
      })
      .finally(() => {
        if (active) setLoadingCustomerProducts(false);
      });
    return () => {
      active = false;
    };
  }, [open, customerId]);

  const activeItems = useMemo(
    () =>
      items.filter((i) =>
        Boolean(i.productId || i.sparePartId || i.serviceTypeId || i.name.trim())
      ),
    [items]
  );

  const breakdown = useMemo(
    () => computeLineBreakdown(activeItems, gstOption, billDiscountType, billDiscountValue),
    [activeItems, gstOption, billDiscountType, billDiscountValue]
  );

  const {
    discountBase,
    discountAmt,
    netProductValue,
    taxableAmt,
    gstAmt,
    grandTotal,
  } = breakdown;

  const adjustedCreditFloor = Number(creditNoteToEdit?.adjustedAmount || 0);
  const effectiveGrandTotal = noteType === "direct" ? Math.max(0, Number(advance) || 0) : grandTotal;
  const effectiveAdvance =
    noteType === "direct" ? Math.max(0, Number(advance) || 0) : Math.min(advance, grandTotal);
  const balance = noteType === "direct" ? 0 : Math.max(effectiveGrandTotal - effectiveAdvance, 0);
  const issueDateISO =
    isEditMode && creditNoteToEdit?.issueDate
      ? formatDateISO(creditNoteToEdit.issueDate)
      : formatDateISO(new Date());

  const reviewStepIndex = noteType === "direct" ? 2 : 3;
  const steps =
    noteType === "direct"
      ? ["Customer", "Amount & Payment", isEditMode ? "Review & Save" : "Review & Issue"]
      : ["Customer", "Products", "Credit Amount", isEditMode ? "Review & Save" : "Review & Issue"];

  const step0Ok = customerName.trim() !== "" && (isExistingCustomer || customerPhone.trim() !== "");
  const step1Ok =
    noteType === "direct"
      ? (effectiveAdvance > 0 || (isEditMode && creditNoteToEdit?.status === "Draft")) &&
        reason.trim() !== ""
      : activeItems.length > 0 && grandTotal >= adjustedCreditFloor;
  const step2ProductOk =
    (effectiveAdvance > 0 || (isEditMode && creditNoteToEdit?.status === "Draft")) &&
    effectiveAdvance >= adjustedCreditFloor;

  // Validity of every step before Review, in order.
  const stepValidity = noteType === "direct" ? [step0Ok, step1Ok] : [step0Ok, step1Ok, step2ProductOk];
  const stepOk = stepValidity[step] ?? true;
  const firstInvalidStep = stepValidity.findIndex((ok) => !ok);
  // A step can be reached only when every earlier step is valid.
  const canReachStep = (target: number) =>
    target <= step || firstInvalidStep === -1 || target <= firstInvalidStep;

  const reset = () => {
    resolvingCustomerRef.current = "";
    hydratedKeyRef.current = null;
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (searchAbortRef.current) searchAbortRef.current.abort();
    setStep(0);
    setCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setCustomerCity("");
    setCustomerGstin("");
    setCustomerAddress("");
    setCustomerSuggestions([]);
    setShowSuggestions(false);
    setActiveSearchField(null);
    setNoteType("product");
    setDescription("");
    setCustomerProductId(null);
    setSourceSalesOrderId(null);
    setItems([createEmptyLineItem()]);
    setGstOption("Included");
    setBillDiscountType("amount");
    setBillDiscountValue(0);
    setQuickQuery("");
    setIsQuickSearchOpen(false);
    setAdvance(0);
    setReason(CREDIT_NOTE_REASONS[0]);
    setPayMode("");
    setReferenceNo("");
    setNotes("");
    setIssued(false);
    setIsIssuing(false);
    setLoadingEditDetails(false);
    setInvoiced(false);
    setConvertModalOpen(false);
    setConversionResult(null);
    setSavedCnRecord(null);
  };

  const handleSaveCN = async (status: "Draft" | "Issued") => {
    if (isSavingRef.current || isIssuing) return;
    if (firstInvalidStep !== -1) {
      toast.error(`Please complete the "${steps[firstInvalidStep]}" step before saving.`);
      setStep(firstInvalidStep);
      return;
    }
    if (status === "Issued" && effectiveAdvance <= 0) {
      toast.error("Credit / Advance amount must be greater than ₹0 when issuing a credit note.");
      return;
    }
    if (adjustedCreditFloor > 0 && effectiveAdvance < adjustedCreditFloor) {
      toast.error(
        `Credit amount cannot be reduced below already adjusted credit (${formatInr(adjustedCreditFloor)}).`
      );
      return;
    }

    isSavingRef.current = true;
    setIsIssuing(true);
    try {
      const trimmedName = customerName.trim();
      const trimmedPhone = customerPhone.trim();
      let targetCustomerId = customerId || null;

      if (!targetCustomerId && status === "Issued" && cleanPhoneDigits.length < 10) {
        toast.error("Enter a valid 10-digit phone number (or pick an existing customer) before issuing.");
        setStep(0);
        return;
      }

      if (!targetCustomerId && cleanPhoneDigits.length >= 10 && trimmedName) {
        try {
          const createdCust = await customerService.createCustomer({
            name: trimmedName,
            phone: trimmedPhone,
            customerSegment: customerGstin.trim() ? "B2B" : "B2C",
            tradeName: customerGstin.trim() ? trimmedName : null,
            contactPerson: trimmedName,
            gstin: customerGstin.trim() || null,
            email: customerEmail.trim() || null,
            city: customerCity.trim() || null,
            address: customerAddress.trim() || undefined,
          });
          if (createdCust?.id) {
            targetCustomerId = createdCust.id;
            setCustomerId(createdCust.id);
            setCustomerOptions((prev) =>
              prev.some((c) => c.id === createdCust.id)
                ? prev
                : [
                    {
                      id: createdCust.id,
                      name: createdCust.name || trimmedName,
                      phone: createdCust.phone || trimmedPhone || undefined,
                      email: createdCust.email || customerEmail.trim() || undefined,
                      city: createdCust.city || customerCity.trim() || undefined,
                      gstin: createdCust.gstin || customerGstin.trim() || undefined,
                      address: createdCust.address || customerAddress.trim() || undefined,
                    },
                    ...prev,
                  ]
            );
            toast.success(`New customer profile "${trimmedName}" created!`);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          toast.error(`Could not create customer profile: ${msg}. The credit note was not saved.`);
          return;
        }
        if (!targetCustomerId) {
          toast.error("Could not create customer profile. The credit note was not saved.");
          return;
        }
      }

      const lineInputs: CreditNoteLineItemInput[] =
        noteType === "direct"
          ? []
          : activeItems.map((it) => {
              const itemType: CreditNoteItemType =
                it.itemType === "spare_part" || it.itemType === "service" ? it.itemType : "product";
              return {
                itemType,
                productId: itemType === "product" ? it.productId || null : null,
                sparePartId: itemType === "spare_part" ? it.sparePartId || null : null,
                serviceTypeId: itemType === "service" ? it.serviceTypeId || null : null,
                itemName: it.name.trim(),
                sku: it.sku || null,
                hsn: it.hsn || null,
                taxId: it.taxId || null,
                quantity: Math.max(1, it.qty || 1),
                unitMrp: it.mrp,
                discountType: it.discountType,
                discountValue: it.discountValue,
                offerPrice: it.offerPrice,
                gstRate: it.tax ?? 0,
              };
            });

      const matchedMode = paymentModes.find((m) => m.name === activePayMode);
      const isUuidMode = matchedMode?.id
        ? /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(matchedMode.id)
        : false;

      const basePayload = {
        noteType,
        customerId: targetCustomerId,
        customerName: trimmedName,
        customerPhone: trimmedPhone || null,
        customerEmail: customerEmail.trim() || null,
        customerCity: customerCity.trim() || null,
        customerGstin: customerGstin.trim() || null,
        customerAddress: customerAddress.trim() || null,
        customerProductId: noteType === "product" ? customerProductId : null,
        sourceSalesOrderId: noteType === "product" ? sourceSalesOrderId : null,
        issueDate: issueDateISO,
        reason,
        description: description.trim() || null,
        status,
        gstOption,
        billDiscountType,
        billDiscountValue,
        creditAmount: effectiveAdvance,
        paymentModeId: isUuidMode && matchedMode ? matchedMode.id : null,
        paymentMode: activePayMode || null,
        referenceNo: referenceNo.trim() || null,
        notes: notes.trim() || null,
        items: lineInputs,
      };

      const existingCnId = creditNoteToEdit?.creditNoteId ?? savedCnRecord?.creditNoteId;
      const savedRecord = existingCnId
        ? await creditNoteService.update(existingCnId, basePayload)
        : await creditNoteService.create(basePayload);

      setSavedCnRecord(savedRecord);
      await onSave(savedRecord);

      if (status === "Draft") {
        toast.success(
          isEditMode
            ? `Credit Note ${savedRecord.code} updated as Draft.`
            : `Credit Note ${savedRecord.code} saved as Draft.`
        );
        onOpenChange(false);
        reset();
      } else {
        setIssued(true);
        toast.success(
          isEditMode
            ? `Credit Note ${savedRecord.code} updated successfully!`
            : `Credit Note ${savedRecord.code} issued successfully!`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save credit note";
      toast.error(msg);
    } finally {
      isSavingRef.current = false;
      setIsIssuing(false);
    }
  };

  const handleConvertedFromModal = async (result: ConvertToInvoiceResponse) => {
    setSavedCnRecord(result.creditNote);
    setConversionResult(result);
    setInvoiced(true);
    await onSave(result.creditNote);
    if (onConverted) {
      await onConverted(result);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <SheetContent
        hideCloseButton
        className="w-full overflow-y-auto p-0 sm:max-w-3xl flex flex-col h-full bg-background border-l shadow-2xl"
      >
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {isEditMode ? "Edit · Credit Note" : "New · Credit Note"}
              </span>
              {isEditMode && creditNoteToEdit && (
                <Badge variant="outline" className="font-mono text-[10px]">
                  {creditNoteToEdit.code}
                </Badge>
              )}
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">
              {isEditMode ? "Edit Credit Note" : "Generate Credit Note"}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                reset();
              }}
              className="cursor-pointer h-8 text-xs font-medium"
            >
              Cancel
            </Button>
          </div>
        </div>

        {/* stepper */}
        <div className="flex shrink-0 items-center gap-2 border-b bg-muted/30 px-6 py-3">
          {steps.map((s, i) => {
            const canJump =
              isEditMode && !issued && !loadingEditDetails && i !== step && canReachStep(i);
            return (
              <div key={s} className="flex flex-1 items-center gap-2">
                <button
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    if (canJump) setStep(i);
                  }}
                  className={cn(
                    "flex items-center gap-2 text-left",
                    canJump ? "cursor-pointer hover:opacity-85" : "cursor-default"
                  )}
                >
                  <div
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold",
                      i < step || issued
                        ? "border-success bg-success/15 text-success"
                        : i === step
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground"
                    )}
                  >
                    {i < step || issued ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                  </div>
                  <span
                    className={cn(
                      "hidden truncate text-xs sm:block",
                      i === step ? "font-semibold" : "text-muted-foreground"
                    )}
                  >
                    {s}
                  </span>
                </button>
                {i < steps.length - 1 && <div className="h-px flex-1 bg-border" />}
              </div>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto space-y-5 px-6 py-5 bg-muted/15">
          {loadingEditDetails && (
            <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Loading full credit note line items for editing...
            </div>
          )}
          {/* STEP 0 — CUSTOMER (Billing-style automatic Existing vs New lookup) */}
          {step === 0 && !issued && (
            <div className="space-y-4">
              <p className="border-b border-border/60 pb-2.5 text-xs text-muted-foreground">
                Enter mobile number or customer name — existing CRM profiles are detected automatically.
              </p>

              <div ref={suggestionsContainerRef} className="grid gap-3.5 sm:grid-cols-2">
                {/* 1. Customer Mobile Number with live search & Existing/New detection badge */}
                <div className="relative space-y-1.5">
                  <div className="flex min-h-[20px] items-center justify-between gap-2">
                    <Label htmlFor="cn-customer-phone">
                      Customer Mobile Number <span className="text-destructive">*</span>
                    </Label>
                    {isExistingCustomer ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-300 bg-emerald-50 px-1.5 py-0 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      >
                        Existing Customer
                      </Badge>
                    ) : isNewCustomerDetected ? (
                      <Badge
                        variant="outline"
                        className="border-blue-300 bg-blue-50 px-1.5 py-0 text-[10px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                      >
                        New Customer
                      </Badge>
                    ) : null}
                  </div>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="cn-customer-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Enter mobile number..."
                      value={customerPhone}
                      onChange={(e) => handlePhoneChange(sanitizePhoneInput(e.target.value))}
                      onFocus={() => {
                        setActiveSearchField("phone");
                        if (customerSuggestions.length > 0) setShowSuggestions(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setShowSuggestions(false);
                        } else if (e.key === "Enter" && customerSuggestions.length > 0) {
                          e.preventDefault();
                          void selectExistingCustomer(customerSuggestions[0]);
                        }
                      }}
                      className="pl-9 pr-8"
                    />
                    {isSearchingCustomer && activeSearchField === "phone" && (
                      <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" />
                    )}
                  </div>
                  {showSuggestions && activeSearchField === "phone" && (
                    <CustomerSuggestionsDropdown
                      suggestions={customerSuggestions}
                      onSelect={(c) => void selectExistingCustomer(c)}
                    />
                  )}
                </div>

                {/* 2. Customer Name */}
                <div className="relative space-y-1.5">
                  <div className="flex min-h-[20px] items-center justify-between">
                    <Label htmlFor="cn-customer-name">
                      Customer Name <span className="text-destructive">*</span>
                    </Label>
                  </div>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="cn-customer-name"
                      placeholder="Enter customer or business name..."
                      value={customerName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      onFocus={() => {
                        if (!customerId) {
                          setActiveSearchField("name");
                          if (customerSuggestions.length > 0) setShowSuggestions(true);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setShowSuggestions(false);
                        } else if (e.key === "Enter" && !customerId && customerSuggestions.length > 0) {
                          e.preventDefault();
                          void selectExistingCustomer(customerSuggestions[0]);
                        }
                      }}
                      className="pl-9 pr-8"
                    />
                    {isSearchingCustomer && activeSearchField === "name" && (
                      <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" />
                    )}
                  </div>
                  {showSuggestions && activeSearchField === "name" && !customerId && (
                    <CustomerSuggestionsDropdown
                      suggestions={customerSuggestions}
                      onSelect={(c) => void selectExistingCustomer(c)}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cn-customer-email">Email</Label>
                  <Input
                    id="cn-customer-email"
                    type="email"
                    placeholder="name@company.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cn-customer-city">City</Label>
                  <Input
                    id="cn-customer-city"
                    placeholder="Bengaluru"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cn-customer-gstin">GSTIN</Label>
                  <Input
                    id="cn-customer-gstin"
                    placeholder="29ABCDE1234F1Z5"
                    className="font-mono uppercase"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cn-customer-address">Billing Address</Label>
                  <Textarea
                    id="cn-customer-address"
                    rows={2}
                    placeholder="Street, area, landmark, PIN"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                  />
                </div>
              </div>

              {isExistingCustomer && (
                <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20">
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
                    <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        ["Customer", customerName],
                        ["Phone", customerPhone || "—"],
                        ["City", customerCity || "—"],
                        ["GSTIN", customerGstin || "—"],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <div className="text-[10px] font-semibold uppercase text-muted-foreground">{k}</div>
                          <div className="truncate font-medium text-foreground">{v}</div>
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearSelectedCustomer}
                      className="h-7 gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" /> Change
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* STEP 1 — OPTION A (PRODUCT-BASED) OR OPTION B (DIRECT AMOUNT) */}
          {step === 1 && !issued && (
            <div className="space-y-4">
              {/* Credit Note Type Selector */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isEditMode && adjustedCreditFloor > 0}
                  onClick={() => setNoteType("product")}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all cursor-pointer",
                    noteType === "product"
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "border-border/70 hover:border-primary/40"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      Option A: Product-Based Credit Note
                    </span>
                    <Badge variant={noteType === "product" ? "default" : "outline"} className="text-[10px]">
                      Product-Linked
                    </Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Select a customer or catalog product, link order value, and record advance received.
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isEditMode && adjustedCreditFloor > 0}
                  onClick={() => setNoteType("direct")}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all cursor-pointer",
                    noteType === "direct"
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "border-border/70 hover:border-primary/40"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      Option B: Direct Amount Credit Note
                    </span>
                    <Badge variant={noteType === "direct" ? "default" : "outline"} className="text-[10px]">
                      No Product
                    </Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Record a general customer advance without selecting any product.
                  </span>
                </button>
              </div>

              {noteType === "direct" ? (
                <Card className="border-primary/30 bg-card">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Direct Amount Credit Note Details</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Amount Received (₹) *</Label>
                      <div className="relative">
                        <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="pl-8"
                          type="number"
                          min={0}
                          step="0.01"
                          value={advance || ""}
                          placeholder="0.00"
                          onChange={(e) => setAdvance(Math.max(0, Number(e.target.value) || 0))}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Reason *</Label>
                      <Select value={reason} onValueChange={setReason}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {CREDIT_NOTE_REASONS.map((r) => (
                            <SelectItem key={r} value={r}>{r}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Payment Mode</Label>
                      <Select
                        value={activePayMode}
                        onValueChange={setPayMode}
                        disabled={loadingMasters && paymentModes.length === 0}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={loadingMasters ? "Loading..." : "Select payment mode..."} />
                        </SelectTrigger>
                        <SelectContent>
                          {paymentModes.map((m) => (
                            <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>
                          ))}
                          {activePayMode && !paymentModes.some((m) => m.name === activePayMode) && (
                            <SelectItem value={activePayMode}>{activePayMode}</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Reference Number</Label>
                      <Input
                        placeholder="UTR / UPI / Cheque no. (optional)"
                        value={referenceNo}
                        onChange={(e) => setReferenceNo(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Description / Purpose</Label>
                      <Textarea
                        rows={2}
                        placeholder="e.g., General advance for future purchases..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Internal Notes</Label>
                      <Textarea
                        rows={2}
                        placeholder="Any remarks for accounts team…"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Existing Customer Registered Products Linker */}
                  {customerId && (
                    <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-foreground">
                            Link to Customer&apos;s Existing Product (Optional)
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Pick from products already owned by {customerName || "this customer"}, or add catalog items below.
                          </div>
                        </div>
                        {loadingCustomerProducts ? (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Loading customer products...
                          </span>
                        ) : (
                          <Select
                            value={customerProductId || "__none__"}
                            onValueChange={(val) => {
                              if (val === "__none__") {
                                setCustomerProductId(null);
                                setSourceSalesOrderId(null);
                                return;
                              }
                              const cp = customerProducts.find((p) => p.id === val);
                              if (!cp) return;
                              setCustomerProductId(cp.id);
                              setSourceSalesOrderId(cp.salesOrderId || null);
                              setItems((prev) => {
                                const firstEmpty = prev.length === 1 && !prev[0].name.trim();
                                const newRow = calculateLineItem(
                                  {
                                    ...createEmptyLineItem(),
                                    itemType: "product",
                                    productId: cp.productId || undefined,
                                    name: [cp.productName, cp.modelName].filter(Boolean).join(" — "),
                                    sku: cp.sku || "",
                                    qty: Math.max(1, Number(cp.quantity || 1)),
                                    mrp: Math.max(0, Number(cp.price || 0)),
                                    offerPrice: Math.max(0, Number(cp.price || 0)),
                                    cost: Math.max(0, Number(cp.price || 0)),
                                  },
                                  {},
                                  gstOption
                                );
                                return firstEmpty ? [newRow] : [...prev, newRow];
                              });
                            }}
                          >
                            <SelectTrigger className="h-8 w-full sm:w-[300px] bg-background text-xs">
                              <SelectValue
                                placeholder={
                                  customerProducts.length > 0
                                    ? "Select customer product..."
                                    : "No existing customer products found"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">No linked customer asset</SelectItem>
                              {customerProducts.map((cp) => (
                                <SelectItem key={cp.id} value={cp.id}>
                                  {cp.productName}
                                  {cp.modelName ? ` (${cp.modelName})` : ""}
                                  {cp.serialNumber ? ` · SN: ${cp.serialNumber}` : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Top Header: Title + Tax Included/Excluded Toggle + Count */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Product / Service Line Items
                  </span>
                  <span className="rounded border border-border/70 bg-muted px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
                    {activeItems.length} {activeItems.length === 1 ? "Line Item" : "Line Items"}
                  </span>
                </div>

                {/* Tax Included / Excluded Segmented Tabs */}
                <div className="inline-flex rounded-lg border border-input bg-muted/50 p-0.5 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => handleToggleGstOption("Included")}
                    className={cn(
                      "rounded px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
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
                      "rounded px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                      gstOption === "Excluded"
                        ? "bg-[#1a2744] text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title="GST is added on top of item price"
                  >
                    GST Excluded (+Tax)
                  </button>
                </div>
              </div>

              {/* Quick Search Bar powered by /api/masters/item-search?context=sales */}
              <div ref={quickSearchContainerRef} className="relative">
                <div className="relative">
                  <Barcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                  <Input
                    ref={quickSearchInputRef}
                    type="text"
                    placeholder="Quick search product, spare part or SKU & press Enter to add..."
                    value={quickQuery}
                    onChange={(e) => {
                      setQuickQuery(e.target.value);
                      setIsQuickSearchOpen(true);
                    }}
                    onFocus={() => setIsQuickSearchOpen(true)}
                    onKeyDown={handleQuickSearchKeyDown}
                    className="h-9 border-emerald-500/40 bg-background pl-9 pr-20 text-xs font-medium focus-visible:ring-emerald-500"
                  />
                  {quickQuery && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1.5 top-1/2 h-6 w-6 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      onClick={() => {
                        setQuickQuery("");
                        setIsQuickSearchOpen(false);
                        quickSearchInputRef.current?.focus();
                      }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>

                {isQuickSearchOpen && quickQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-border bg-popover text-popover-foreground shadow-xl">
                    {filteredQuickProducts.length === 0 ? (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        No product or spare part matching "{quickQuery}". Pick directly from the row dropdown below.
                      </div>
                    ) : (
                      <div className="divide-y divide-border/60">
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border/50 bg-muted/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <span>Matching Products & Spares ({filteredQuickProducts.length})</span>
                          <span>Click or Enter to Add</span>
                        </div>
                        {filteredQuickProducts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleQuickAddProduct(p)}
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-muted/70 cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold text-foreground">{p.name}</div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted-foreground">
                                {p.code && <span className="rounded bg-muted px-1">SKU: {p.code}</span>}
                                {p.hsn && <span>HSN: {p.hsn}</span>}
                                {p.category && <span>• {p.category}</span>}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="text-sm font-black text-primary">
                                {formatInr(p.mrp || p.price || 0)}
                              </div>
                              {p.gstRate !== undefined && (
                                <div className="text-[10px] font-bold text-muted-foreground">
                                  {p.gstRate}% GST
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Line Item Cards (Product / Spare Part / Service Picker + Pricing + Discount + GST Slab) */}
              <div className="space-y-3">
                {items.map((row, idx) => {
                  const hasProduct = Boolean(
                    row.productId || row.sparePartId || row.serviceTypeId || row.name.trim()
                  );
                  const discountSaved = Math.max(
                    0,
                    (row.mrp - (row.offerPrice || row.cost || 0)) * (row.qty || 1)
                  );

                  return (
                    <div
                      key={row.id || idx}
                      className="space-y-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-xs transition-colors hover:border-primary/30"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 shrink-0 text-center font-mono text-[11px] font-black text-muted-foreground/80">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <ProductSelectCombobox
                            value={row.sparePartId || row.serviceTypeId || row.productId}
                            valueName={row.name}
                            products={catalogProducts}
                            loading={loadingMasters}
                            context="sales"
                            taxRateMap={taxRateMapRef.current}
                            placeholder="Search or pick product / spare part from master catalog..."
                            allowClear={true}
                            showPrice={true}
                            showCode={true}
                            showCategory={true}
                            className="w-full bg-background text-xs font-semibold shadow-2xs"
                            onClear={() => handleClearItemProduct(idx)}
                            onSelect={(selectedProd) => handleSelectProduct(idx, selectedProd)}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItemRow(idx)}
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                          title="Remove line item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 items-start gap-2.5 border-t border-border/60 pt-2.5 sm:grid-cols-6 md:grid-cols-[68px_minmax(92px,1fr)_94px_minmax(160px,1.65fr)_minmax(114px,1.1fr)_88px]">
                        {/* HSN */}
                        <div className="space-y-1">
                          <label className="flex min-h-[20px] items-center text-[11px] font-bold text-muted-foreground">
                            HSN/SAC
                          </label>
                          <Input
                            type="text"
                            placeholder="8421"
                            disabled={!hasProduct}
                            value={row.hsn}
                            onChange={(e) => handleUpdateItem(idx, { hsn: e.target.value })}
                            className="h-9 bg-background text-center font-mono text-xs uppercase shadow-2xs"
                          />
                        </div>

                        {/* Unit MRP / Rate */}
                        <div className="space-y-1">
                          <label className="flex min-h-[20px] items-center justify-end text-[11px] font-bold text-muted-foreground">
                            Rate / MRP (₹)
                          </label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                              ₹
                            </span>
                            <Input
                              type="number"
                              min="0"
                              step="any"
                              disabled={!hasProduct}
                              placeholder="0"
                              value={hasProduct ? row.mrp || 0 : ""}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  mrp: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="h-9 bg-background pl-6 text-right text-xs font-semibold shadow-2xs"
                            />
                          </div>
                        </div>

                        {/* Quantity Stepper */}
                        <div className="space-y-1">
                          <label className="flex min-h-[20px] items-center justify-center text-[11px] font-bold text-muted-foreground">
                            Qty
                          </label>
                          <div
                            className={cn(
                              "flex h-9 w-full items-center overflow-hidden rounded-md border border-input bg-background shadow-2xs focus-within:ring-1 focus-within:ring-ring",
                              !hasProduct && "pointer-events-none bg-muted/40 opacity-50"
                            )}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateItem(idx, { qty: Math.max(1, (row.qty || 1) - 1) })
                              }
                              disabled={!hasProduct || row.qty <= 1}
                              className="flex h-full w-7 shrink-0 items-center justify-center border-r text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 cursor-pointer"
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
                              className="h-full w-full min-w-0 bg-transparent px-1 text-center text-xs font-black focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateItem(idx, { qty: (row.qty || 1) + 1 })}
                              disabled={!hasProduct}
                              className="flex h-full w-7 shrink-0 items-center justify-center border-l text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {/* Item Discount */}
                        <div className="col-span-2 sm:col-span-3 md:col-span-1">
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

                        {/* GST Slab */}
                        <div className="col-span-1 sm:col-span-2 md:col-span-1 space-y-1">
                          <div className="flex min-h-[20px] items-center justify-between gap-1 text-[11px]">
                            <span className="font-bold text-muted-foreground">GST %</span>
                            {hasProduct && row.taxAmount > 0 && (
                              <span
                                className={cn(
                                  "rounded px-1 text-[9px] font-bold leading-4",
                                  gstOption === "Included"
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                                    : "text-primary"
                                )}
                              >
                                {gstOption === "Included" ? "Incl." : `+₹${row.taxAmount}`}
                              </span>
                            )}
                          </div>
                          <Select
                            disabled={!hasProduct}
                            value={hasProduct && row.tax !== undefined ? String(row.tax) : ""}
                            onValueChange={(val) =>
                              handleUpdateItem(idx, {
                                tax: val === "__none__" ? undefined : parseFloat(val) || 0,
                              })
                            }
                          >
                            <SelectTrigger className="h-9 w-full bg-background text-xs font-bold shadow-2xs">
                              <SelectValue placeholder={loadingMasters ? "Loading..." : "GST %"} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">
                                <span className="text-muted-foreground">0% / Exempt</span>
                              </SelectItem>
                              {taxOptions.map((opt) => (
                                <SelectItem key={opt.id || opt.rate} value={String(opt.rate)}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                              {row.tax !== undefined &&
                                !taxOptions.some((o) => o.rate === row.tax) && (
                                  <SelectItem value={String(row.tax)}>{row.tax}% GST</SelectItem>
                                )}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Line Total */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 space-y-1 text-right">
                          <span className="flex min-h-[20px] items-center justify-end text-[10px] font-bold uppercase text-muted-foreground">
                            Line Total
                          </span>
                          <div className="flex min-h-[36px] flex-col justify-center">
                            <span className="text-sm font-black leading-tight tracking-tight text-primary tabular-nums">
                              {formatInr(row.total)}
                            </span>
                            <span className="font-mono text-[10px] leading-tight text-muted-foreground">
                              Base: {formatInr(Math.round(row.subtotal))}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddItemRow}
                className="h-9 w-full gap-2 border-2 border-dashed text-xs font-bold hover:bg-muted/60 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Another Product / Spare Item
              </Button>

              {/* Sub Total, Overall Discount & Tax Breakdown Section */}
              <Card className="overflow-hidden border-border/70 bg-muted/20">
                <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-4 py-2.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                    Sub Total & Discount Summary
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-bold",
                      gstOption === "Included"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                    )}
                  >
                    {gstOption === "Included" ? "GST Included (MRP)" : "GST Excluded (+Tax)"}
                  </Badge>
                </div>
                <CardContent className="space-y-3 p-4 text-sm">
                  <div className="flex items-center justify-between font-medium">
                    <span className="text-muted-foreground">
                      {gstOption === "Included" ? "Sub Total (MRP Incl.)" : "Sub Total"}
                    </span>
                    <span className="font-semibold tabular-nums">{formatInr(discountBase)}</span>
                  </div>

                  {/* Overall Discount Input */}
                  <DiscountInput
                    label="Discount"
                    type={billDiscountType}
                    value={billDiscountValue}
                    onTypeChange={setBillDiscountType}
                    onValueChange={setBillDiscountValue}
                    savedAmount={discountAmt}
                    maxAmount={discountBase}
                  />

                  {discountAmt > 0 && (
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-muted-foreground">Net Value After Discount</span>
                      <span className="font-semibold tabular-nums">
                        {formatInr(netProductValue)}
                      </span>
                    </div>
                  )}

                  <Separator />

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {gstOption === "Included" ? "Taxable Base (Excl. GST)" : "Taxable Value"}
                    </span>
                    <span className="font-semibold tabular-nums">{formatInr(taxableAmt)}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-muted-foreground">
                        {gstOption === "Included" ? "GST (Included)" : "GST Added"}
                      </span>
                      {gstOption === "Included" && (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-[9px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                        >
                          Included in Price
                        </Badge>
                      )}
                    </div>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        gstOption === "Excluded" && "text-primary"
                      )}
                    >
                      {gstOption === "Excluded" ? "+" : ""}
                      {formatInr(gstAmt)}
                    </span>
                  </div>

                  <Separator />

                  <SummaryRow k="Grand Total" v={formatInr(grandTotal)} bold />
                </CardContent>
              </Card>
                </>
              )}
            </div>
          )}

          {/* STEP 2 — CREDIT AMOUNT (Product-Based only; Option B collects amount & payment in Step 1) */}
          {step === 2 && noteType === "product" && !issued && (
            <>
              {adjustedCreditFloor > 0 && (
                <div className="flex items-center justify-between rounded-lg border border-amber-300/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <span>
                    Part of this credit note has already been adjusted ({formatInr(adjustedCreditFloor)}).
                    Minimum allowed credit amount is <strong>{formatInr(adjustedCreditFloor)}</strong>.
                  </span>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Credit / Advance Amount *</Label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-8"
                      type="number"
                      min={adjustedCreditFloor}
                      max={grandTotal}
                      value={advance || ""}
                      placeholder="0"
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setAdvance(Math.min(val, grandTotal));
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[10, 25, 50, 100].map((p) => {
                      const pctAmt = Math.round((grandTotal * p) / 100);
                      return (
                        <Button
                          key={p}
                          size="sm"
                          type="button"
                          variant="outline"
                          disabled={pctAmt < adjustedCreditFloor}
                          className="h-7 cursor-pointer"
                          onClick={() => setAdvance(pctAmt)}
                        >
                          {p}%
                        </Button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Reason</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CREDIT_NOTE_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Payment Mode</Label>
                  <Select
                    value={activePayMode}
                    onValueChange={setPayMode}
                    disabled={loadingMasters && paymentModes.length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={loadingMasters ? "Loading payment modes..." : "Select payment mode..."}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentModes.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-muted-foreground">
                          No payment modes available
                        </div>
                      ) : (
                        paymentModes.map((m) => (
                          <SelectItem key={m.id} value={m.name}>
                            {m.name}
                          </SelectItem>
                        ))
                      )}
                      {activePayMode && !paymentModes.some((m) => m.name === activePayMode) && (
                        <SelectItem value={activePayMode}>{activePayMode}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Reference No.</Label>
                  <Input
                    placeholder="UTR / Txn / Cheque no."
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Internal Notes</Label>
                  <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any remarks for accounts team…" />
                </div>
              </div>

              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="grid grid-cols-3 gap-3 p-4 text-center">
                  <MiniMetric k="Order Value" v={formatInr(effectiveGrandTotal)} />
                  <MiniMetric k="Amount Received" v={formatInr(effectiveAdvance)} tone="text-success" />
                  <MiniMetric k="Unsettled Balance" v={formatInr(balance)} tone="text-destructive" />
                </CardContent>
              </Card>
            </>
          )}

          {/* FINAL STEP — REVIEW / ISSUED */}
          {step === reviewStepIndex && (
            <div className="space-y-4">
              {issued && (
                <div className="flex items-center gap-3 rounded-lg border border-success/30 bg-success/10 p-4">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  <div className="text-sm">
                    <div className="font-semibold">
                      {invoiced
                        ? `Invoice ${displayInvNumber} generated`
                        : isEditMode
                          ? `Credit note ${displayCnCode} updated`
                          : `Credit note ${displayCnCode} issued`}
                    </div>
                    <div className="text-muted-foreground">
                      {invoiced
                        ? conversionResult
                          ? `Paid ${formatInr(conversionResult.amountPaid)} · balance ${formatInr(conversionResult.balanceDue)} (${conversionResult.status}).`
                          : `Advance ${formatInr(effectiveAdvance)} adjusted into Tax Invoice ${displayInvNumber}.`
                        : "You can now generate the invoice against this credit note."}
                    </div>
                  </div>
                </div>
              )}

              <Card className="bg-card">
                <CardHeader className="flex-row items-center justify-between border-b pb-3">
                  <CardTitle className="text-base">{invoiced ? `Tax Invoice ${displayInvNumber}` : `Credit Note ${displayCnCode}`}</CardTitle>
                  <StatusBadge
                    tone={
                      invoiced
                        ? "success"
                        : issued || (isEditMode && creditNoteToEdit?.status === "Issued")
                          ? "info"
                          : "muted"
                    }
                  >
                    {invoiced
                      ? "Invoiced"
                      : issued || (isEditMode && creditNoteToEdit?.status === "Issued")
                        ? "Issued"
                        : "Draft"}
                  </StatusBadge>
                </CardHeader>
                <CardContent className="space-y-4 p-4 text-sm">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <DetailField k="Customer" v={customerName || "—"} />
                    <DetailField k="Phone" v={customerPhone || "—"} />
                    <DetailField k="Date" v={formatDisplayDate(issueDateISO)} />
                    <DetailField k="Reason" v={reason} />
                  </div>
                  <Separator />
                  {noteType === "direct" ? (
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">Credit Type</span>
                        <Badge variant="outline">Direct Amount Credit Note (No Product)</Badge>
                      </div>
                      {description && (
                        <p className="rounded bg-muted/40 p-2 text-muted-foreground">{description}</p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        {activeItems.map((l) => (
                          <div key={l.id} className="flex items-center justify-between gap-3">
                            <span className="truncate">{l.name} <span className="text-muted-foreground">× {l.qty}</span></span>
                            <span className="tabular-nums">{formatInr(l.total)}</span>
                          </div>
                        ))}
                      </div>
                      <Separator />
                      <SummaryRow k={gstOption === "Included" ? "Sub Total (MRP Incl.)" : "Sub Total"} v={formatInr(discountBase)} />
                      {discountAmt > 0 && (
                        <SummaryRow k="Discount" v={`− ${formatInr(discountAmt)}`} tone="text-emerald-600" />
                      )}
                      <SummaryRow k="Taxable Base" v={formatInr(taxableAmt)} />
                      <SummaryRow
                        k={`GST (${gstOption})`}
                        v={`${gstOption === "Excluded" ? "+" : ""}${formatInr(gstAmt)}`}
                      />
                    </>
                  )}
                  <SummaryRow k={noteType === "direct" ? "Direct Credit Amount" : "Grand Total"} v={formatInr(effectiveGrandTotal)} bold />
                  <SummaryRow k={`Amount Received (${activePayMode || "—"})`} v={`− ${formatInr(effectiveAdvance)}`} />
                  <Separator />
                  <SummaryRow k="Unsettled Balance" v={formatInr(balance)} bold />
                  {referenceNo && <p className="text-xs text-muted-foreground">Ref: {referenceNo}</p>}
                  {notes && <p className="rounded-md bg-muted/40 p-2 text-xs text-muted-foreground">{notes}</p>}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t bg-background/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" disabled={step === 0 || issued} onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="h-4 w-4" />Back
          </Button>
          <div className="flex items-center gap-2">
            {step < reviewStepIndex && (
              <Button disabled={!stepOk} onClick={() => setStep((s) => Math.min(reviewStepIndex, s + 1))}>
                Continue<ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {step === reviewStepIndex && !issued && (
              <>
                {(!isEditMode || (creditNoteToEdit?.status === "Draft" && adjustedCreditFloor === 0)) && (
                  <Button
                    variant="outline"
                    disabled={isIssuing || loadingEditDetails}
                    onClick={() => void handleSaveCN("Draft")}
                    className="cursor-pointer"
                  >
                    <FileText className="h-4 w-4" />Save Draft
                  </Button>
                )}
                <Button
                  onClick={() => void handleSaveCN("Issued")}
                  disabled={isIssuing || loadingEditDetails || !stepOk}
                  className="bg-primary text-white cursor-pointer"
                >
                  {isIssuing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ReceiptText className="h-4 w-4" />}
                  {isIssuing
                    ? isEditMode
                      ? "Saving..."
                      : "Issuing..."
                    : isEditMode
                      ? creditNoteToEdit?.status === "Draft"
                        ? "Update & Issue Note"
                        : "Save Changes"
                      : "Issue Credit Note"}
                </Button>
              </>
            )}
            {issued && !invoiced && (
              <>
                <Button variant="outline" onClick={() => { onOpenChange(false); reset(); }}>
                  Close
                </Button>
                <Button variant="outline" onClick={() => toast.info(`Printing credit note ${displayCnCode}...`)}><Printer className="h-4 w-4" />Print</Button>
                {noteType === "product" && (
                  <Button
                    onClick={() => setConvertModalOpen(true)}
                    className="bg-primary text-white cursor-pointer"
                  >
                    <BadgeIndianRupee className="h-4 w-4" />
                    Generate Invoice
                  </Button>
                )}
              </>
            )}
            {invoiced && (
              <>
                <Button variant="outline" onClick={() => toast.info(`Printing invoice ${displayInvNumber}...`)}><Printer className="h-4 w-4" />Print Invoice</Button>
                <Button onClick={() => { onOpenChange(false); reset(); }} className="bg-primary text-white cursor-pointer"><Send className="h-4 w-4" />Send & Close</Button>
              </>
            )}
          </div>
        </div>
      </SheetContent>

      <ConvertCreditNoteToInvoiceModal
        open={convertModalOpen}
        onOpenChange={setConvertModalOpen}
        creditNote={savedCnRecord}
        onSuccess={handleConvertedFromModal}
      />
    </Sheet>
  );
}
