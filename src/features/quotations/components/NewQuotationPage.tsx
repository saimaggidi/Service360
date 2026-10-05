import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus,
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
  Loader2,
  Search,
  ChevronDown,
} from "lucide-react";
import { useCustomers } from "@/features/customers/hooks/useCustomers";
import type { Customer } from "@/types/customer.types";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult } from "@/types/masters.types";
import { formatDateISO } from "@/lib/date-utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import {
  ProductSelectCombobox,
  type CatalogProductItem,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";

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
  total: number;
}

export interface QuotationSearchParams {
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

/** Pure helper to extract MasterRecord array from API responses safely without any or unknown */
function extractMasterRecords(res: MasterListResult | MasterRecord[] | null | undefined): MasterRecord[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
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

/** Populates and calculates a quotation item row directly from a catalog product */
export function calculateRowFromProduct(
  prod: {
    id: string;
    name: string;
    mrp?: number;
    price?: number;
    hsn?: string;
    category?: string;
  },
  quantity = 1,
  currentHsn?: string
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

  let discountType: "percent" | "amount" = "percent";
  let discountValue = 0;
  let offerPrice = salePrice > 0 ? salePrice : mrp;

  if (mrp > 0 && offerPrice < mrp) {
    discountType = "percent";
    discountValue = Number((((mrp - offerPrice) / mrp) * 100).toFixed(2));
  } else {
    discountValue = 0;
    offerPrice = mrp;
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
    total: qty * offerPrice,
  };
}

/** Recalculates single line item row pricing with precise bidirectional updates */
export function calculateRowWithUpdates(
  target: ItemRow,
  updates: Partial<ItemRow>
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
  let discountType = updates.discountType ?? target.discountType ?? "percent";
  let discountValue = target.discountValue ?? 0;
  let offerPrice = target.offerPrice ?? mrp;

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

  return {
    productId,
    product,
    hsn,
    quantity,
    mrp,
    discountType,
    discountValue,
    offerPrice,
    total: quantity * offerPrice,
  };
}

/** Recalculates single line item row pricing (backward-compatible) */
export function calculateRow(row: Partial<ItemRow>): ItemRow {
  const dummyTarget: ItemRow = {
    productId: row.productId,
    product: extractSafeString(row.product as StringOrRecord, ""),
    hsn: extractSafeString(row.hsn as StringOrRecord, "8421"),
    quantity: Math.max(1, row.quantity ?? 1),
    mrp: Math.max(0, row.mrp ?? 0),
    discountType: row.discountType ?? "percent",
    discountValue: 0,
    offerPrice: Math.max(0, row.mrp ?? 0),
    total: 0,
  };
  return calculateRowWithUpdates(dummyTarget, row);
}

export function NewQuotationPage() {
  const router = useRouter();
  const search = (useSearch({ strict: false }) || {}) as QuotationSearchParams;
  const { allCustomers } = useCustomers();

  // Live Master Data from Backend APIs
  const [leadSources, setLeadSources] = useState<QuotationLeadSource[]>([]);
  const [products, setProducts] = useState<QuotationProduct[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);

  // Customer State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const customerDropdownRef = useRef<HTMLDivElement>(null);

  const [customerName, setCustomerName] = useState(search.name || search.customer || "");
  const [customerPhone, setCustomerPhone] = useState(search.phone || "");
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

  // GST & Discounts
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Excluded");
  const [gstPercent, setGstPercent] = useState("18");
  const [extraDiscountType, setExtraDiscountType] = useState<"amount" | "percent">("amount");
  const [extraDiscountValue, setExtraDiscountValue] = useState<number>(0);

  const [terms, setTerms] = useState(
    "1. Tax Invoice will be generated upon completion of services.\n2. Interest at 18% per annum will be charged on all delayed payments.\n3. Manufacturer warranties apply directly as per standard terms."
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
          return calculateRow({
            product: name,
            hsn: "8421",
            quantity: qty,
            mrp: 0,
            discountType: "percent",
            discountValue: 0,
          });
        });
      }
    }
    return [calculateRow({ product: "", discountType: "percent", discountValue: 0 })];
  });

  const searchProductParam = search.product;
  const searchSourceParam = search.source;

  // Load Lead Sources and Products from Live Backend APIs
  useEffect(() => {
    let isMounted = true;
    async function loadMastersData() {
      try {
        setLoadingMasters(true);
        const [sourcesRes, productsRes] = await Promise.allSettled([
          mastersService.list("lead-sources", { limit: 100, isActive: true }),
          mastersService.list("products", { limit: 100, isActive: true }),
        ]);

        if (!isMounted) return;

        let mappedSources: QuotationLeadSource[] = [];
        if (sourcesRes.status === "fulfilled") {
          const rawRecords = extractMasterRecords(sourcesRes.value);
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
                return ref ? ref.name : "Reference Person";
              }
              return searchSourceParam;
            }
            const defaultSrc =
              mappedSources.find((s) => s.isDefault) ||
              mappedSources.find((s) => s.name.toLowerCase().includes("whatsapp")) ||
              mappedSources[0];
            return defaultSrc ? defaultSrc.name : "";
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
              const categoryVal = extractSafeString((r.category || r.categoryId) as StringOrRecord, "") || undefined;

              return {
                id: String(r.productId || r.id || r._id || r.code || r.name),
                name: nameVal,
                code: codeVal,
                mrp: mrpVal,
                price: priceVal,
                hsn: hsnVal,
                category: categoryVal,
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
                      return calculateRowFromProduct(found, qty, found.hsn);
                    }
                    return calculateRow({
                      product: name,
                      hsn: "8421",
                      quantity: qty,
                      mrp: 0,
                      discountType: "percent",
                      discountValue: 0,
                    });
                  });
                }
              }

              // If items has only 1 initial empty item, populate with first product
              if (
                currentItems.length === 1 &&
                (!currentItems[0].product || !currentItems[0].productId)
              ) {
                const first = mappedProducts[0];
                return [calculateRowFromProduct(first, 1, first.hsn)];
              }

              // Otherwise resolve product details for rows missing productId
              return currentItems.map((row) => {
                if (!row.productId && row.product) {
                  const found = mappedProducts.find(
                    (p) => p.name.toLowerCase() === row.product.toLowerCase()
                  );
                  if (found) {
                    return calculateRowFromProduct(found, row.quantity, row.hsn || found.hsn);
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

  // Check if current lead source indicates reference / referral
  const isReferenceLeadSource = useMemo(() => {
    const lower = leadSource.toLowerCase();
    return lower.includes("reference") || lower.includes("referral");
  }, [leadSource]);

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
        setLeadSource(existingSource.name);
      } else if (leadSources.length > 0) {
        setLeadSource(leadSources[0].name);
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
    setCustomerName("");
    setCustomerPhone("");
    setAddress("");
    const defaultSource =
      leadSources.find((s) => s.isDefault) ||
      leadSources.find((s) => s.name.toLowerCase().includes("whatsapp")) ||
      leadSources[0];
    if (defaultSource) {
      setLeadSource(defaultSource.name);
    } else {
      setLeadSource("");
    }
  }, [leadSources]);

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

  const handleAddItemRow = useCallback(() => {
    if (products.length === 0) {
      setItems((prev) => [...prev, calculateRow({ product: "", discountValue: 0 })]);
      return;
    }
    const next = products[items.length % products.length];
    setItems((prev) => [
      ...prev,
      calculateRowFromProduct(next, 1, next.hsn),
    ]);
  }, [items.length, products]);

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
              updates.hsn ?? found.hsn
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
              updates.hsn ?? found.hsn
            );
            copy[index] = { ...calculated, ...updates };
            return copy;
          }
        }

        copy[index] = calculateRowWithUpdates(target, updates);
        return copy;
      });
    },
    [products]
  );

  // Summary Calculations
  const calculations = useMemo(() => {
    const totalGrossMrp = items.reduce((sum, item) => sum + item.quantity * item.mrp, 0);
    const totalItemsOfferSubtotal = items.reduce((sum, item) => sum + item.total, 0);
    const totalItemDiscounts = items.reduce((sum, item) => sum + item.quantity * Math.max(0, item.mrp - item.offerPrice), 0);

    let extraDiscountAmount = 0;
    if (extraDiscountValue > 0) {
      extraDiscountAmount =
        extraDiscountType === "percent"
          ? Math.round((totalItemsOfferSubtotal * Math.min(100, extraDiscountValue)) / 100)
          : Math.min(totalItemsOfferSubtotal, extraDiscountValue);
    }

    const netTaxableSubtotal = Math.max(0, totalItemsOfferSubtotal - extraDiscountAmount);
    const gstRateNum = gstOption === "Excluded" ? Number(gstPercent) || 18 : 0;
    const totalTax = Math.floor((netTaxableSubtotal * gstRateNum) / 100);
    const grandTotal = netTaxableSubtotal + totalTax;
    const totalOverallSavings = totalGrossMrp > grandTotal ? totalGrossMrp - grandTotal : totalItemDiscounts + extraDiscountAmount;
    const savingsPercent = totalGrossMrp > 0 ? Math.round((totalOverallSavings / totalGrossMrp) * 100) : 0;

    return {
      totalGrossMrp,
      totalItemsOfferSubtotal,
      totalItemDiscounts,
      extraDiscountAmount,
      netTaxableSubtotal,
      gstRateNum,
      totalTax,
      grandTotal,
      totalOverallSavings,
      savingsPercent,
    };
  }, [items, extraDiscountType, extraDiscountValue, gstOption, gstPercent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return toast.error("Customer Name is required");
    if (!customerPhone.trim()) return toast.error("Customer Phone is required");

    const newQuoteId = `QT-${Math.floor(8000 + Math.random() * 1999)}`;
    const newQuotation = {
      id: newQuoteId,
      customer: customerName.trim(),
      customerId: selectedCustomer?.id || undefined,
      phone: customerPhone.trim(),
      source: leadSource,
      leadId: search.leadId || undefined,
      referrerName: isReferenceLeadSource ? referrerName.trim() : undefined,
      referrerPhone: isReferenceLeadSource ? referrerPhone.trim() : undefined,
      address: address.trim(),
      date: quoteDate,
      validUntil,
      amount: calculations.grandTotal,
      grossAmount: calculations.totalGrossMrp,
      discountAmount: calculations.totalItemDiscounts + calculations.extraDiscountAmount,
      status: "Sent",
      gstOption,
      gstPercent,
      taxAmount: calculations.totalTax,
      terms,
      itemsList: items.map((item) => ({
        productId: item.productId,
        name: item.product,
        hsn: item.hsn,
        qty: item.quantity,
        mrp: item.mrp,
        discountType: item.discountType,
        discountValue: item.discountValue,
        discountAmount: Math.max(0, item.mrp - item.offerPrice),
        discountPercent: item.mrp > 0 ? Number((((item.mrp - item.offerPrice) / item.mrp) * 100).toFixed(2)) : 0,
        rate: item.offerPrice,
        total: item.total,
      })),
    };

    try {
      localStorage.setItem(`quotation_${newQuoteId}`, JSON.stringify(newQuotation));
      const list = JSON.parse(localStorage.getItem("quotations_list") || "[]");
      list.unshift(newQuotation);
      localStorage.setItem("quotations_list", JSON.stringify(list));
    } catch {
      // Storage write safeguard
    }

    toast.success(`Quotation ${newQuoteId} created successfully!`);
    router.navigate({ to: "/quotations/$id", params: { id: newQuoteId } });
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 w-full max-w-[1550px] mx-auto px-4 sm:px-6 py-4">
        {/* Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div className="flex items-center gap-3">
            <Link
              to="/quotations"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
              aria-label="Back to quotations"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-foreground">
                  Create Quotation / Estimate
                </h1>
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[11px] font-bold">
                  GST & Discount Enabled
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Generate formal sales estimates with itemized HSN codes, discounts, and tax computation.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Customer Profile Details */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span>Customer Contact Details</span>
              </CardTitle>
              <div>
                {selectedCustomer ? (
                  <Badge
                    variant="outline"
                    className="bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-400 gap-1.5 text-xs font-semibold py-1 px-2.5 shadow-sm"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Existing Customer Linked</span>
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 gap-1.5 text-xs font-semibold py-1 px-2.5 shadow-sm"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>New / Prospect Customer</span>
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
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
                    placeholder="Enter 10-digit Phone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Lead Source" required>
                  <select
                    value={leadSource}
                    onChange={(e) => setLeadSource(e.target.value)}
                    disabled={loadingMasters && leadSources.length === 0}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer disabled:opacity-60"
                  >
                    {loadingMasters && leadSources.length === 0 ? (
                      <option value="">Loading lead sources...</option>
                    ) : leadSources.length === 0 ? (
                      <option value="">No lead sources available</option>
                    ) : (
                      <>
                        {leadSource && !leadSources.some((s) => s.name === leadSource) && (
                          <option value={leadSource}>{leadSource}</option>
                        )}
                        {leadSources.map((source) => (
                          <option key={source.id} value={source.name}>
                            {source.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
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
            </CardContent>
          </Card>

          {/* Section 2: Items Table with HSN & Discount Support */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <span>Line Items & Pricing</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="overflow-x-auto border rounded-lg shadow-sm">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-muted/60 border-b text-left font-bold text-muted-foreground">
                      <th className="p-3 w-12 text-center">#</th>
                      <th className="p-3 min-w-[240px]">Product / Service Name</th>
                      <th className="p-3 w-28 text-center">HSN / SAC</th>
                      <th className="p-3 w-24 text-center">Qty</th>
                      <th className="p-3 w-32 text-right">Unit MRP (₹)</th>
                      <th className="p-3 w-44 text-center">Discount</th>
                      <th className="p-3 w-32 text-right">Offer Price (₹)</th>
                      <th className="p-3 w-36 text-right">Total (₹)</th>
                      <th className="p-3 w-12 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {items.map((row, idx) => {
                      const discountSaved = Math.max(0, row.mrp - row.offerPrice);
                      const discountPct =
                        row.mrp > 0 ? Math.round((discountSaved / row.mrp) * 100) : 0;

                      return (
                        <tr key={idx} className="hover:bg-muted/20 transition-colors">
                          <td className="p-3 text-center text-muted-foreground font-semibold">
                            {idx + 1}
                          </td>

                          {/* Product Selection with Popover & In-Dropdown Search */}
                          <td className="p-3">
                            <ProductSelectCombobox
                              value={row.productId}
                              valueName={row.product}
                              products={products}
                              loading={loadingMasters}
                              onSelect={(selectedProd) => {
                                const newRow = calculateRowFromProduct(
                                  selectedProd,
                                  row.quantity,
                                  selectedProd.hsn
                                );
                                handleUpdateItem(idx, newRow);
                              }}
                            />
                          </td>

                          {/* HSN / SAC Code Display & Edit */}
                          <td className="p-3">
                            <Input
                              type="text"
                              placeholder="8421"
                              value={extractSafeString(row.hsn as StringOrRecord, "8421")}
                              onChange={(e) => handleUpdateItem(idx, { hsn: e.target.value })}
                              className="h-9 font-mono text-center text-xs uppercase bg-background"
                            />
                          </td>

                          {/* Quantity */}
                          <td className="p-3">
                            <Input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                })
                              }
                              className="h-9 w-full text-center text-xs font-bold bg-background px-2"
                            />
                          </td>

                          {/* Unit MRP / Standard Rate */}
                          <td className="p-3">
                            <Input
                              type="number"
                              min="0"
                              value={row.mrp}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  mrp: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="h-9 text-right text-xs"
                            />
                          </td>

                          {/* Discount Input & Controls */}
                          <td className="p-3">
                            <div className="space-y-1.5 min-w-[150px]">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  min="0"
                                  max={row.discountType === "percent" ? 100 : row.mrp}
                                  value={row.discountValue || ""}
                                  onChange={(e) =>
                                    handleUpdateItem(idx, {
                                      discountValue: Math.max(0, parseFloat(e.target.value) || 0),
                                    })
                                  }
                                  className="h-9 text-right text-xs font-semibold flex-1"
                                  placeholder="0"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateItem(idx, {
                                      discountType: row.discountType === "percent" ? "amount" : "percent",
                                    })
                                  }
                                  className="h-9 px-2.5 rounded-md border bg-muted text-xs font-bold text-foreground hover:bg-muted/80 transition-colors cursor-pointer shrink-0 shadow-sm"
                                  title="Toggle Percentage (%) or Flat Rupee (₹)"
                                >
                                  {row.discountType === "percent" ? "%" : "₹"}
                                </button>
                              </div>

                              {/* Discount Preset Badges & Live Savings Indicator */}
                              <div className="flex items-center justify-between text-[10px] text-muted-foreground px-0.5">
                                <div className="flex items-center gap-1">
                                  {[5, 10, 15, 20].map((pct) => (
                                    <button
                                      key={pct}
                                      type="button"
                                      onClick={() => handleUpdateItem(idx, { discountType: "percent", discountValue: pct })}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
                                        row.discountType === "percent" && row.discountValue === pct
                                          ? "bg-primary text-primary-foreground font-bold"
                                          : "bg-muted/70 hover:bg-primary/20 hover:text-primary"
                                      }`}
                                    >
                                      {pct}%
                                    </button>
                                  ))}
                                </div>
                                {discountSaved > 0 && (
                                  <span className="text-emerald-600 font-bold ml-1 whitespace-nowrap">
                                    -₹{discountSaved.toLocaleString("en-IN")}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Offer / Net Price */}
                          <td className="p-3">
                            <Input
                              type="number"
                              min="0"
                              value={row.offerPrice}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  offerPrice: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="h-9 text-right text-xs font-bold text-foreground bg-background"
                            />
                          </td>

                          {/* Line Total */}
                          <td className="p-3 text-right font-black text-slate-900 dark:text-slate-100">
                            ₹ {row.total.toLocaleString("en-IN")}
                          </td>

                          {/* Delete Item */}
                          <td className="p-3 text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveItemRow(idx)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Add Row Button */}
              <div className="flex items-center justify-between pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddItemRow}
                  className="gap-1.5 font-bold text-xs"
                >
                  <Plus className="h-4 w-4" />
                  Add Product / Spare Row
                </Button>

                <div className="text-xs text-muted-foreground">
                  <span>{items.length} {items.length === 1 ? "item" : "items"} in quotation</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Tax Options, Discounts & Summary */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Percent className="h-4 w-4 text-primary" />
                <span>Tax Options & Summary Calculations</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Left: GST select & inputs */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground block">
                      GST Tax Configuration
                    </label>
                    <div className="flex rounded-md border p-0.5 bg-muted/40 text-xs w-52">
                      <button
                        type="button"
                        onClick={() => setGstOption("Included")}
                        className={`flex-1 py-1.5 rounded-sm cursor-pointer transition-all text-center font-bold ${
                          gstOption === "Included"
                            ? "bg-white dark:bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Included GST
                      </button>
                      <button
                        type="button"
                        onClick={() => setGstOption("Excluded")}
                        className={`flex-1 py-1.5 rounded-sm cursor-pointer transition-all text-center font-bold ${
                          gstOption === "Excluded"
                            ? "bg-white dark:bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Excluded GST
                      </button>
                    </div>
                  </div>

                  {gstOption === "Excluded" && (
                    <Field label="GST Rate Percentage (%)">
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="18"
                          value={gstPercent}
                          onChange={(e) => setGstPercent(e.target.value)}
                          className="w-24 text-xs h-9"
                        />
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          {["5", "12", "18", "28"].map((rate) => (
                            <button
                              key={rate}
                              type="button"
                              onClick={() => setGstPercent(rate)}
                              className={`px-2 py-1 rounded border text-xs font-semibold ${
                                gstPercent === rate ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"
                              }`}
                            >
                              {rate}%
                            </button>
                          ))}
                        </div>
                      </div>
                    </Field>
                  )}

                  {/* Additional Quote-Level Discount */}
                  <div className="p-3.5 rounded-lg border bg-muted/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <BadgePercent className="h-4 w-4 text-emerald-600" />
                        <span>Additional Quotation Discount (Optional)</span>
                      </label>
                      <div className="flex items-center rounded border bg-background text-[11px]">
                        <button
                          type="button"
                          onClick={() => setExtraDiscountType("amount")}
                          className={`px-2 py-0.5 font-bold ${
                            extraDiscountType === "amount" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                          }`}
                        >
                          ₹ Flat
                        </button>
                        <button
                          type="button"
                          onClick={() => setExtraDiscountType("percent")}
                          className={`px-2 py-0.5 font-bold ${
                            extraDiscountType === "percent" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                          }`}
                        >
                          % Pct
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={extraDiscountValue || ""}
                        onChange={(e) => setExtraDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="h-9 text-xs"
                      />
                      {calculations.extraDiscountAmount > 0 && (
                        <span className="text-xs text-emerald-600 font-bold shrink-0">
                          - ₹ {calculations.extraDiscountAmount.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  <Field label="Quotation Notes / Terms & Conditions">
                    <Textarea
                      placeholder="Terms of payment, dispatch, warranty rules..."
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      rows={3}
                      className="text-xs leading-relaxed"
                    />
                  </Field>
                </div>

                {/* Right: Calculations Summary Box */}
                <div className="border rounded-xl p-5 bg-card space-y-3.5 shadow-sm">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-xs uppercase font-extrabold text-foreground tracking-wider flex items-center gap-1.5">
                      <Calculator className="h-4 w-4 text-primary" />
                      Summary Details
                    </span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {gstOption === "Included" ? "Tax Included" : `GST ${gstPercent}%`}
                    </Badge>
                  </div>

                  {/* List Price (Gross Total) */}
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">List Price / Gross Total</span>
                    <span className="font-medium text-foreground">
                      ₹ {calculations.totalGrossMrp.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Line Item Discounts */}
                  {calculations.totalItemDiscounts > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-600 font-semibold pl-2 border-l-2 border-emerald-500">
                      <span>Total Item Discounts</span>
                      <span>- ₹ {calculations.totalItemDiscounts.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  {/* Extra Quote Discount */}
                  {calculations.extraDiscountAmount > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-600 font-semibold pl-2 border-l-2 border-emerald-500">
                      <span>Additional Quote Discount</span>
                      <span>- ₹ {calculations.extraDiscountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  {/* Net Taxable Subtotal */}
                  <div className="flex justify-between items-center text-xs pt-1 border-t">
                    <span className="text-muted-foreground font-semibold">Net Taxable Subtotal</span>
                    <span className="font-bold text-foreground">
                      ₹ {calculations.netTaxableSubtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* GST Taxes */}
                  {gstOption === "Excluded" && (
                    <>
                      <div className="flex justify-between items-center text-xs text-muted-foreground pl-2">
                        <span>CGST @ {(Number(gstPercent) || 18) / 2}%</span>
                        <span>₹ {Math.floor(calculations.totalTax / 2).toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs text-muted-foreground pl-2">
                        <span>SGST @ {(Number(gstPercent) || 18) / 2}%</span>
                        <span>
                          ₹ {(calculations.totalTax - Math.floor(calculations.totalTax / 2)).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </>
                  )}

                  {/* Grand Total */}
                  <div className="flex justify-between items-center text-sm pt-2.5 border-t-2 font-black text-foreground">
                    <span>Grand Total</span>
                    <span className="text-primary text-lg">
                      ₹ {calculations.grandTotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Total Savings Banner */}
                  {calculations.totalOverallSavings > 0 && (
                    <div className="mt-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold">
                        <Sparkles className="h-3.5 w-3.5" /> Client Savings
                      </span>
                      <span className="font-black">
                        ₹ {calculations.totalOverallSavings.toLocaleString("en-IN")} ({calculations.savingsPercent}%)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Form Actions footer */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              asChild
              className="cursor-pointer font-bold"
            >
              <Link to="/quotations">Cancel</Link>
            </Button>

            <Button
              type="submit"
              className="font-bold gap-1.5 cursor-pointer px-6 bg-[#1e293b] hover:bg-[#0f172a] text-white dark:bg-primary dark:text-primary-foreground"
            >
              <Save className="h-4 w-4" />
              Save Quotation
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
