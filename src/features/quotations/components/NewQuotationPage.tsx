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
} from "lucide-react";
import { useCustomers } from "@/features/customers/hooks/useCustomers";
import type { Customer } from "@/types/customer.types";

export interface CatalogItem {
  name: string;
  mrp: number;
  hsn: string;
  category?: string;
}

const DEFAULT_PRODUCT_CATALOG: CatalogItem[] = [
  { name: "Aqua Peral Copper RO+CAA", mrp: 24000, hsn: "8421", category: "Water Purifier" },
  { name: "Aqua Grand+ RO UV UF", mrp: 18500, hsn: "8421", category: "Water Purifier" },
  { name: "Aqua Bliss RO+UV", mrp: 15000, hsn: "8421", category: "Water Purifier" },
  { name: "Aqua Active Copper RO+UV", mrp: 16500, hsn: "8421", category: "Water Purifier" },
  { name: "Aqua Fresh EP RO+UV", mrp: 12500, hsn: "8421", category: "Water Purifier" },
  { name: "Commercial RO Plant 250 LPH", mrp: 185000, hsn: "8421", category: "Commercial" },
  { name: "Commercial RO Plant 500 LPH", mrp: 275000, hsn: "8421", category: "Commercial" },
  { name: "Industrial RO System 1000 LPH", mrp: 500000, hsn: "8421", category: "Industrial" },
  { name: "Whole House Automatic Water Softener", mrp: 45000, hsn: "8421", category: "Softener" },
  { name: "Solar Water Heating System 300L", mrp: 65000, hsn: "8419", category: "Solar" },
  { name: "RO Membrane 75GPD Replacement", mrp: 850, hsn: "8421", category: "Spare Part" },
  { name: "Sediment Filter Cartridge", mrp: 220, hsn: "8421", category: "Spare Part" },
  { name: "Carbon Block Filter 10 inch", mrp: 340, hsn: "8421", category: "Spare Part" },
  { name: "Booster Pump 24V Kit", mrp: 1850, hsn: "8413", category: "Spare Part" },
  { name: "Annual Maintenance Contract (AMC)", mrp: 4500, hsn: "9987", category: "Service" },
];

const CATALOG_MAP = new Map(DEFAULT_PRODUCT_CATALOG.map((item) => [item.name.toLowerCase(), item]));

export interface ItemRow {
  product: string;
  hsn: string;
  quantity: number;
  mrp: number;
  discountType: "percent" | "amount";
  discountValue: number;
  offerPrice: number;
  total: number;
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

/** Recalculates single line item row pricing */
function calculateRow(row: Partial<ItemRow>): ItemRow {
  const product = row.product || DEFAULT_PRODUCT_CATALOG[0].name;
  const catalogItem = CATALOG_MAP.get(product.toLowerCase()) || DEFAULT_PRODUCT_CATALOG[0];
  const hsn = row.hsn || catalogItem.hsn || "8421";
  const qty = Math.max(1, row.quantity ?? 1);
  const mrp = Math.max(0, row.mrp ?? catalogItem.mrp);
  const discountType = row.discountType ?? "percent";
  let discountValue = Math.max(0, row.discountValue ?? 0);
  let offerPrice = row.offerPrice ?? mrp;

  if (row.discountType !== undefined || row.discountValue !== undefined) {
    if (discountType === "percent") {
      discountValue = Math.min(100, discountValue);
      offerPrice = Math.max(0, Math.round(mrp - (mrp * discountValue) / 100));
    } else {
      discountValue = Math.min(mrp, discountValue);
      offerPrice = Math.max(0, mrp - discountValue);
    }
  } else if (row.offerPrice !== undefined) {
    offerPrice = Math.max(0, row.offerPrice);
    discountValue =
      mrp > 0 && offerPrice < mrp
        ? discountType === "percent"
          ? Math.round(((mrp - offerPrice) / mrp) * 100)
          : mrp - offerPrice
        : 0;
  }

  return {
    product,
    hsn,
    quantity: qty,
    mrp,
    discountType,
    discountValue,
    offerPrice,
    total: qty * offerPrice,
  };
}

const LEAD_SOURCES = [
  "Existing Client",
  "WhatsApp",
  "LinkedIn",
  "Instagram",
  "Reference Person",
  "Customer Referral",
  "Website Form",
  "Cold Call",
  "Direct Walk-in",
] as const;

export function NewQuotationPage() {
  const router = useRouter();
  const search: any = useSearch({ strict: false }) || {};
  const { allCustomers } = useCustomers();

  // Customer State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const customerDropdownRef = useRef<HTMLDivElement>(null);

  const [customerName, setCustomerName] = useState(search.name || "");
  const [customerPhone, setCustomerPhone] = useState(search.phone || "");
  const [leadSource, setLeadSource] = useState(() => {
    if (search.source) {
      if (search.source.startsWith("Referral:")) return "Reference Person";
      return search.source;
    }
    return "WhatsApp";
  });
  const [referrerName, setReferrerName] = useState(() => {
    if (search.referrerName) return search.referrerName;
    if (search.source && search.source.startsWith("Referral:")) {
      return search.source.replace("Referral:", "").trim();
    }
    return "";
  });
  const [referrerPhone, setReferrerPhone] = useState(search.referrerPhone || "");
  const [address, setAddress] = useState(search.address || "");
  const [quoteDate, setQuoteDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });

  // GST & Discounts
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Excluded");
  const [gstPercent, setGstPercent] = useState("18");
  const [extraDiscountType, setExtraDiscountType] = useState<"amount" | "percent">("amount");
  const [extraDiscountValue, setExtraDiscountValue] = useState<number>(0);

  const [terms, setTerms] = useState(
    "1. Tax Invoice will be generated upon completion of services.\n2. Interest at 18% per annum will be charged on all delayed payments.\n3. Manufacturer warranties apply directly as per standard terms."
  );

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

  const applyCustomerSelection = useCallback((cust: Customer, notify = true) => {
    setSelectedCustomer(cust);
    setCustomerName(cust.name);
    setCustomerPhone(cust.phone || cust.whatsapp || "");
    setAddress(formatCustomerAddress(cust));
    setLeadSource("Existing Client");
    setCustomerDropdownOpen(false);
    if (notify) {
      toast.success(`Selected customer "${cust.name}". Details auto-filled.`);
    }
  }, []);

  const handleClearCustomer = useCallback(() => {
    setSelectedCustomer(null);
    setCustomerName("");
    setCustomerPhone("");
    setAddress("");
    setLeadSource("WhatsApp");
  }, []);

  // Initial lookup by query params
  useEffect(() => {
    if (allCustomers.length === 0) return;
    if (search.customerId) {
      const found = allCustomers.find((c) => c.id === search.customerId);
      if (found) applyCustomerSelection(found, false);
    } else if (search.name && !selectedCustomer) {
      const found = allCustomers.find((c) => c.name.toLowerCase() === search.name.toLowerCase());
      if (found) setSelectedCustomer(found);
    }
  }, [allCustomers, search.customerId, search.name, applyCustomerSelection]);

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

  // Initial Line Items
  const [items, setItems] = useState<ItemRow[]>(() => {
    if (search.product) {
      const raw = search.product.split(",").map((p: any) => p.trim()).filter(Boolean);
      if (raw.length > 0) {
        return raw.map((rawName: string) => {
          let name = rawName;
          let qty = 1;
          const match = rawName.match(/^(.*?)\s*\(x(\d+)\)$/);
          if (match) {
            name = match[1].trim();
            qty = parseInt(match[2], 10) || 1;
          }
          const item = CATALOG_MAP.get(name.toLowerCase()) || { name, mrp: 20000, hsn: "8421" };
          return calculateRow({
            product: item.name,
            hsn: item.hsn,
            quantity: qty,
            mrp: item.mrp,
            discountType: "percent",
            discountValue: 0,
          });
        });
      }
    }
    return [calculateRow({ product: DEFAULT_PRODUCT_CATALOG[0].name, discountType: "percent", discountValue: 10 })];
  });

  const handleAddItemRow = useCallback(() => {
    const next = DEFAULT_PRODUCT_CATALOG[items.length % DEFAULT_PRODUCT_CATALOG.length];
    setItems((prev) => [...prev, calculateRow({ product: next.name, hsn: next.hsn, mrp: next.mrp, discountValue: 0 })]);
  }, [items.length]);

  const handleRemoveItemRow = useCallback((index: number) => {
    setItems((prev) => (prev.length === 1 ? (toast.warning("At least one item is required."), prev) : prev.filter((_, i) => i !== index)));
  }, []);

  const handleUpdateItem = useCallback((index: number, updates: Partial<ItemRow>) => {
    setItems((prev) => {
      const copy = [...prev];
      const target = copy[index];
      if (updates.product && updates.product !== target.product) {
        const item = CATALOG_MAP.get(updates.product.toLowerCase());
        if (item) {
          copy[index] = calculateRow({ ...target, product: item.name, hsn: item.hsn, mrp: item.mrp, ...updates });
          return copy;
        }
      }
      copy[index] = calculateRow({ ...target, ...updates });
      return copy;
    });
  }, []);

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
      referrerName: leadSource === "Reference Person" ? referrerName.trim() : undefined,
      referrerPhone: leadSource === "Reference Person" ? referrerPhone.trim() : undefined,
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
        name: item.product,
        hsn: item.hsn,
        qty: item.quantity,
        mrp: item.mrp,
        discountType: item.discountType,
        discountValue: item.discountValue,
        discountAmount: Math.max(0, item.mrp - item.offerPrice),
        discountPercent: item.mrp > 0 ? Math.round(((item.mrp - item.offerPrice) / item.mrp) * 100) : 0,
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
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                  >
                    <option value="Existing Client">Existing Client</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Reference Person">Reference Person</option>
                    <option value="Customer Referral">Customer Referral</option>
                    <option value="Website Form">Website Form</option>
                    <option value="Cold Call">Cold Call</option>
                    <option value="Direct Walk-in">Direct Walk-in</option>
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
              {leadSource === "Reference Person" && (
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

                          {/* Product Selection */}
                          <td className="p-3">
                            <select
                              value={row.product}
                              onChange={(e) => handleUpdateItem(idx, { product: e.target.value })}
                              className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm focus-visible:outline-none cursor-pointer font-medium"
                            >
                              {DEFAULT_PRODUCT_CATALOG.map((p) => (
                                <option key={p.name} value={p.name}>
                                  {p.name} {p.category ? `(${p.category})` : ""}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* HSN / SAC Code Display & Edit */}
                          <td className="p-3">
                            <Input
                              type="text"
                              placeholder="8421"
                              value={row.hsn}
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
