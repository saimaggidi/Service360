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
} from "lucide-react";
import { useCustomers } from "@/features/customers/hooks/useCustomers";
import type { Customer } from "@/types/customer.types";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult } from "@/types/masters.types";
import { formatDateISO } from "@/lib/date-utils";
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
  gstRate?: number;       // e.g. undefined (unselected), 0, 5, 12, 18, 28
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
  },
  quantity = 1,
  currentHsn?: string,
  gstOption: "Included" | "Excluded" = "Excluded",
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
    taxableAmount,
    taxAmount,
    total,
  };
}

/** Recalculates single line item row pricing with precise bidirectional updates & item-level GST */
export function calculateRowWithUpdates(
  target: ItemRow,
  updates: Partial<ItemRow>,
  gstOption: "Included" | "Excluded" = "Excluded"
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
    taxableAmount,
    taxAmount,
    total,
  };
}

/** Recalculates single line item row pricing (backward-compatible) */
export function calculateRow(
  row: Partial<ItemRow>,
  gstOption: "Included" | "Excluded" = "Excluded"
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
    taxableAmount: 0,
    taxAmount: 0,
    total: 0,
  };
  return calculateRowWithUpdates(dummyTarget, row, gstOption);
}

export function NewQuotationPage() {
  const router = useRouter();
  const search = (useSearch({ strict: false }) || {}) as QuotationSearchParams;
  const { allCustomers } = useCustomers();

  // Live Master Data from Backend APIs
  const [leadSources, setLeadSources] = useState<QuotationLeadSource[]>([]);
  const [products, setProducts] = useState<QuotationProduct[]>([]);
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);
  const taxRateMapRef = useRef<Record<string, number>>({});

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

  // GST & Tax Configuration State
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Excluded");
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
              discountType: "percent",
              discountValue: 0,
              gstRate: 18,
            },
            "Excluded"
          );
        });
      }
    }
    return [calculateRow({ product: "", hsn: "", discountType: "percent", discountValue: 0 }, "Excluded")];
  });

  const searchProductParam = search.product;
  const searchSourceParam = search.source;

  // Load Lead Sources, Products & Tax Master from Live Backend APIs
  useEffect(() => {
    let isMounted = true;
    async function loadMastersData() {
      try {
        setLoadingMasters(true);
        const [sourcesRes, productsRes, taxesRes] = await Promise.allSettled([
          mastersService.list("lead-sources", { limit: 100, isActive: true }),
          mastersService.list("products", { limit: 100, isActive: true }),
          mastersService.list("taxes", { page: 1, limit: 10 }),
        ]);

        if (!isMounted) return;

        // Build Tax Rate lookup map & dynamic tax options from taxes master API
        const taxRateMap: Record<string, number> = {};
        if (taxesRes.status === "fulfilled") {
          const rawTaxes = extractMasterRecords(taxesRes.value);
          rawTaxes.forEach((t) => {
            const rateVal = t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate)) ? Number(t.rate) : undefined;
            if (rateVal !== undefined) {
              if (t.taxId) taxRateMap[t.taxId] = rateVal;
              if (t.id) taxRateMap[t.id] = rateVal;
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
        taxRateMapRef.current = taxRateMap;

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
              let gstRateVal = 18;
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
                      return calculateRowFromProduct(found, qty, found.hsn, "Excluded", found.gstRate ?? 18);
                    }
                    return calculateRow({
                      product: name,
                      hsn: "8421",
                      quantity: qty,
                      mrp: 0,
                      discountType: "percent",
                      discountValue: 0,
                      gstRate: 18,
                    }, "Excluded");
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
                    return calculateRowFromProduct(found, row.quantity, row.hsn || found.hsn, "Excluded", found.gstRate ?? 18);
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
      calculateRow({ product: "", hsn: "", discountType: "percent", discountValue: 0 }, gstOption),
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

    // Sum of base taxable values across all items before quotation-level extra discount
    const rawTotalTaxable = items.reduce((sum, item) => sum + item.taxableAmount, 0);

    // Calculate quotation-level additional discount
    let extraDiscountAmount = 0;
    if (extraDiscountValue > 0) {
      extraDiscountAmount =
        extraDiscountType === "percent"
          ? Math.round((rawTotalTaxable * Math.min(100, extraDiscountValue)) / 100)
          : Math.min(rawTotalTaxable, extraDiscountValue);
    }

    // Ratio to proportionately discount taxable base and tax per slab
    const discountRatio =
      rawTotalTaxable > 0 ? Math.max(0, rawTotalTaxable - extraDiscountAmount) / rawTotalTaxable : 1;

    // Group by GST rate to generate clean multi-slab breakdown
    const slabMap: Record<number, { taxableValue: number; taxAmount: number }> = {};
    items.forEach((item) => {
      const rate = item.gstRate !== undefined ? item.gstRate : 0;
      if (!slabMap[rate]) {
        slabMap[rate] = { taxableValue: 0, taxAmount: 0 };
      }
      slabMap[rate].taxableValue += item.taxableAmount;
    });

    const isIntraState = supplyType === "intra";
    const slabBreakdown: TaxSlabSummary[] = Object.keys(slabMap)
      .map(Number)
      .sort((a, b) => b - a) // 28%, 18%, 12%, 5%, 0%
      .map((rate) => {
        const rawBase = slabMap[rate].taxableValue;
        const adjustedBase = Math.round(rawBase * discountRatio);
        const slabTax = Math.round((adjustedBase * rate) / 100);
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

    const rawGrandTotal = netTaxableSubtotal + totalTax;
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
      totalItemsOfferSubtotal,
      totalItemDiscounts,
      extraDiscountAmount,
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
  }, [items, extraDiscountType, extraDiscountValue, supplyType]);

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
      supplyType,
      netTaxableAmount: calculations.netTaxableSubtotal,
      taxAmount: calculations.totalTax,
      cgstAmount: calculations.totalCgst,
      sgstAmount: calculations.totalSgst,
      igstAmount: calculations.totalIgst,
      taxBreakdown: calculations.slabBreakdown,
      roundOff: calculations.roundOff,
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
        gstRate: item.gstRate ?? 0,
        taxableAmount: item.taxableAmount,
        taxAmount: item.taxAmount,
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

  const canAddRow = useMemo(
    () => items.length === 0 || items.every((i) => Boolean(i.productId || (i.product && i.product.trim() !== ""))),
    [items]
  );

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
                  Itemized GST & Multi-Slab Enabled
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Generate formal sales estimates with product-level GST rates, itemized HSN codes, and automatic CGST/SGST/IGST breakdown.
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

          {/* Section 2: Items Table with Product-Level GST & Discount Support */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <span>Line Items & Pricing</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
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
                            placeholder="Select or search product / service from catalog (Full Width)..."
                            className="w-full text-xs font-semibold bg-background shadow-2xs"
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

                        {/* 3. Unit MRP (lg: 3 cols) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-3 space-y-1">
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

                        {/* 4. Discount (lg: 2 cols) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-muted-foreground">Discount</span>
                            {hasProduct && discountSaved > 0 && (
                              <span className="text-emerald-600 font-bold text-[10px]">
                                -₹{discountSaved.toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min="0"
                              max={row.discountType === "percent" ? 100 : row.mrp}
                              disabled={!hasProduct}
                              placeholder="0"
                              value={hasProduct ? (row.discountValue || "") : ""}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  discountValue: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="h-9 text-right text-xs font-semibold flex-1 bg-background shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40"
                            />
                            <button
                              type="button"
                              disabled={!hasProduct}
                              onClick={() =>
                                handleUpdateItem(idx, {
                                  discountType: row.discountType === "percent" ? "amount" : "percent",
                                })
                              }
                              className="h-9 px-2 rounded-md border bg-muted text-xs font-bold text-foreground hover:bg-muted/80 transition-colors cursor-pointer shrink-0 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                              title="Toggle Percentage (%) or Flat Rupee (₹)"
                            >
                              {row.discountType === "percent" ? "%" : "₹"}
                            </button>
                          </div>
                        </div>

                        {/* 5. GST Slab & Live Tax (lg: 2 cols) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-muted-foreground">GST Slab</span>
                            {hasProduct && row.taxAmount > 0 && (
                              <span className="text-primary font-bold text-[10px]">
                                +₹{row.taxAmount.toLocaleString("en-IN")} tax
                              </span>
                            )}
                          </div>
                          <select
                            disabled={!hasProduct}
                            value={hasProduct && row.gstRate !== undefined ? row.gstRate : ""}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                gstRate: e.target.value === "" ? undefined : parseFloat(e.target.value) || 0,
                              })
                            }
                            className={cn(
                              "h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs font-bold shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40",
                              (!hasProduct || row.gstRate === undefined) && "text-muted-foreground font-normal"
                            )}
                          >
                            <option value="">
                              {loadingMasters ? "Loading GST Slabs..." : "Select GST Slab..."}
                            </option>
                            {taxOptions.map((opt) => (
                              <option key={opt.id || opt.rate} value={opt.rate}>
                                {opt.label}
                              </option>
                            ))}
                            {row.gstRate !== undefined && !taxOptions.some((o) => o.rate === row.gstRate) && (
                              <option value={row.gstRate}>{row.gstRate}% GST (Custom)</option>
                            )}
                          </select>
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
            </CardContent>
          </Card>

          {/* Section 3: Discounts & Summary */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Percent className="h-4 w-4 text-primary" />
                <span>Discounts & Summary Calculations</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left (7 cols): Controls & Configuration */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Additional Quote-Level Discount */}
                  <div className="p-4 rounded-xl border bg-muted/20 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <BadgePercent className="h-4 w-4 text-emerald-600" />
                        <span>Additional Overall Quotation Discount (Optional)</span>
                      </label>
                      <div className="flex items-center rounded-md border bg-background p-0.5 text-[11px] shadow-2xs">
                        <button
                          type="button"
                          onClick={() => setExtraDiscountType("amount")}
                          className={cn(
                            "px-2.5 py-0.5 rounded font-bold transition-colors cursor-pointer",
                            extraDiscountType === "amount"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          ₹ Flat Amount
                        </button>
                        <button
                          type="button"
                          onClick={() => setExtraDiscountType("percent")}
                          className={cn(
                            "px-2.5 py-0.5 rounded font-bold transition-colors cursor-pointer",
                            extraDiscountType === "percent"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          % Percentage
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={extraDiscountValue || ""}
                        onChange={(e) =>
                          setExtraDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        className="h-9 text-xs font-semibold bg-background"
                      />
                      {calculations.extraDiscountAmount > 0 && (
                        <div className="text-xs text-emerald-600 font-bold shrink-0 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-md border border-emerald-200">
                          - ₹ {calculations.extraDiscountAmount.toLocaleString("en-IN")} discount
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Quotation discount is distributed proportionally across item taxable bases before GST calculation.
                    </p>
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
                    <Badge variant="outline" className="font-mono text-[10px] bg-primary/10 text-primary border-primary/20">
                      GST Breakdown
                    </Badge>
                  </div>

                  {/* Gross MRP */}
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">List Price / Gross Total</span>
                    <span className="font-medium text-foreground">
                      ₹ {calculations.totalGrossMrp.toLocaleString("en-IN")}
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
                    <span className="text-muted-foreground font-semibold">Net Taxable Subtotal</span>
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
                      <span className="text-foreground">Total Taxes</span>
                      <span className="text-primary font-black">
                        ₹ {calculations.totalTax.toLocaleString("en-IN")}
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
                      <span className="text-[10px] font-normal text-muted-foreground">
                        (Net + GST Included)
                      </span>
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
