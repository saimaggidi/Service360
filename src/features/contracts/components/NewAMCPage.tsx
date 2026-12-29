import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Field, StatusBadge } from "@/components/data-primitives";
import {
  BalanceDueModal,
  BackButton,
  DiscountInput,
  NextServiceDateSelector,
  type BalanceDueConfirmData,
  type DiscountType,
} from "@/components/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  ChevronLeft,
  Check,
  User,
  Phone,
  FileText,
  MapPin,
  Calendar,
  Percent,
  ArrowLeft,
  IndianRupee,
  Receipt,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  Search,
  X,
  Plus,
  RotateCcw,
  Loader2,
  Package,
  Printer,
  Download,
} from "lucide-react";
import { customerService } from "@/features/customers/services/customer.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { mastersService } from "@/features/masters/services/masters.service";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import { useCompanyBranding } from "@/features/settings";
import { SalesInvoiceDocumentCard } from "@/features/billing/components/SalesInvoiceDocumentCard";
import { downloadDocumentPdf, printDocumentA4 } from "@/features/invoice-templates";
import type { SalesOrderDetailDto, SalesOrderStatus } from "@/types/sales.types";
import type { CustomerApiItem } from "@/types/customer.types";
import type { CustomerProduct } from "@/types/customer-product.types";
import type { MasterOptionItem, MasterRecord } from "@/types/masters.types";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";

export interface AmcPlanOption {
  id: string;
  name: string;
  code: string;
  visits: number;
  price: number;
  coverage: string;
  validityMonths: number;
  description: string;
}

export interface TaxOption {
  id: string;
  name: string;
  rate: number;
}

export interface PaymentModeOption {
  id: string;
  name: string;
  code: string;
}

export interface GeneratedAmcRecord {
  id: string;
  customer: string;
  customerId: string;
  product: string;
  customerProductId: string;
  model: string;
  serial: string;
  plan: string;
  visits: string;
  value: number;
  start: string;
  expiry: string;
  status: string;
  phone: string;
  address: string;
  days: number;
  nextVisit: string;
  invoiceId?: string;
  invoiceNumber: string;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: string;
  dueDate: string | null;
}

/* ──────────────── Section Card component matching AddCustomerPage ──────────────── */
function SectionCard({
  icon: Icon,
  title,
  accentClass = "bg-primary/5 text-primary",
  rightAction,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accentClass?: string;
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

/**
 * Calculates AMC start date dynamically according to business rules:
 * - Scenario A: Product has active warranty -> Start date is day after warranty expiry
 * - Scenario B: Product has active AMC -> Start date is day after existing AMC expiry
 * - Scenario C: No active warranty/AMC -> Start date is today
 */
function calculateAmcStartDate(
  selectedProd: CustomerProduct | null,
  existingAmcs: Array<{ customerProductId?: string; product?: string; expiry?: string; status?: string; plan?: string }>
): {
  startDate: string;
  reason: string;
  type: "warranty" | "renewal" | "immediate";
} {
  const today = new Date().toISOString().split("T")[0];
  if (!selectedProd) {
    return {
      startDate: today,
      reason: "Select a customer product to determine eligibility & start date.",
      type: "immediate",
    };
  }

  let latestDate: string | null = null;
  let latestSource = "";
  let reasonType: "warranty" | "renewal" | "immediate" = "immediate";

  // Check 1: Active Warranty on this product
  if (selectedProd.warrantyEndDate && selectedProd.warrantyEndDate >= today) {
    latestDate = selectedProd.warrantyEndDate;
    latestSource = `Active Warranty expiring on ${selectedProd.warrantyEndDate}`;
    reasonType = "warranty";
  }

  // Check 2: Active or Scheduled AMC on this product
  const prodAmcs = existingAmcs.filter(
    (a) => (a.customerProductId === selectedProd.id || a.product === selectedProd.productName) && a.expiry && a.expiry >= today
  );

  if (prodAmcs.length > 0) {
    prodAmcs.sort((a, b) => (b.expiry || "").localeCompare(a.expiry || ""));
    const latestAmc = prodAmcs[0];
    if (latestAmc.expiry && (!latestDate || latestAmc.expiry > latestDate)) {
      latestDate = latestAmc.expiry;
      latestSource = `Active AMC (${latestAmc.plan || "Contract"}) expiring on ${latestAmc.expiry}`;
      reasonType = "renewal";
    }
  }

  if (latestDate) {
    // Add 1 day immediately after latest coverage date
    const d = new Date(latestDate);
    d.setDate(d.getDate() + 1);
    const nextDayStr = d.toISOString().split("T")[0];
    return {
      startDate: nextDayStr,
      reason: `Auto-scheduled to start on ${nextDayStr} (Day after ${latestSource} to prevent overlapping coverage)`,
      type: reasonType,
    };
  }

  return {
    startDate: today,
    reason: "Immediate AMC coverage starting today (Product has no active warranty or active AMC coverage)",
    type: "immediate",
  };
}

/**
 * Calculates contract expiry date from start date and plan duration in months
 */
function calculateAmcEndDate(startDate: string, validityMonths: number = 12): string {
  if (!startDate) return "";
  const d = new Date(startDate);
  d.setMonth(d.getMonth() + (validityMonths || 12));
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

export function NewAMCPage() {
  const router = useRouter();
  const { branding } = useCompanyBranding();

  // Step state: 1 = Billing Form, 2 = Sales Invoice Preview
  const [activeStep, setActiveStep] = useState<1 | 2>(1);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // ────────────── PHASE 1: CUSTOMER SELECTION (Real API) ──────────────
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerApiItem | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerList, setCustomerList] = useState<CustomerApiItem[]>([]);
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Debounced search for customers using customerService.listCustomers
  useEffect(() => {
    let active = true;
    if (!customerSearch.trim() || selectedCustomer?.name === customerSearch) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearchingCustomers(true);
        const res = await customerService.listCustomers({
          search: customerSearch.trim(),
          limit: 15,
          customerSegment: "B2C",
        });
        if (active) {
          setCustomerList(
            (res.data || []).filter(
              (c) => (c.customerSegment || "B2C").toUpperCase() === "B2C",
            ),
          );
        }
      } catch (err) {
        console.warn("Failed searching customers:", err);
      } finally {
        if (active) {
          setIsSearchingCustomers(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch, selectedCustomer]);

  // Initial load of customers for instant suggestion dropdown
  useEffect(() => {
    let active = true;
    customerService
      .listCustomers({ limit: 20, customerSegment: "B2C" })
      .then((res) => {
        if (active && res.data) {
          setCustomerList(
            res.data.filter(
              (c) => (c.customerSegment || "B2C").toUpperCase() === "B2C",
            ),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // ────────────── PHASE 2: PRODUCT SELECTION & ELIGIBILITY ──────────────
  const [customerProducts, setCustomerProducts] = useState<CustomerProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<CustomerProduct | null>(null);

  // Existing AMC list loaded dynamically for selected customer
  const [existingAmcs, setExistingAmcs] = useState<CustomerAmcContractItem[]>([]);

  // Fetch products and active AMC agreements registered under selected customer
  useEffect(() => {
    let active = true;
    if (!selectedCustomerId) {
      setCustomerProducts([]);
      setSelectedProductId("");
      setSelectedProduct(null);
      setExistingAmcs([]);
      return;
    }

    setIsLoadingProducts(true);
    customerProductService
      .listByCustomer(selectedCustomerId)
      .then((prods) => {
        if (active) {
          setCustomerProducts(prods || []);
        }
      })
      .catch((err) => {
        console.warn("Failed to load customer products:", err);
        if (active) setCustomerProducts([]);
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false);
      });

    amcContractService
      .getContractsByCustomer(selectedCustomerId)
      .then((contracts) => {
        if (active) {
          setExistingAmcs(contracts || []);
        }
      })
      .catch((err) => {
        console.warn("Failed to load customer AMC contracts:", err);
        if (active) setExistingAmcs([]);
      });

    return () => {
      active = false;
    };
  }, [selectedCustomerId]);

  // ────────────── PHASE 3: DYNAMIC AMC MASTER PLANS ──────────────
  const [masterPlans, setMasterPlans] = useState<AmcPlanOption[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<AmcPlanOption | null>(null);

  // Contract dates & pricing
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState("");
  const [nextServiceDate, setNextServiceDate] = useState("");
  const [basePrice, setBasePrice] = useState("0");
  const [eligibilityInfo, setEligibilityInfo] = useState<{
    startDate: string;
    reason: string;
    type: "warranty" | "renewal" | "immediate";
  }>({
    startDate: new Date().toISOString().split("T")[0],
    reason: "Select a product to calculate AMC start date",
    type: "immediate",
  });

  // Load AMC Master Plans from API
  useEffect(() => {
    let active = true;
    setIsLoadingPlans(true);
    mastersService
      .getOptions("amc-plans")
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res) ? res : [];
        const plans: AmcPlanOption[] = rows.map((r: MasterOptionItem) => ({
          id: String(r.amcPlanId || r.id || r.code || r.name),
          name: String(r.name || "Standard Plan"),
          code: String(r.code || ""),
          visits: Number(r.visits || 4),
          price: Number(r.price || 0),
          coverage: String(r.coverage || "Both"),
          validityMonths: Number(r.validityMonths || 12),
          description: String(r.description || "Routine maintenance & inspection visits"),
        }));

        if (plans.length > 0) {
          setMasterPlans(plans);
          // Default to first active plan or Gold
          const preferred = plans.find((p) => p.name.toLowerCase().includes("gold")) || plans[0];
          setSelectedPlanId(preferred.id);
          setSelectedPlan(preferred);
          setBasePrice(String(preferred.price));
        } else {
          setMasterPlans([]);
          setSelectedPlanId("");
          setSelectedPlan(null);
          setBasePrice("0");
        }
      })
      .catch((err) => {
        console.warn("Failed to load AMC Master plans, using fallback:", err);
      })
      .finally(() => {
        if (active) setIsLoadingPlans(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Update eligibility and start date whenever selected product or existing AMCs change
  useEffect(() => {
    const calc = calculateAmcStartDate(selectedProduct, existingAmcs);
    setEligibilityInfo(calc);
    setStartDate(calc.startDate);
  }, [selectedProduct, existingAmcs]);

  // Auto-calculate end date whenever start date or plan validity duration changes
  useEffect(() => {
    if (startDate) {
      const validity = selectedPlan?.validityMonths || 12;
      setEndDate(calculateAmcEndDate(startDate, validity));
    }
  }, [startDate, selectedPlan]);

  // ────────────── PHASE 4: GST & TAXES (Options API) ──────────────
  const [taxesList, setTaxesList] = useState<TaxOption[]>([]);
  const [gstPercent, setGstPercent] = useState("0");
  const [isLoadingTaxes, setIsLoadingTaxes] = useState(true);
  const [gstType, setGstType] = useState<"inclusive" | "exclusive">("exclusive");
  const [discountType, setDiscountType] = useState<DiscountType>("amount");
  const [discountValue, setDiscountValue] = useState<number>(0);

  useEffect(() => {
    let active = true;
    setIsLoadingTaxes(true);
    mastersService
      .getOptions("taxes")
      .then((opts: MasterOptionItem[]) => {
        if (!active) return;
        const rawList = Array.isArray(opts) ? opts : [];
        const taxes: TaxOption[] = rawList
          .filter((t) => t.rate !== undefined && t.rate !== null)
          .map((t) => ({
            id: String(t.id || t.code),
            name: String(t.name || `GST ${t.rate}%`),
            rate: Number(t.rate),
          }));
        setTaxesList(taxes);
        if (taxes.length > 0) {
          const zeroTax = taxes.find((t) => Number(t.rate) === 0);
          const defaultTax = (rawList as Array<MasterOptionItem & { isDefault?: boolean }>).find(
            (t) => t.isDefault && t.rate !== undefined && t.rate !== null,
          );
          const preferredRate =
            zeroTax?.rate ?? (defaultTax ? Number(defaultTax.rate) : taxes[0].rate);
          setGstPercent(String(preferredRate));
        } else {
          setGstPercent("0");
        }
      })
      .catch((err) => {
        console.warn("Failed to load taxes via options API:", err);
        if (active) {
          setTaxesList([]);
          setGstPercent("0");
        }
      })
      .finally(() => {
        if (active) setIsLoadingTaxes(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // ────────────── PHASE 5: PAYMENT MODES & SPLIT PAYMENTS (Options API) ──────────────
  const [paymentModes, setPaymentModes] = useState<PaymentModeOption[]>([]);
  const [isLoadingPaymentModes, setIsLoadingPaymentModes] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState("");
  const activePaymentMethod =
    paymentMethod ||
    paymentModes.find((m) => m.name.toLowerCase().includes("cash"))?.name ||
    paymentModes[0]?.name ||
    "";
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [appliedPayments, setAppliedPayments] = useState<Array<{ method: string; amount: number }>>([]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30); // Default due date 30 days ahead
    return d.toISOString().split("T")[0];
  });

  useEffect(() => {
    let active = true;
    setIsLoadingPaymentModes(true);
    mastersService
      .getOptions("payment-modes")
      .catch(() =>
        mastersService.list("payment-modes", { limit: 100 }).then((r) => (r?.data || []) as MasterOptionItem[]),
      )
      .then((opts: MasterOptionItem[]) => {
        if (!active) return;
        const rawList = Array.isArray(opts) ? opts : [];
        const modes: PaymentModeOption[] = rawList
          .filter((m) => Boolean(m.name && String(m.name).trim()))
          .map((m) => ({
            id: String(m.id || m.code),
            name: String(m.name).trim(),
            code: String(m.code || ""),
          }));
        setPaymentModes(modes);
        if (modes.length > 0) {
          const cashMode = modes.find((m) =>
            m.name.toLowerCase().includes("cash"),
          );
          const defaultMode = (rawList as Array<MasterOptionItem & { isDefault?: boolean }>).find(
            (m) => m.isDefault,
          );
          setPaymentMethod(cashMode?.name || defaultMode?.name || modes[0].name);
        } else {
          setPaymentMethod("");
        }
      })
      .catch((err) => {
        console.warn("Failed to load payment modes via options API:", err);
        if (active) {
          setPaymentModes([]);
          setPaymentMethod("");
        }
      })
      .finally(() => {
        if (active) setIsLoadingPaymentModes(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const pendingPrefillProductRef = useRef<{ id?: string | null; name?: string | null } | null>(null);

  // ────────────── PREFILL FROM REDIRECTS (SessionStorage & URL) ──────────────
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const prefillCustId = urlParams.get("customerId") || sessionStorage.getItem("amc_prefill_customer_id");
      const prefillProdId = urlParams.get("customerProductId") || sessionStorage.getItem("amc_prefill_product_id");
      const prefillCustName = sessionStorage.getItem("amc_prefill_customer");
      const prefillProduct = sessionStorage.getItem("amc_prefill_product");
      const prefillVal = sessionStorage.getItem("amc_prefill_value");

      if (prefillProdId || prefillProduct) {
        pendingPrefillProductRef.current = { id: prefillProdId, name: prefillProduct };
      }

      const lookupQuery = prefillCustName || prefillCustId;
      if (lookupQuery) {
        if (prefillCustName) setCustomerSearch(prefillCustName);
        customerService
          .listCustomers({ search: lookupQuery, limit: 10 })
          .then((res) => {
            const found = res.data.find(
              (c) =>
                (prefillCustId && c.id === prefillCustId) ||
                (prefillCustName && c.name.toLowerCase() === prefillCustName.toLowerCase()),
            );
            if (found) {
              handleSelectCustomer(found);
            }
          })
          .catch(() => { });
      }

      if (prefillVal) setBasePrice(prefillVal);

      if (prefillCustId || prefillCustName) {
        sessionStorage.removeItem("amc_prefill_customer");
        sessionStorage.removeItem("amc_prefill_customer_id");
        sessionStorage.removeItem("amc_prefill_product");
        sessionStorage.removeItem("amc_prefill_product_id");
        sessionStorage.removeItem("amc_prefill_value");
        sessionStorage.removeItem("amc_prefill_plan");
        if (prefillCustName) {
          toast.info(`Pre-loaded details for ${prefillCustName}`);
        }
      }
    }
  }, []);

  useEffect(() => {
    const pending = pendingPrefillProductRef.current;
    if (!pending || customerProducts.length === 0) return;
    const matched =
      (pending.id && customerProducts.find((p) => p.id === pending.id)) ||
      (pending.name &&
        customerProducts.find(
          (p) => (p.productName || "").toLowerCase() === pending.name?.toLowerCase(),
        ));
    if (matched) {
      setSelectedProductId(matched.id);
      setSelectedProduct(matched);
      pendingPrefillProductRef.current = null;
    }
  }, [customerProducts]);

  // ────────────── BILLING & GST CALCULATIONS ──────────────
  const baseVal = parseFloat(basePrice) || 0;
  const discVal =
    discountType === "percent"
      ? Math.min(baseVal, (baseVal * Math.min(100, Math.max(0, discountValue))) / 100)
      : Math.min(baseVal, Math.max(0, discountValue));
  const taxableValue = Math.max(0, baseVal - discVal);
  const gstRate = parseFloat(gstPercent) || 0;

  let gstValue = 0;
  let grandTotal = 0;

  if (gstType === "exclusive") {
    gstValue = (taxableValue * gstRate) / 100;
    grandTotal = taxableValue + gstValue;
  } else {
    grandTotal = taxableValue;
    gstValue = gstRate > 0 ? grandTotal * (gstRate / (100 + gstRate)) : 0;
  }

  const appliedTotal = useMemo(
    () => appliedPayments.reduce((sum, p) => sum + p.amount, 0),
    [appliedPayments],
  );
  const parsedPaid =
    appliedPayments.length > 0
      ? appliedTotal
      : Math.max(0, Number(payAmount) || 0);
  const duePayment = Math.max(0, grandTotal - parsedPaid);

  const addPayment = () => {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }
    if (!activePaymentMethod) {
      toast.error("Please select a payment mode from Masters.");
      return;
    }
    setAppliedPayments((prev) => [...prev, { method: activePaymentMethod, amount: amt }]);
    setPayAmount("");
    toast.success(`₹${amt.toLocaleString("en-IN")} (${activePaymentMethod}) added.`);
  };

  const removePayment = (idx: number) => {
    setAppliedPayments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSetPaidFull = () => {
    const remaining = Math.max(0, grandTotal - appliedTotal);
    setPayAmount(remaining > 0 ? Number(remaining.toFixed(2)) : "");
  };

  const handleFillHalf = () => {
    const half = Math.max(0, grandTotal / 2);
    setPayAmount(half > 0 ? Number(half.toFixed(2)) : "");
  };

  // ────────────── CUSTOMER SELECTION HANDLER ──────────────
  const handleSelectCustomer = (c: CustomerApiItem) => {
    setSelectedCustomer(c);
    setSelectedCustomerId(c.id);
    setCustomerSearch(c.name);
    setCustomerPhone(c.phone || "");
    const formattedAddress = [c.address, c.city].filter(Boolean).join(", ");
    setCustomerAddress(formattedAddress || "—");
    setShowSuggestions(false);
    toast.success(`Selected customer: ${c.name}`);
  };

  // ────────────── PRODUCT SELECTION HANDLER ──────────────
  const handleSelectProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = customerProducts.find((p) => p.id === prodId) || null;
    setSelectedProduct(prod);
  };

  // ────────────── PLAN SELECTION HANDLER ──────────────
  const handleSelectPlan = (plan: AmcPlanOption) => {
    setSelectedPlanId(plan.id);
    setSelectedPlan(plan);
    setBasePrice(String(plan.price));
  };

  // State storage for generated Invoice view
  const [invoiceId, setInvoiceId] = useState("");
  const [generatedAmcRecord, setGeneratedAmcRecord] = useState<GeneratedAmcRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDueModalOpen, setIsDueModalOpen] = useState(false);

  // ────────────── PHASE 6: GENERATE AMC & MOVE TO INVOICE ──────────────
  const executeCreateAMC = async (dueDetails?: { dueDate?: string; dueNote?: string }) => {
    const effectiveDueDate = duePayment > 0 ? dueDetails?.dueDate || dueDate : null;
    const effectiveDueNote = duePayment > 0 ? dueDetails?.dueNote?.trim() || null : null;
    const effectivePayments =
      appliedPayments.length > 0
        ? appliedPayments
        : Number(payAmount) > 0 && activePaymentMethod
          ? [{ method: activePaymentMethod, amount: Number(payAmount) }]
          : [];
    const effectivePaymentSummary =
      effectivePayments.length > 1
        ? effectivePayments
          .map((p) => `${p.method} (₹${p.amount.toLocaleString("en-IN")})`)
          .join(" + ")
        : effectivePayments[0]?.method || activePaymentMethod || "";

    setIsSubmitting(true);
    try {
      // 1. Persist AMC Contract, Visits, Unified Invoice, Split Payments & Due Record atomically
      const createdBackendContract = await amcContractService.createContract({
        customerId: selectedCustomerId,
        customerProductId: selectedProduct!.id,
        amcPlanId: selectedPlan!.id,
        startDate,
        endDate,
        basePrice: taxableValue,
        taxAmount: gstValue,
        discountAmount: discVal,
        grandTotal,
        amountPaid: parsedPaid,
        balanceDue: duePayment,
        paymentMethod: effectivePaymentSummary,
        payments: effectivePayments.map((p) => ({
          paymentMode: p.method,
          amount: p.amount,
        })),
        dueDate: effectiveDueDate,
        dueNote: effectiveDueNote,
        nextServiceDate,
        invoiceCategory: eligibilityInfo.type === "renewal" ? "AMC Renewal" : "AMC Subscription",
        notes: `${selectedPlan!.name} Contract covering ${selectedProduct!.productName} (S/N: ${selectedProduct!.serialNumber || "N/A"})`,
        generateInvoice: true,
      });
      const backendContractNumber =
        createdBackendContract?.contractNumber || createdBackendContract?.amcContractId || "";
      const finalInvoiceId = createdBackendContract?.invoiceId || undefined;
      const finalInvoiceNumber =
        createdBackendContract?.invoiceNumber || createdBackendContract?.invoiceId || backendContractNumber;

      // 2. Prepare AMC Contract Record for immediate UI preview & cache sync
      const amcRecord: GeneratedAmcRecord = {
        id: backendContractNumber,
        customer: customerSearch,
        customerId: selectedCustomerId,
        product: selectedProduct!.productName,
        customerProductId: selectedProduct!.id,
        model: selectedProduct!.modelName || "",
        serial: selectedProduct!.serialNumber || "",
        plan: selectedPlan!.name,
        visits: `${selectedPlan!.visits} visits/year`,
        value: grandTotal,
        start: startDate,
        expiry: endDate,
        status: startDate > new Date().toISOString().split("T")[0] ? "Scheduled" : "Active",
        phone: customerPhone || "",
        address: customerAddress || "",
        days: Math.ceil((new Date(endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
        nextVisit: nextServiceDate,
        invoiceId: finalInvoiceId,
        invoiceNumber: finalInvoiceNumber,
        amountPaid: parsedPaid,
        balanceDue: duePayment,
        paymentMethod: effectivePaymentSummary,
        dueDate: effectiveDueDate,
      };

      setInvoiceId(finalInvoiceNumber);
      setGeneratedAmcRecord(amcRecord);

      // 3. Save to AMC contracts list in localStorage so /amc and Customer Detail reflect it immediately
      if (typeof window !== "undefined") {
        const currentRaw = localStorage.getItem("amc_plans_list");
        const currentList = (currentRaw ? JSON.parse(currentRaw) : []) as Array<{ id?: string }>;
        const updatedList = [amcRecord, ...currentList.filter((a) => a.id !== backendContractNumber)];
        localStorage.setItem("amc_plans_list", JSON.stringify(updatedList));

        // 4. Update Customer Profile Activity Timeline
        const timelineRaw = localStorage.getItem(`timeline_${selectedCustomerId}`);
        const timelineList = timelineRaw ? JSON.parse(timelineRaw) : [];
        const newTimeline = {
          iconName: "Receipt",
          tone: "success",
          title: "AMC Agreement Created",
          desc: `Created AMC Plan ${backendContractNumber} covered under Invoice ${finalInvoiceNumber} for ₹${grandTotal.toLocaleString("en-IN")}`,
          time: "Just now",
        };
        timelineList.unshift(newTimeline);
        localStorage.setItem(`timeline_${selectedCustomerId}`, JSON.stringify(timelineList));
      }

      toast.success(`Successfully registered AMC contract ${backendContractNumber}!`);
      setActiveStep(2); // Transition to printable invoice preview
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to register AMC: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const salesOrderForPreview = useMemo<SalesOrderDetailDto | null>(() => {
    if (!generatedAmcRecord) return null;
    const orderDateSec = generatedAmcRecord.start
      ? Math.floor(new Date(generatedAmcRecord.start).getTime() / 1000)
      : Math.floor(Date.now() / 1000);
    const safeDateSec = isNaN(orderDateSec) ? Math.floor(Date.now() / 1000) : orderDateSec;
    const taxableBase =
      gstType === "inclusive" ? Math.max(0, grandTotal - gstValue) : taxableValue;

    return {
      id: generatedAmcRecord.invoiceId || generatedAmcRecord.invoiceNumber || generatedAmcRecord.id,
      code: generatedAmcRecord.invoiceNumber || generatedAmcRecord.id,
      customerId: generatedAmcRecord.customerId,
      customerName: generatedAmcRecord.customer,
      customerPhone: generatedAmcRecord.phone || null,
      customerEmail: null,
      customerAddress: generatedAmcRecord.address || null,
      customerGstin: null,
      orderDate: safeDateSec,
      taxableAmount: taxableBase,
      taxAmount: gstValue,
      otherCharges: 0,
      grandTotal,
      amountPaid: parsedPaid,
      balanceDue: duePayment,
      grossAmount: baseVal,
      discountAmount: discVal,
      cgstAmount: Math.round((gstValue / 2) * 100) / 100,
      sgstAmount: Math.round((gstValue / 2) * 100) / 100,
      status: "Completed" as SalesOrderStatus,
      completedAt: duePayment <= 0 ? safeDateSec : null,
      itemsCount: 1,
      createdAt: safeDateSec,
      items: [
        {
          itemType: "service",
          itemName: `${generatedAmcRecord.plan} — ${generatedAmcRecord.product}${generatedAmcRecord.serial ? ` (S/N: ${generatedAmcRecord.serial})` : ""} (${generatedAmcRecord.id})`,
          sku: generatedAmcRecord.id,
          hsn: "9987",
          quantity: 1,
          unitPrice: taxableBase,
          unitMrp: baseVal,
          discountAmount: discVal,
          gstRate,
          taxableAmount: taxableBase,
          taxAmount: gstValue,
          lineTotal: grandTotal,
        },
      ],
      notes: `Annual Maintenance Contract: ${generatedAmcRecord.id} (${generatedAmcRecord.visits}) · Validity: ${generatedAmcRecord.start} to ${generatedAmcRecord.expiry} · Payment: ${generatedAmcRecord.paymentMethod}${generatedAmcRecord.dueDate && duePayment > 0 ? ` · Due Date: ${generatedAmcRecord.dueDate}` : ""}`,
    };
  }, [generatedAmcRecord, gstType, grandTotal, gstValue, taxableValue, parsedPaid, duePayment, baseVal, discVal, gstRate]);

  const handleDownloadPdf = async () => {
    if (!salesOrderForPreview) return;
    setIsDownloadingPdf(true);
    try {
      await downloadDocumentPdf({
        documentType: "sales_invoice",
        documentId: salesOrderForPreview.id,
        documentNumber: salesOrderForPreview.code || salesOrderForPreview.id,
        templateName: branding.salesTemplateName || branding.selectedTemplateName,
        templateVersion: branding.selectedTemplateVersion,
        posWidth: branding.posPaperWidth || "80mm",
      });
      toast.success("Invoice PDF downloaded.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "PDF generation failed";
      toast.error(`${msg}. Opening browser print dialog instead.`);
      printDocumentA4(salesOrderForPreview.code || "AMC-Invoice");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleCreateAMC = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCustomerId || !customerSearch.trim()) {
      toast.error("Please select a registered customer from the search dropdown.");
      return;
    }
    if (!selectedProduct) {
      toast.error("Please select a customer product covered under this AMC.");
      return;
    }
    if (!selectedPlan) {
      toast.error("Please select an AMC plan tier.");
      return;
    }
    const isUuidPlan = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedPlan.id);
    if (!isUuidPlan) {
      toast.error("Selected AMC Plan is missing a valid database ID. Please create an AMC Plan in Masters first.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextServiceDate)) {
      toast.error("Please select a valid Next Service Date for this AMC plan.");
      return;
    }
    if (appliedPayments.length === 0 && Number(payAmount) > 0 && !activePaymentMethod) {
      toast.error("Please select a payment mode from Masters.");
      return;
    }

    if (duePayment > 0) {
      setIsDueModalOpen(true);
      return;
    }

    void executeCreateAMC();
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          {activeStep === 2 ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
              onClick={() => setActiveStep(1)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : (
            <BackButton fallbackTo="/amc" />
          )}
          <span className="font-bold tracking-tight">
            {activeStep === 1 ? "Configure New AMC Plan" : "AMC Service Invoice"}
          </span>
        </div>
      }
    >
      {/* Print-only CSS styling rules */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          main, .no-print, header, nav, footer, sidebar, .app-header {
            display: none !important;
          }
          .print-area {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 24px !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      <div className="space-y-5 pb-28">
        {/* STEP 1: AMC CONFIGURATION FORM (Full-width top sections + 2-column bottom Payment/Breakdown matching NewBillingPage) */}
        {activeStep === 1 && (
          <form onSubmit={handleCreateAMC} className="space-y-5 no-print">
            {/* Section 1: Customer Details Selection */}
              <SectionCard
                icon={User}
                title="1. Customer Details Selection"
                accentClass="bg-primary/5 text-primary"
              >
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2 relative">

                    {/* Suggestion Dropdown Field */}
                    <div className="space-y-1.5 relative">
                      <label className="text-xs font-semibold text-foreground/70 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          Customer Name <span className="text-destructive font-bold">*</span>
                        </span>
                        {selectedCustomer && (
                          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Selected
                          </span>
                        )}
                      </label>
                    <div className="relative">
                      <Input
                        placeholder="Search existing customer by name, phone or code…"
                        value={customerSearch}
                        onChange={(e) => {
                          setCustomerSearch(e.target.value);
                          if (selectedCustomer && selectedCustomer.name !== e.target.value) {
                            setSelectedCustomer(null);
                            setSelectedCustomerId("");
                            setSelectedProduct(null);
                            setSelectedProductId("");
                          }
                          setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => {
                          setTimeout(() => setShowSuggestions(false), 200);
                        }}
                        className="h-10 pr-9 bg-background text-xs font-medium"
                        required
                      />
                      <div className="absolute right-3 top-3 text-muted-foreground pointer-events-none">
                        {isSearchingCustomers ? (
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        ) : (
                          <Search className="h-4 w-4" />
                        )}
                      </div>
                    </div>

                      {/* Autocomplete Box with only registered customers */}
                      {showSuggestions && customerList.length > 0 && (
                        <div className="absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-background border border-border/80 rounded-lg shadow-lg z-50 py-1 divide-y divide-border/40">
                          {customerList.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectCustomer(c);
                              }}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-muted/60 transition-colors flex justify-between items-center cursor-pointer"
                            >
                              <div>
                                <span className="font-semibold text-foreground block">{c.name}</span>
                                <span className="text-[11px] text-muted-foreground">
                                  {c.phone ? `Phone: ${c.phone}` : "No phone registered"}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded shrink-0">
                                {c.code || c.customerSegment || "Customer"}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Customer Phone */}
                    <Field label="Customer Contact Phone">
                      <div className="relative">
                        <Input
                          placeholder="Auto-populated on customer selection"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="h-10 pl-8 text-xs font-medium bg-background"
                        />
                        <Phone className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                      </div>
                    </Field>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                  {/* Customer Code / ID */}
                  <Field label="Customer Code">
                    <Input
                      disabled
                      value={selectedCustomer?.code || (selectedCustomerId ? "Registered Customer" : "Not selected (Pick a customer above)")}
                      className="bg-muted text-muted-foreground h-10 text-xs font-semibold"
                    />
                  </Field>

                  {/* Customer Address */}
                  <Field label="Billing Address Details">
                    <div className="relative">
                      <Input
                        placeholder="Auto-populated billing address"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="h-10 pl-8 text-xs font-medium bg-background"
                      />
                      <MapPin className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                </div>
              </div>
            </SectionCard>

            {/* Section 2: Product Coverage Selection */}
            <SectionCard
              icon={Package}
              title="2. Product Coverage Selection"
              accentClass="bg-primary/5 text-primary"
              rightAction={
                selectedCustomerId && (
                  <Badge variant="outline" className="text-[10px] font-semibold bg-white text-primary">
                    {customerProducts.length} Product(s) Found
                  </Badge>
                )
              }
            >
              <div className="space-y-4">
                {!selectedCustomerId ? (
                  <div className="bg-muted/40 border border-border/60 rounded-lg p-4 text-center text-xs text-muted-foreground">
                    <p className="font-semibold text-foreground/80">Please select a registered customer in Section 1 first.</p>
                    <p className="text-[11px] mt-0.5">Their purchased equipment and warranty history will load automatically.</p>
                  </div>
                ) : (
                    <>
                      <Field label="Select covered product for AMC *" required>
                        {isLoadingProducts ? (
                          <div className="flex items-center gap-2 h-10 px-3 border rounded-md text-xs text-muted-foreground bg-muted">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span>Loading customer products...</span>
                          </div>
                        ) : customerProducts.length > 0 ? (
                          <Select
                            value={selectedProductId || undefined}
                            onValueChange={(val) => handleSelectProduct(val)}
                          >
                            <SelectTrigger className="h-10 w-full text-xs font-medium bg-background">
                              <SelectValue placeholder="-- Choose registered product --" />
                            </SelectTrigger>
                            <SelectContent>
                              {customerProducts.map((p) => {
                                const warInfo = p.warrantyEndDate ? `Warranty ends: ${p.warrantyEndDate}` : "No Warranty";
                                const snInfo = p.serialNumber ? ` | SN: ${p.serialNumber}` : "";
                                const modelInfo = p.modelName ? ` (${p.modelName})` : "";
                                return (
                                  <SelectItem key={p.id} value={p.id}>
                                    {p.productName}{modelInfo}{snInfo} — [{warInfo}]
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="p-3 border border-amber-200 bg-amber-50 rounded-lg text-xs text-amber-800">
                            No registered products found for this customer. Please register equipment in the Customer Profile first.
                          </div>
                        )}
                      </Field>

                      {/* Smart Eligibility & Start Date Notice Banner */}
                      {selectedProduct && (
                        <div
                          className={cn(
                            "rounded-lg border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-all",
                            eligibilityInfo.type === "warranty"
                              ? "bg-amber-50/70 border-amber-200 text-amber-900"
                              : eligibilityInfo.type === "renewal"
                                ? "bg-blue-50/70 border-blue-200 text-blue-900"
                                : "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                          )}
                        >
                          <div className="flex items-start gap-2">
                            {eligibilityInfo.type === "warranty" ? (
                              <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            ) : eligibilityInfo.type === "renewal" ? (
                              <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                            ) : (
                              <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <span className="font-semibold block">AMC Eligibility & Start Date Resolution</span>
                              <span className="text-[11px] leading-relaxed">{eligibilityInfo.reason}</span>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                              Calculated Start
                            </span>
                            <span className="font-semibold text-sm text-foreground tabular-nums">
                              {eligibilityInfo.startDate}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </SectionCard>

              {/* Section 3: AMC Plan Tier Specifications */}
              <SectionCard
                icon={Calendar}
                title="3. AMC Plan Tier Specifications"
                accentClass="bg-primary/5 text-primary"
              >
                <div className="space-y-4">
                  {isLoadingPlans ? (
                    <div className="py-6 flex justify-center items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>Loading available AMC master plans...</span>
                    </div>
                  ) : masterPlans.length === 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
                      <div>
                        <span className="font-semibold block">No active AMC Plans configured in Masters</span>
                        <span className="text-[11px] text-amber-800">
                          Please create at least one AMC Plan in Masters before generating an AMC contract.
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => router.navigate({ to: "/masters" })}
                        className="h-8 text-xs font-semibold border-amber-300 bg-white hover:bg-amber-100 text-amber-900 shrink-0 cursor-pointer"
                      >
                        Open Masters
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                      {masterPlans.map((plan) => (
                        <div
                          key={plan.id}
                          onClick={() => handleSelectPlan(plan)}
                          className={cn(
                            "border rounded-xl p-3.5 cursor-pointer transition-all flex flex-col justify-between h-32 hover:shadow-sm",
                            selectedPlanId === plan.id
                              ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                              : "border-border/70 bg-card hover:bg-muted/40"
                          )}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs uppercase text-muted-foreground tracking-wider">
                                {plan.name}
                              </span>
                              {selectedPlanId === plan.id && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground leading-snug mt-1 line-clamp-2">
                              {plan.description}
                            </div>
                          </div>
                          <div className="flex justify-between items-baseline mt-2 pt-2 border-t border-border/40">
                            <span className="text-[11px] font-semibold text-foreground">
                              {plan.visits} visits/yr
                            </span>
                            <span className="text-xs font-extrabold text-primary tabular-nums">
                              ₹{plan.price.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                {/* Date & Pricing Details (including Discount right where Base Price is entered) */}
                <div className="grid gap-4 md:grid-cols-2 pt-2">
                  <Field label="Contract Start Date">
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 text-xs font-medium bg-background"
                      required
                    />
                  </Field>

                  <Field label="Contract Expiry Date">
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-10 text-xs font-medium bg-background"
                      required
                    />
                  </Field>
                </div>

                <div className="grid gap-4 md:grid-cols-2 items-start">
                  <Field label="AMC Plan Base Price (₹)">
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="Enter base price"
                        value={basePrice}
                        onChange={(e) => setBasePrice(e.target.value)}
                        className="h-10 pl-8 text-xs font-semibold text-primary bg-background tabular-nums"
                        required
                      />
                      <IndianRupee className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>

                  <DiscountInput
                    variant="compact"
                    size="md"
                    label="Discount"
                    type={discountType}
                    value={discountValue}
                    onTypeChange={setDiscountType}
                    onValueChange={setDiscountValue}
                    savedAmount={discVal}
                    maxAmount={baseVal}
                  />
                </div>

                <div className="pt-2 border-t border-border/50">
                  <NextServiceDateSelector
                    value={nextServiceDate}
                    onChange={setNextServiceDate}
                    anchorDate={startDate}
                    label="Next Service Date"
                    required
                    helperText="Required: choose a quick duration or pick an exact initial Next Service Date for this AMC."
                  />
                </div>
              </div>
            </SectionCard>

            {/* SECTION 4: Payment Processing + Final Bill Breakdown (2-column split matching NewBillingPage) */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
              {/* LEFT COLUMN: Payment Processing */}
              <div className="lg:col-span-3">
                <SectionCard
                  icon={CreditCard}
                  title="4. Payment Processing"
                  accentClass="bg-blue-500/5 text-blue-700"
                >
                  <div className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Select Payment Method */}
                      <Field label="Select Method">
                        <Select
                          value={activePaymentMethod}
                          onValueChange={setPaymentMethod}
                          disabled={isLoadingPaymentModes || paymentModes.length === 0}
                        >
                          <SelectTrigger className="h-10 text-xs font-medium bg-background">
                            <SelectValue
                              placeholder={
                                isLoadingPaymentModes
                                  ? "Loading payment modes..."
                                  : paymentModes.length === 0
                                    ? "No payment modes in Masters"
                                    : "Select payment mode..."
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {paymentModes.map((m) => (
                              <SelectItem key={m.id} value={m.name}>
                                {m.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>

                      {/* Amount to Apply */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-semibold text-foreground/80">
                            Amount to Apply
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleFillHalf}
                              className="text-[11px] text-muted-foreground font-semibold hover:text-primary hover:underline cursor-pointer"
                            >
                              50% Half
                            </button>
                            <span className="text-muted-foreground/40 text-[10px]">|</span>
                            <button
                              type="button"
                              onClick={handleSetPaidFull}
                              className="text-[11px] text-primary font-semibold hover:underline cursor-pointer"
                            >
                              Fill Remaining
                            </button>
                          </div>
                        </div>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-medium">₹</span>
                          <Input
                            type="number"
                            min={0}
                            step="any"
                            placeholder="0.00"
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value === "" ? "" : Number(e.target.value))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addPayment();
                              }
                            }}
                            className="h-10 pl-6 text-sm font-medium bg-background tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Split Payment Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Button
                          type="button"
                          onClick={addPayment}
                          className="gap-2 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white font-semibold px-6 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                          Add Payment
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setAppliedPayments([]);
                            setPayAmount("");
                          }}
                          className="gap-2 cursor-pointer border-border/70"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Reset Payment
                        </Button>
                      </div>

                      {/* Live Payment Status Pill */}
                      <div
                        className={cn(
                          "h-9 flex items-center gap-3 px-3 border rounded-lg text-xs font-semibold",
                          duePayment > 0
                            ? "bg-red-50 text-destructive border-red-200 dark:bg-red-950/40 dark:border-red-900"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900"
                        )}
                      >
                        <span className="tabular-nums">
                          {duePayment > 0
                            ? `₹${duePayment.toLocaleString("en-IN", { minimumFractionDigits: 2 })} Due`
                            : "Fully Paid"}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] uppercase font-semibold text-white px-1.5 py-0.5 rounded shrink-0",
                            duePayment > 0 ? "bg-destructive" : "bg-emerald-600"
                          )}
                        >
                          {duePayment > 0 ? "Due Pending" : "Cleared"}
                        </span>
                      </div>
                    </div>

                    {/* Applied Split Payments List (e.g. Cash + UPI) */}
                    {appliedPayments.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">
                          Applied Payments ({appliedPayments.length}):
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {appliedPayments.map((p, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-1.5 bg-muted/60 border border-border/60 rounded-lg px-3 py-1.5 text-xs font-semibold"
                            >
                              <span className="tabular-nums">₹{p.amount.toLocaleString("en-IN")}</span>
                              <span className="text-muted-foreground">· {p.method}</span>
                              <button
                                type="button"
                                onClick={() => removePayment(i)}
                                className="ml-1 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                                aria-label="Remove payment"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </SectionCard>
              </div>

              {/* RIGHT COLUMN: Final Bill Breakdown (matches NewBillingPage) */}
              <div className="lg:col-span-2 space-y-4">
                <SectionCard
                icon={Percent}
                title="Final Bill Breakdown"
                accentClass="bg-primary/5 text-primary"
                rightAction={
                  <div className="inline-flex rounded-lg border border-input p-0.5 bg-background/80 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setGstType("inclusive")}
                      className={cn(
                        "px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-all",
                        gstType === "inclusive"
                          ? "bg-[#1a2744] text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Include
                    </button>
                    <button
                      type="button"
                      onClick={() => setGstType("exclusive")}
                      className={cn(
                        "px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-all",
                        gstType === "exclusive"
                          ? "bg-[#1a2744] text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Exclude
                    </button>
                  </div>
                }
              >
                <div className="space-y-4">
                  <Field label="GST Slab (%)">
                    <Select
                      value={taxesList.length > 0 ? gstPercent : undefined}
                      onValueChange={setGstPercent}
                      disabled={isLoadingTaxes || taxesList.length === 0}
                    >
                      <SelectTrigger className="h-10 w-full text-xs font-medium bg-background">
                        <SelectValue
                          placeholder={
                            isLoadingTaxes
                              ? "Loading GST slabs..."
                              : taxesList.length === 0
                                ? "No GST slabs in Masters"
                                : "Select GST slab..."
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {taxesList.map((t) => (
                          <SelectItem key={t.id} value={String(t.rate)}>
                            {t.name} ({t.rate}%)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <div className="space-y-2.5 pt-2 border-t border-border/50 text-xs font-semibold">
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Base AMC Value</span>
                      <span className="text-foreground tabular-nums">₹{baseVal.toLocaleString("en-IN")}</span>
                    </div>
                    {discVal > 0 && (
                      <div className="flex justify-between items-center text-destructive">
                        <span>
                          Discount {discountType === "percent" ? `(${discountValue}%)` : ""}
                        </span>
                        <span className="tabular-nums">-₹{discVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-muted-foreground pt-2 border-t border-border/40">
                      <span>{gstType === "inclusive" ? "Taxable Base (Excl. GST)" : "Taxable Subtotal"}</span>
                      <span className="text-foreground tabular-nums">
                        ₹{(gstType === "inclusive" ? Math.max(0, grandTotal - gstValue) : taxableValue).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>
                        {gstType === "inclusive" ? `Total GST (${gstPercent}% Incl.)` : `Calculated GST (${gstPercent}%)`}
                      </span>
                      <span className={cn("tabular-nums", gstType === "inclusive" ? "text-foreground" : "text-primary")}>
                        {gstType === "exclusive" && gstValue > 0 ? "+" : ""}₹{gstValue.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-extrabold pt-3 border-t border-border/80 text-foreground">
                      <span>Grand Total</span>
                      <span className="text-primary text-base font-black tabular-nums">
                        ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-muted-foreground pt-1">
                      <span>Amount Paid</span>
                      <span className="text-emerald-600 font-semibold tabular-nums">
                        ₹{parsedPaid.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-muted-foreground border-b border-border/60 pb-3">
                      <span>Balance Due</span>
                      <span className={cn("tabular-nums", duePayment > 0 ? "text-destructive font-bold" : "text-muted-foreground")}>
                        ₹{duePayment.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="h-11 w-full text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating AMC Contract...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          Generate AMC &amp; Move to Invoice
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.navigate({ to: "/amc" })}
                      className="h-10 w-full text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                  </div>
                </div>
              </SectionCard>
              </div>
            </div>
          </form>
        )}

        {/* STEP 2: GENERATED SALES INVOICE PREVIEW VIEW (matches InvoiceDetailPage) */}
        {activeStep === 2 && generatedAmcRecord && salesOrderForPreview && (
          <div className="flex flex-col gap-6 max-w-4xl mx-auto px-2 sm:px-4 py-3 invoice-page-container">
            {/* Top Navigation & Action Bar matching View Sales Invoice header */}
            <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/20 backdrop-blur-sm p-4 rounded-2xl border shadow-sm no-print">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setActiveStep(1)}
                  className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
                  title="Back to AMC Configuration"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-black tracking-tight text-foreground">View Sales Invoice</h1>
                    <StatusBadge tone={duePayment <= 0 ? "success" : parsedPaid > 0 ? "warning" : "info"}>
                      {duePayment <= 0 ? "Paid" : parsedPaid > 0 ? "Partially Paid" : "Pending"}
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Manage GST tax invoice details, line items and billing terms.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDownloadingPdf}
                  onClick={() => void handleDownloadPdf()}
                  className="gap-1.5 cursor-pointer text-xs font-semibold"
                  title="Download A4 PDF"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {isDownloadingPdf ? "Generating..." : "Download PDF"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => printDocumentA4(salesOrderForPreview.code || "AMC-Invoice")}
                  className="gap-1.5 cursor-pointer text-xs font-semibold"
                  title="Print A4 Document"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    router.navigate({
                      to: "/billing/$id",
                      params: {
                        id:
                          generatedAmcRecord.invoiceNumber ||
                          generatedAmcRecord.invoiceId ||
                          generatedAmcRecord.id,
                      },
                    })
                  }
                  className="gap-1.5 cursor-pointer text-xs font-semibold"
                >
                  <Receipt className="h-4 w-4" />
                  Open in Sales Invoices
                </Button>
                <Button
                  size="sm"
                  onClick={() => router.navigate({ to: "/amc" })}
                  className="gap-1.5 cursor-pointer text-xs font-semibold bg-primary text-primary-foreground shadow-sm"
                >
                  Done &amp; Exit
                </Button>
              </div>
            </div>

            {/* Organization's Configured Sales Invoice Template */}
            <SalesInvoiceDocumentCard order={salesOrderForPreview} branding={branding} />
          </div>
        )}
      </div>

      <BalanceDueModal
        open={isDueModalOpen}
        onOpenChange={setIsDueModalOpen}
        totalAmount={grandTotal}
        totalPaid={parsedPaid}
        balanceDue={duePayment}
        initialDate={dueDate}
        isSubmitting={isSubmitting}
        confirmLabel="Generate AMC & Move to Invoice"
        onConfirm={({ repaymentDate, notes: dueNote }: BalanceDueConfirmData) => {
          setDueDate(repaymentDate);
          setIsDueModalOpen(false);
          void executeCreateAMC({
            dueDate: repaymentDate,
            dueNote,
          });
        }}
      />
    </AppShell>
  );
}
