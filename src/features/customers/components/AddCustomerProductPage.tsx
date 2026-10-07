import { Link, useRouter, notFound, useLoaderData } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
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
} from "lucide-react";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import { StatusBadge } from "@/components/data-primitives";
import {
  type CatalogProductItem,
  extractSafeProductString as extractSafeString,
} from "@/components/shared/catalog";
import {
  type ItemRow,
  type TaxSlabSummary,
  type QuotationTaxOption,
  calculateRowFromProduct,
  calculateRowWithUpdates,
  calculateRow,
  type StringOrRecord,
} from "@/features/quotations/components/NewQuotationPage";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult } from "@/types/masters.types";
import { formatDateISO } from "@/lib/date-utils";

/** Pure helper to extract MasterRecord array from API responses safely without any or unknown */
function extractMasterRecords(res: MasterListResult | MasterRecord[] | null | undefined): MasterRecord[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  return [];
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

  // Page Toggles
  const [activeTab, setActiveTab] = useState<"register" | "existing">(
    getDraftValue("activeTab", "register")
  );

  // Accordion Toggles
  const [isExchangeOpen, setIsExchangeOpen] = useState(
    getDraftValue("isExchangeOpen", false)
  );

  interface RegisteredProduct {
    productName: string;
    serialNo: string;
    purchaseDate: string;
    referenceBy: string;
    warrantyCode: string;
    serviceTimeline: string;
    warrantyStartDate: string;
    warrantyEndDate: string;
    firstServiceDate: string;
    additionalRemark: string;
  }

  interface InstallationDetail {
    productIndex: number;
    installationDate: string;
    timeSlot: string;
    serviceAgent: string;
    serviceNote: string;
  }

  const createDefaultProduct = (_index: number = 0): RegisteredProduct => {
    const today = new Date();
    const oneYearLater = new Date(today);
    oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
    const threeMonthsLater = new Date(today);
    threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

    return {
      productName: "",
      serialNo: "",
      purchaseDate: formatDateISO(today),
      referenceBy: "Website Form",
      warrantyCode: "MDL-2024-K",
      serviceTimeline: "1 Year",
      warrantyStartDate: formatDateISO(today),
      warrantyEndDate: formatDateISO(oneYearLater),
      firstServiceDate: formatDateISO(threeMonthsLater),
      additionalRemark: "",
    };
  };

  const createDefaultInstallation = (productIndex: number = 0): InstallationDetail => ({
    productIndex,
    installationDate: formatDateISO(new Date()),
    timeSlot: "Morning (09:00 - 12:00)",
    serviceAgent: "Rahul Sharma",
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
      const oneYearLater = new Date(today);
      oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
      const threeMonthsLater = new Date(today);
      threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

      return [{
        productName: legacyProductName,
        serialNo: getDraftValue("serialNo", ""),
        purchaseDate: getDraftValue("purchaseDate", formatDateISO(today)),
        referenceBy: getDraftValue("referenceBy", "Website Form"),
        warrantyCode: getDraftValue("warrantyCode", "MDL-2024-K"),
        serviceTimeline: getDraftValue("serviceTimeline", "1 Year"),
        warrantyStartDate: getDraftValue("warrantyStartDate", formatDateISO(today)),
        warrantyEndDate: getDraftValue("warrantyEndDate", formatDateISO(oneYearLater)),
        firstServiceDate: getDraftValue("firstServiceDate", formatDateISO(threeMonthsLater)),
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
        timeSlot: getDraftValue("timeSlot", "Morning (09:00 - 12:00)"),
        serviceAgent: getDraftValue("serviceAgent", "Rahul Sharma"),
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

  // Form Fields - Existing Product
  const [brand, setBrand] = useState(
    getDraftValue("brand", "")
  );
  const [modelName, setModelName] = useState(
    getDraftValue("modelName", "")
  );
  const [purchaseYear, setPurchaseYear] = useState(
    getDraftValue("purchaseYear", "2024")
  );
  const [existingSerialNo, setExistingSerialNo] = useState(
    getDraftValue("existingSerialNo", "")
  );
  const [existingRemark, setExistingRemark] = useState(
    getDraftValue("existingRemark", "")
  );

  // Master Catalog & Live Taxes
  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [taxOptions, setTaxOptions] = useState<QuotationTaxOption[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const taxRateMapRef = useRef<Record<string, number>>({});

  // Load Products & Taxes from Live Masters API
  useEffect(() => {
    let isMounted = true;
    async function loadMasters() {
      try {
        setLoadingMasters(true);
        const [productsRes, taxesRes] = await Promise.allSettled([
          mastersService.list("products", { limit: 100, isActive: true }),
          mastersService.list("taxes", { page: 1, limit: 20 }),
        ]);

        if (!isMounted) return;

        const taxRateMap: Record<string, number> = {};
        if (taxesRes.status === "fulfilled") {
          const rawTaxes = extractMasterRecords(taxesRes.value);
          rawTaxes.forEach((t) => {
            const rateVal = t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate)) ? Number(t.rate) : undefined;
            if (rateVal !== undefined) {
              if (t.taxId) taxRateMap[String(t.taxId)] = rateVal;
              if (t.id) taxRateMap[String(t.id)] = rateVal;
              if (t._id) taxRateMap[String(t._id)] = rateVal;
              if (t.name) taxRateMap[String(t.name).toLowerCase()] = rateVal;
            }
          });

          const mappedTaxes: QuotationTaxOption[] = rawTaxes
            .filter((t) => t.isActive !== false)
            .map((t) => {
              const rateVal = t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate)) ? Number(t.rate) : 0;
              const nameVal = extractSafeString((t.name || t.taxName) as StringOrRecord, `GST ${rateVal}%`);
              const id = String(t.taxId || t.id || t._id || t.code || nameVal);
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

        if (productsRes.status === "fulfilled") {
          const rawRecords = extractMasterRecords(productsRes.value);
          const mappedProducts: CatalogProductItem[] = rawRecords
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
              } else if (r.taxId && taxRateMap[String(r.taxId)] !== undefined) {
                gstRateVal = taxRateMap[String(r.taxId)];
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
        }
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        console.error("Failed to load catalog products/taxes", errorMsg);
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
  const [gstOption] = useState<"Included" | "Excluded">("Excluded");
  const [supplyType] = useState<"intra" | "inter">("intra");
  const [extraDiscountType, setExtraDiscountType] = useState<"amount" | "percent">("amount");
  const [extraDiscountValue, setExtraDiscountValue] = useState<number>(0);
  const [terms, setTerms] = useState(
    "1. Tax Invoice will be generated upon delivery/completion of services.\n2. Interest at 18% per annum will be charged on delayed payments.\n3. Manufacturer warranties apply directly as per standard terms."
  );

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

    const rawTotalTaxable = items.reduce((sum, item) => sum + item.taxableAmount, 0);

    let extraDiscountAmount = 0;
    if (extraDiscountValue > 0) {
      extraDiscountAmount =
        extraDiscountType === "percent"
          ? Math.round((rawTotalTaxable * Math.min(100, extraDiscountValue)) / 100)
          : Math.min(rawTotalTaxable, extraDiscountValue);
    }

    const discountRatio =
      rawTotalTaxable > 0 ? Math.max(0, rawTotalTaxable - extraDiscountAmount) / rawTotalTaxable : 1;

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
      .sort((a, b) => b - a)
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

    return {
      totalGrossMrp,
      totalItemsOfferSubtotal,
      totalItemDiscounts,
      extraDiscountAmount,
      netTaxableSubtotal,
      slabBreakdown,
      totalTax,
      totalCgst,
      totalSgst,
      totalIgst,
      roundOff,
      grandTotal: finalRoundedGrandTotal,
    };
  }, [items, extraDiscountValue, extraDiscountType, supplyType]);

  const grandTotal = calculations.grandTotal;
  const totalPaid = calculations.grandTotal;
  const duePayment = 0;

  // Handle step transitions
  const handleMoveToBilling = (e: React.FormEvent) => {
    e.preventDefault();
    for (let i = 0; i < registeredProducts.length; i++) {
      const p = registeredProducts[i];
      if (!p.serialNo.trim()) {
        toast.error(`Product #${i + 1} Serial/Model No. is required`);
        return;
      }
      if (!p.purchaseDate) {
        toast.error(`Product #${i + 1} Date of Purchase is required`);
        return;
      }
    }

    // Populate billing items from registeredProducts
    const mappedItems: ItemRow[] = registeredProducts.map((p) => {
      const found = products.find((pr) => pr.name.toLowerCase() === p.productName.toLowerCase());
      const mrp = found?.mrp || found?.price || 0;
      return calculateRow(
        {
          productId: found?.id,
          product: p.productName,
          hsn: found?.hsn || "8421",
          quantity: 1,
          mrp,
          offerPrice: mrp,
          discountType: "percent",
          discountValue: 0,
          gstRate: found?.gstRate ?? 18,
        },
        gstOption
      );
    });

    if (mappedItems.length > 0) {
      setItems(mappedItems);
    }

    if (isExchangeOpen && exchangeName && Number(offerPrice) > 0) {
      setExtraDiscountType("amount");
      setExtraDiscountValue(Number(offerPrice));
    }

    // Advance to Step 2
    setActiveStep(2);
    toast.info("Moved to Billing Step");
  };

  // Save existing product directly (bypassing billing/invoice)
  const handleSaveExistingProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim()) {
      toast.error("Brand is required");
      return;
    }
    if (!modelName.trim()) {
      toast.error("Product / Model Name is required");
      return;
    }

    const newProduct = {
      name: `${brand} ${modelName}`,
      qty: 1,
      purchase: `${purchaseYear}-01-01`,
      warranty: "Active",
      amc: "No",
      serialNo: existingSerialNo,
      warrantyCode: "—",
      warrantyStartDate: `${purchaseYear}-01-01`,
      warrantyEndDate: "—",
      firstServiceDate: "—",
      additionalRemark: existingRemark,
      installationDate: "—",
      timeSlot: "—",
      serviceAgent: "—",
      serviceNote: "—",
      exchangeName: "",
      offerPrice: "",
    };

    // Update localStorage products list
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

    toast.success(`Product ${brand} ${modelName} saved successfully!`);
    router.navigate({ to: "/customers/$id", params: { id: customer.id } });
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
      existingRemark,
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
  const handleMoveToInvoice = () => {
    // Generate simulated invoice id
    const newInvoiceId = `INV-${Math.floor(9000 + Math.random() * 999)}`;

    // Save multiple products to localStorage
    const newProductsToSave = registeredProducts.map((p, idx) => {
      const linkedInst = installationDetails.find((inst) => inst.productIndex === idx) || {
        installationDate: "—",
        timeSlot: "—",
        serviceAgent: "—",
        serviceNote: "—",
      };

      return {
        name: p.productName,
        qty: 1,
        purchase: p.purchaseDate,
        warranty: "Active",
        amc: "Yes",
        serialNo: p.serialNo,
        warrantyCode: p.warrantyCode,
        warrantyStartDate: p.warrantyStartDate || p.purchaseDate,
        warrantyEndDate: p.warrantyEndDate,
        firstServiceDate: p.firstServiceDate,
        additionalRemark: p.additionalRemark,
        installationDate: linkedInst.installationDate || "—",
        timeSlot: linkedInst.timeSlot || "—",
        serviceAgent: linkedInst.serviceAgent || "—",
        serviceNote: linkedInst.serviceNote || "—",
        exchangeName: idx === 0 && isExchangeOpen ? exchangeName : "",
        offerPrice: idx === 0 && isExchangeOpen ? offerPrice : "",
      };
    });

    // Update localStorage products list
    const savedProducts = localStorage.getItem(`products_${customer.id}`);
    const productsList = savedProducts ? JSON.parse(savedProducts) : [];
    productsList.unshift(...newProductsToSave);
    localStorage.setItem(`products_${customer.id}`, JSON.stringify(productsList));

    // Update localStorage invoices list
    const savedInvoices = localStorage.getItem(`invoices_${customer.id}`);
    const invoicesList = savedInvoices ? JSON.parse(savedInvoices) : [];
    
    const newInvoice = {
      id: newInvoiceId,
      customer: customer.name,
      date: formatDateISO(new Date()),
      amount: grandTotal,
      paid: totalPaid,
      status: duePayment <= 0 ? "Paid" : totalPaid > 0 ? "Partial" : "Unpaid",
      due: duePayment > 0 ? formatDateISO(new Date(Date.now() + 15 * 86400000)) : "—",
    };
    invoicesList.unshift(newInvoice);
    localStorage.setItem(`invoices_${customer.id}`, JSON.stringify(invoicesList));

    // Update localStorage timeline
    const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
    const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];

    const prodNames = registeredProducts.map((p) => p.productName).join(", ");
    const newTimelineItem = {
      iconName: "Package",
      tone: "success",
      title: `${registeredProducts.length} Products Registered & Billed`,
      desc: `Registered: ${prodNames}. Created ${newInvoiceId} for ₹${grandTotal.toLocaleString("en-IN")}.`,
      time: "Just now",
    };
    timelineList.unshift(newTimelineItem);
    localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));

    // Transition to step 3 (Invoice Summary screen)
    localStorage.removeItem(`draft_product_${customer.id}`);
    setActiveStep(3);
    toast.success(`Invoice ${newInvoiceId} generated successfully!`);
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/customers/$id", params: { id: customer.id } })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">
            {activeStep === 1 && "Add Product"}
            {activeStep === 2 && "Product Billing"}
            {activeStep === 3 && "Invoice & Summary"}
          </span>
        </div>
      }
      subtitle="Register new devices, set warranties, and process client billing."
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
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded">ID: {customer.id}</span>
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
                          <Select 
                            value={prod.productName} 
                            onValueChange={(val) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], productName: val };
                              setRegisteredProducts(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder={loadingMasters ? "Loading catalog..." : "Select product"} />
                            </SelectTrigger>
                            <SelectContent>
                              {products.length > 0 ? (
                                products.map((p) => (
                                  <SelectItem key={p.id} value={p.name}>
                                    {p.name}
                                  </SelectItem>
                                ))
                              ) : (
                                <SelectItem value={prod.productName || "__none__"} disabled>
                                  {loadingMasters ? "Loading products..." : "No products available"}
                                </SelectItem>
                              )}
                              {prod.productName && !products.some((p) => p.name === prod.productName) && (
                                <SelectItem value={prod.productName}>{prod.productName}</SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Unit Serial/Model No.</label>
                          <Input
                            placeholder="Serial No. or Identification No or Model No."
                            value={prod.serialNo}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], serialNo: e.target.value };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Date of Purchase</label>
                          <Input
                            type="date"
                            value={prod.purchaseDate}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], purchaseDate: e.target.value };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Reference by</label>
                          <Select 
                            value={prod.referenceBy} 
                            onValueChange={(val) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], referenceBy: val };
                              setRegisteredProducts(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select reference source" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Website Form">Website Form</SelectItem>
                              <SelectItem value="Customer Referral">Customer Referral</SelectItem>
                              <SelectItem value="Cold Outreach">Cold Outreach</SelectItem>
                              <SelectItem value="Trade Event / Expo">Trade Event / Expo</SelectItem>
                              <SelectItem value="Social Media">Social Media</SelectItem>
                            </SelectContent>
                          </Select>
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

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Service Timeline</label>
                          <Select 
                            value={prod.serviceTimeline} 
                            onValueChange={(val) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], serviceTimeline: val };
                              setRegisteredProducts(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select warranty contract year" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1 Year">1 Year Warranty/Contract</SelectItem>
                              <SelectItem value="2 Years">2 Years Warranty/Contract</SelectItem>
                              <SelectItem value="3 Years">3 Years Warranty/Contract</SelectItem>
                              <SelectItem value="5 Years">5 Years Warranty/Contract</SelectItem>
                              <SelectItem value="None">None</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">Warranty Start Date</label>
                          <Input
                            type="date"
                            value={prod.warrantyStartDate}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], warrantyStartDate: e.target.value };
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

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-foreground">1st Free Service Date</label>
                          <Input
                            type="date"
                            value={prod.firstServiceDate}
                            onChange={(e) => {
                              const updated = [...registeredProducts];
                              updated[index] = { ...updated[index], firstServiceDate: e.target.value };
                              setRegisteredProducts(updated);
                            }}
                            className="bg-background"
                          />
                        </div>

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
                              updated[index] = { ...updated[index], serviceAgent: val };
                              setInstallationDetails(updated);
                            }}
                          >
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select technician" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Rahul Sharma">Rahul Sharma</SelectItem>
                              <SelectItem value="Priya Nair">Priya Nair</SelectItem>
                              <SelectItem value="Ahmed Khan">Ahmed Khan</SelectItem>
                              <SelectItem value="Sneha Iyer">Sneha Iyer</SelectItem>
                              <SelectItem value="Vikram Rao">Vikram Rao</SelectItem>
                              <SelectItem value="Anita Desai">Anita Desai</SelectItem>
                              <SelectItem value="Unassigned">Unassigned</SelectItem>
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
                          placeholder="e.g. Kinetic Engine Core v4"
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
                      <label className="text-sm font-semibold text-foreground">Serial Number</label>
                      <Input
                        placeholder="Enter Serial Number (if available)"
                        value={existingSerialNo}
                        onChange={(e) => setExistingSerialNo(e.target.value)}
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
                className="bg-slate-700 hover:bg-slate-800 text-white gap-2 font-bold px-5 flex items-center"
              >
                <Save className="h-4 w-4 text-white" />
                {activeTab === "register" ? "Move to Billing" : "Save Product"}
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
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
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

                        {/* 2. Quantity (Frozen) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block text-center">
                            Qty
                          </label>
                          <div className="h-9 w-full rounded-md border border-input bg-muted/40 flex items-center justify-center text-xs font-bold text-foreground cursor-not-allowed">
                            {row.quantity}
                          </div>
                        </div>

                        {/* 3. Unit MRP (Frozen) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-3 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground block text-right">
                            Unit MRP (₹)
                          </label>
                          <Input
                            type="text"
                            disabled
                            readOnly
                            value={row.mrp ? `₹ ${row.mrp.toLocaleString("en-IN")}` : "₹ 0"}
                            className="h-9 text-right text-xs bg-muted/40 font-semibold cursor-not-allowed text-foreground shadow-none"
                          />
                        </div>

                        {/* 4. Discount (Editable / Accessible) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-muted-foreground">Discount</span>
                            {discountSaved > 0 && (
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
                              placeholder="0"
                              value={row.discountValue || ""}
                              onChange={(e) =>
                                handleUpdateItem(idx, {
                                  discountValue: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="h-9 text-right text-xs font-semibold flex-1 bg-background shadow-2xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateItem(idx, {
                                  discountType: row.discountType === "percent" ? "amount" : "percent",
                                })
                              }
                              className="h-9 px-2 rounded-md border bg-muted text-xs font-bold text-foreground hover:bg-muted/80 transition-colors cursor-pointer shrink-0 shadow-2xs"
                              title="Toggle Percentage (%) or Flat Rupee (₹)"
                            >
                              {row.discountType === "percent" ? "%" : "₹"}
                            </button>
                          </div>
                        </div>

                        {/* 5. GST Slab (Editable / Accessible) */}
                        <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-muted-foreground">GST Slab</span>
                            {row.taxAmount > 0 && (
                              <span className="text-primary font-bold text-[10px]">
                                +₹{row.taxAmount.toLocaleString("en-IN")} tax
                              </span>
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

            {/* Section 3: Discounts & Financial Summary */}
            <SectionCard
              icon={Percent}
              title="3. DISCOUNTS, TERMS & FINANCIAL SUMMARY"
              accentClass="bg-amber-500/5 text-amber-700"
            >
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
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground block">
                      Quotation Notes / Terms & Conditions
                    </label>
                    <Textarea
                      placeholder="Terms of payment, dispatch, warranty rules..."
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      rows={3}
                      className="text-xs leading-relaxed font-sans bg-background"
                    />
                  </div>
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
                </div>

              </div>
            </SectionCard>

            {/* Actions Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                type="button"
                onClick={() => setActiveStep(1)}
                className="min-w-[100px] h-10 text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleMoveToInvoice}
                className="bg-primary hover:bg-primary/95 text-primary-foreground gap-2 font-semibold h-10 px-6 shadow-sm"
              >
                <Save className="h-4 w-4" />
                Save Quotation
              </Button>
            </div>

          </div>
        )}

        {/* STEP 3: Invoice Summary Receipt Screen */}
        {activeStep === 3 && (
          <div className="space-y-6 max-w-2xl mx-auto py-4">
            <Card className="border border-border/80 shadow-md">
              <CardContent className="p-8 space-y-6">
                
                {/* Checkmark Banner */}
                <div className="flex flex-col items-center justify-center text-center space-y-3">
                  <div className="h-14 w-14 rounded-full bg-success/10 text-success flex items-center justify-center shadow-sm">
                    <Check className="h-8 w-8 stroke-[3]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Invoice Generated Successfully!</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Registered product and billing details have been logged.
                    </p>
                  </div>
                </div>

                {/* Receipt Details card */}
                <div className="rounded-xl border bg-muted/20 p-5 space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground font-semibold">Customer</span>
                    <span className="font-bold text-foreground">{customer.name}</span>
                  </div>
                  
                  <div className="border-t pt-3 space-y-2">
                    <span className="text-muted-foreground font-semibold text-sm block">Registered Products</span>
                    <div className="space-y-1.5">
                      {registeredProducts.map((p, idx) => (
                        <div key={idx} className="flex justify-between items-start text-xs bg-muted/40 p-2 rounded border">
                          <div>
                            <div className="font-bold text-foreground">{p.productName}</div>
                            <div className="text-[10px] text-muted-foreground font-mono mt-0.5">S/N: {p.serialNo}</div>
                          </div>
                          <span className="font-semibold text-foreground">Qty: 1</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm border-t pt-3">
                    <span className="text-muted-foreground font-semibold">Payment Status</span>
                    <StatusBadge tone={duePayment <= 0 ? "success" : "warning"}>
                      {duePayment <= 0 ? "Fully Paid" : `Partial (Due: ₹${duePayment.toLocaleString("en-IN")})`}
                    </StatusBadge>
                  </div>

                  <div className="flex items-center justify-between border-t border-dashed pt-4">
                    <span className="text-base font-bold text-foreground">Grand Total Billed</span>
                    <span className="text-lg font-extrabold text-foreground">₹ {grandTotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t">
                  <Button
                    onClick={() => {
                      window.print();
                    }}
                    variant="outline"
                    className="w-full sm:flex-1 gap-2 font-semibold"
                  >
                    <Printer className="h-4 w-4" />
                    Print Receipt
                  </Button>
                  <Button
                    onClick={() => {
                      router.navigate({ to: "/customers/$id", params: { id: customer.id } });
                    }}
                    className="w-full sm:flex-1 font-semibold"
                  >
                    Go Back to Profile
                  </Button>
                </div>

              </CardContent>
            </Card>
          </div>
        )}

      </div>
    </AppShell>
  );
}
