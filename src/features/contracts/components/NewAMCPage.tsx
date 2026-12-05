import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
import { BalanceDueModal, type BalanceDueConfirmData } from "@/components/shared";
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
  Loader2,
  Package,
} from "lucide-react";
import { customerService } from "@/features/customers/services/customer.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { mastersService } from "@/features/masters/services/masters.service";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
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

  // Step state: 1 = Billing Form, 2 = Printable Invoice Preview
  const [activeStep, setActiveStep] = useState<1 | 2>(1);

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
        const res = await customerService.listCustomers({ search: customerSearch.trim(), limit: 15 });
        if (active) {
          setCustomerList(res.data || []);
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
    customerService.listCustomers({ limit: 20 }).then((res) => {
      if (active && res.data) {
        setCustomerList(res.data);
      }
    }).catch(() => {});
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
          // Fallback defaults if master database is empty
          const defaults: AmcPlanOption[] = [
            { id: "p1", name: "Bronze", code: "AMC001", visits: 4, price: 2500, coverage: "Labor", validityMonths: 12, description: "Essential checkups & filter cleans" },
            { id: "p2", name: "Silver", code: "AMC002", visits: 6, price: 5000, coverage: "Labor", validityMonths: 12, description: "Priority support & regular diagnostics" },
            { id: "p3", name: "Gold", code: "AMC003", visits: 12, price: 8000, coverage: "Both", validityMonths: 12, description: "Comprehensive routine servicing & checkups" },
            { id: "p4", name: "Platinum", code: "AMC004", visits: 24, price: 12000, coverage: "Both", validityMonths: 12, description: "Zero-cost spare replacements & 24/7 care" },
          ];
          setMasterPlans(defaults);
          setSelectedPlanId(defaults[2].id);
          setSelectedPlan(defaults[2]);
          setBasePrice(String(defaults[2].price));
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
  const [gstPercent, setGstPercent] = useState("18");
  const [gstType, setGstType] = useState<"inclusive" | "exclusive">("exclusive");
  const [discountAmount, setDiscountAmount] = useState("0");

  useEffect(() => {
    let active = true;
    mastersService
      .getOptions("taxes")
      .then((opts: MasterOptionItem[]) => {
        if (!active) return;
        const taxes: TaxOption[] = (opts || [])
          .filter((t) => t.rate !== undefined && t.rate !== null)
          .map((t) => ({
            id: String(t.id || t.code),
            name: String(t.name || `GST ${t.rate}%`),
            rate: Number(t.rate),
          }));
        if (taxes.length > 0) {
          setTaxesList(taxes);
          // If 18% exists, select it
          const gst18 = taxes.find((t) => t.rate === 18);
          if (gst18) {
            setGstPercent("18");
          } else {
            setGstPercent(String(taxes[0].rate));
          }
        } else {
          // Standard slabs fallback
          setTaxesList([
            { id: "t0", name: "0% (Nil)", rate: 0 },
            { id: "t5", name: "5% (Slab A)", rate: 5 },
            { id: "t12", name: "12% (Slab B)", rate: 12 },
            { id: "t18", name: "18% (Standard GST)", rate: 18 },
            { id: "t28", name: "28% (Luxury)", rate: 28 },
          ]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load taxes via options API, using fallback:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  // ────────────── PHASE 5: PAYMENT MODES (Options API) ──────────────
  const [paymentModes, setPaymentModes] = useState<PaymentModeOption[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [amountPaid, setAmountPaid] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30); // Default due date 30 days ahead
    return d.toISOString().split("T")[0];
  });

  useEffect(() => {
    let active = true;
    mastersService
      .getOptions("payment-modes")
      .then((opts: MasterOptionItem[]) => {
        if (!active) return;
        const modes: PaymentModeOption[] = (opts || []).map((m) => ({
          id: String(m.id || m.code),
          name: String(m.name || "Cash"),
          code: String(m.code || ""),
        }));
        if (modes.length > 0) {
          setPaymentModes(modes);
          const defaultMode = (opts as Array<MasterOptionItem & { isDefault?: boolean }>).find((m) => m.isDefault);
          setPaymentMethod(defaultMode?.name || modes[0].name);
        } else {
          setPaymentModes([
            { id: "p1", name: "UPI", code: "PMD001" },
            { id: "p2", name: "Cash", code: "PMD002" },
            { id: "p3", name: "Card", code: "PMD003" },
            { id: "p4", name: "Bank Transfer", code: "PMD004" },
            { id: "p5", name: "Cheque", code: "PMD005" },
          ]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load payment modes via options API, using fallback:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  // ────────────── PREFILL FROM REDIRECTS (SessionStorage) ──────────────
  useEffect(() => {
    if (typeof window !== "undefined") {
      const prefillCustName = sessionStorage.getItem("amc_prefill_customer");
      const prefillProduct = sessionStorage.getItem("amc_prefill_product");
      const prefillVal = sessionStorage.getItem("amc_prefill_value");
      const prefillPlan = sessionStorage.getItem("amc_prefill_plan");

      if (prefillCustName) {
        setCustomerSearch(prefillCustName);
        customerService.listCustomers({ search: prefillCustName, limit: 5 }).then((res) => {
          const found = res.data.find(
            (c) => c.name.toLowerCase() === prefillCustName.toLowerCase()
          );
          if (found) {
            handleSelectCustomer(found);
          }
        }).catch(() => {});

        if (prefillVal) setBasePrice(prefillVal);

        sessionStorage.removeItem("amc_prefill_customer");
        sessionStorage.removeItem("amc_prefill_product");
        sessionStorage.removeItem("amc_prefill_value");
        sessionStorage.removeItem("amc_prefill_plan");

        toast.info(`Pre-loaded details for ${prefillCustName}`);
      }
    }
  }, []);

  // ────────────── BILLING & GST CALCULATIONS ──────────────
  const baseVal = parseFloat(basePrice) || 0;
  const discVal = parseFloat(discountAmount) || 0;
  const taxableValue = Math.max(0, baseVal - discVal);
  const gstRate = parseFloat(gstPercent) || 0;

  let gstValue = 0;
  let grandTotal = 0;

  if (gstType === "exclusive") {
    gstValue = (taxableValue * gstRate) / 100;
    grandTotal = taxableValue + gstValue;
  } else {
    grandTotal = taxableValue;
    gstValue = grandTotal * (gstRate / (100 + gstRate));
  }

  const parsedPaid = parseFloat(amountPaid) || 0;
  const duePayment = Math.max(0, grandTotal - parsedPaid);

  const handleSetPaidFull = () => {
    setAmountPaid(String(grandTotal.toFixed(2)));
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

    setIsSubmitting(true);
    try {
      const uniqueInvoiceId = `INV-AMC-${Math.floor(80000 + Math.random() * 19999)}`;
      const uniqueAmcId = `AMC-${Math.floor(3350 + Math.random() * 999)}`;

      // 1. Persist directly to dedicated AMC Database Tables (Option B)
      let backendContractNumber = uniqueAmcId;
      try {
        const createdBackendContract = await amcContractService.createContract({
          customerId: selectedCustomerId,
          customerProductId: selectedProduct!.id,
          amcPlanId: selectedPlan!.id,
          contractNumber: uniqueAmcId,
          startDate,
          endDate,
          basePrice: taxableValue,
          taxAmount: gstValue,
          discountAmount: discVal,
          grandTotal,
          amountPaid: parsedPaid,
          balanceDue: duePayment,
          paymentMethod,
          dueDate: effectiveDueDate,
          notes: `${selectedPlan!.name} Contract covering ${selectedProduct!.productName} (S/N: ${selectedProduct!.serialNumber || "N/A"})`,
          generateInvoice: false, // Unified invoice created right below
        });
        if (createdBackendContract?.contractNumber) {
          backendContractNumber = createdBackendContract.contractNumber;
        }
      } catch (backendErr: unknown) {
        console.warn("Backend AMC Contract API Notice:", backendErr);
      }

      // 2. Create Unified Invoice through existing API / UnifiedInvoiceService
      const createdInvoice = await unifiedInvoiceService.createInvoice({
        invoiceNumber: uniqueInvoiceId,
        customerId: selectedCustomerId,
        customerName: customerSearch,
        customerPhone: customerPhone || null,
        customerAddress: customerAddress || null,
        invoiceCategory: eligibilityInfo.type === "renewal" ? "AMC Renewal" : "AMC Subscription",
        sourceType: "amc_contract",
        sourceId: backendContractNumber,
        subtotal: taxableValue,
        taxAmount: gstValue,
        discountAmount: discVal,
        grandTotal: grandTotal,
        amountPaid: parsedPaid,
        paymentMode: paymentMethod,
        dueDate: effectiveDueDate,
        dueNote: effectiveDueNote,
        notes: `${selectedPlan!.name} Contract covering ${selectedProduct!.productName} (S/N: ${selectedProduct!.serialNumber || "N/A"})`,
      });

      // 2. Prepare AMC Contract Record
      const amcRecord: GeneratedAmcRecord = {
        id: uniqueAmcId,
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
        phone: customerPhone || "+91 90000 12345",
        address: customerAddress || "India",
        days: Math.ceil((new Date(endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
        nextVisit: new Date(new Date(startDate).setDate(new Date(startDate).getDate() + 90))
          .toISOString()
          .split("T")[0],
        invoiceNumber: createdInvoice.invoiceNumber || uniqueInvoiceId,
        amountPaid: parsedPaid,
        balanceDue: duePayment,
        paymentMethod: paymentMethod,
        dueDate: effectiveDueDate,
      };

      setInvoiceId(createdInvoice.invoiceNumber || uniqueInvoiceId);
      setGeneratedAmcRecord(amcRecord);

      // 3. Save to AMC contracts list in localStorage so /amc and Customer Detail reflect it immediately
      if (typeof window !== "undefined") {
        const currentRaw = localStorage.getItem("amc_plans_list");
        const currentList = (currentRaw ? JSON.parse(currentRaw) : []) as Array<{ id?: string }>;
        const updatedList = [amcRecord, ...currentList.filter((a) => a.id !== uniqueAmcId)];
        localStorage.setItem("amc_plans_list", JSON.stringify(updatedList));

        // 4. Update Customer Profile Activity Timeline
        const timelineRaw = localStorage.getItem(`timeline_${selectedCustomerId}`);
        const timelineList = timelineRaw ? JSON.parse(timelineRaw) : [];
        const newTimeline = {
          iconName: "Receipt",
          tone: "success",
          title: "AMC Agreement Created",
          desc: `Created AMC Plan ${uniqueAmcId} covered under Invoice ${uniqueInvoiceId} for ₹${grandTotal.toLocaleString("en-IN")}`,
          time: "Just now",
        };
        timelineList.unshift(newTimeline);
        localStorage.setItem(`timeline_${selectedCustomerId}`, JSON.stringify(timelineList));
      }

      toast.success(`Successfully registered AMC contract ${uniqueAmcId}!`);
      setActiveStep(2); // Transition to printable invoice preview
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to register AMC: ${msg}`);
    } finally {
      setIsSubmitting(false);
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
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => {
              if (activeStep === 2) {
                setActiveStep(1);
              } else {
                router.navigate({ to: "/amc" });
              }
            }}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">
            {activeStep === 1 ? "Configure New AMC Plan" : "AMC Service Invoice"}
          </span>
        </div>
      }
      subtitle={
        activeStep === 1
          ? "Select customer, covered product, plan details, and calculate grand totals."
          : "Preview and print the registered service contract billing records."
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
        {/* STEP 1: AMC CONFIGURATION FORM */}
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
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        Customer Name <span className="text-destructive font-bold">*</span>
                      </span>
                      {selectedCustomer && (
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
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
                        className="h-10 pr-9 bg-background font-medium"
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
                            onClick={() => handleSelectCustomer(c)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-muted/60 transition-colors flex justify-between items-center cursor-pointer"
                          >
                            <div>
                              <span className="font-bold text-foreground block">{c.name}</span>
                              <span className="text-[10px] text-muted-foreground">
                                {c.phone ? `Phone: ${c.phone}` : "No phone registered"}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                              {c.id}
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
                        className="h-10 pl-8 font-semibold bg-background"
                      />
                      <Phone className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {/* Customer ID */}
                  <Field label="Generated Customer ID">
                    <Input
                      disabled
                      value={selectedCustomerId || "Not selected (Pick a customer above)"}
                      className="bg-muted text-muted-foreground h-10 font-mono text-xs font-bold"
                    />
                  </Field>

                  {/* Customer Address */}
                  <Field label="Billing Address Details">
                    <div className="relative">
                      <Input
                        placeholder="Auto-populated billing address"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="h-10 pl-8 text-xs font-semibold bg-background"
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
                  <Badge variant="outline" className="text-[10px] font-bold bg-white text-primary">
                    {customerProducts.length} Product(s) Found
                  </Badge>
                )
              }
            >
              <div className="space-y-4">
                {!selectedCustomerId ? (
                  <div className="bg-muted/40 border border-border/60 rounded-lg p-4 text-center text-xs text-muted-foreground">
                    <p className="font-semibold text-slate-700">Please select a registered customer in Section 1 first.</p>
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
                        <select
                          value={selectedProductId}
                          onChange={(e) => handleSelectProduct(e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-bold text-foreground"
                          required
                        >
                          <option value="">-- Choose registered product --</option>
                          {customerProducts.map((p) => {
                            const warInfo = p.warrantyEndDate ? `Warranty ends: ${p.warrantyEndDate}` : "No Warranty";
                            const snInfo = p.serialNumber ? ` | SN: ${p.serialNumber}` : "";
                            const modelInfo = p.modelName ? ` (${p.modelName})` : "";
                            return (
                              <option key={p.id} value={p.id}>
                                {p.productName}{modelInfo}{snInfo} — [{warInfo}]
                              </option>
                            );
                          })}
                        </select>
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
                            <span className="font-bold block">AMC Eligibility & Start Date Resolution</span>
                            <span className="text-[11px] leading-relaxed">{eligibilityInfo.reason}</span>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Calculated Start
                          </span>
                          <span className="font-mono font-black text-sm text-foreground">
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
                          <div className="text-[10px] text-muted-foreground leading-snug mt-1 line-clamp-2">
                            {plan.description}
                          </div>
                        </div>
                        <div className="flex justify-between items-baseline mt-2 pt-2 border-t border-border/40">
                          <span className="text-[10px] font-black text-foreground">
                            {plan.visits} visits/yr
                          </span>
                          <span className="text-xs font-black text-primary">
                            ₹{plan.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Date Selection Details */}
                <div className="grid gap-4 md:grid-cols-3 pt-2">
                  <Field label="Contract Start Date">
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 font-bold bg-background"
                      required
                    />
                  </Field>

                  <Field label="Contract Expiry Date">
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-10 font-bold bg-background"
                      required
                    />
                  </Field>

                  <Field label="AMC Plan Base Price (₹)">
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="Enter base price"
                        value={basePrice}
                        onChange={(e) => setBasePrice(e.target.value)}
                        className="h-10 pl-8 font-black text-primary bg-background"
                        required
                      />
                      <IndianRupee className="absolute left-2.5 top-3.5 h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </Field>
                </div>
              </div>
            </SectionCard>

            {/* Section 4: GST Taxation & Discounts */}
            <SectionCard
              icon={Percent}
              title="4. GST & Discount Calculations"
              accentClass="bg-primary/5 text-primary"
            >
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  {/* GST Percentage */}
                  <Field label="GST Percentage (%)">
                    <select
                      value={gstPercent}
                      onChange={(e) => setGstPercent(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-bold text-foreground"
                    >
                      {taxesList.map((t) => (
                        <option key={t.id} value={String(t.rate)}>
                          {t.name} ({t.rate}%)
                        </option>
                      ))}
                    </select>
                  </Field>

                  {/* Inclusive / Exclusive selector */}
                  <Field label="GST Pricing Method">
                    <div className="grid grid-cols-2 gap-2 h-10 items-center">
                      <button
                        type="button"
                        onClick={() => setGstType("inclusive")}
                        className={cn(
                          "h-full text-xs font-bold border rounded-lg transition-all cursor-pointer",
                          gstType === "inclusive"
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-background hover:bg-muted/40 border-border/70 text-foreground"
                        )}
                      >
                        All Included
                      </button>
                      <button
                        type="button"
                        onClick={() => setGstType("exclusive")}
                        className={cn(
                          "h-full text-xs font-bold border rounded-lg transition-all cursor-pointer",
                          gstType === "exclusive"
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-background hover:bg-muted/40 border-border/70 text-foreground"
                        )}
                      >
                        GST External
                      </button>
                    </div>
                  </Field>

                  {/* Discount Field */}
                  <Field label="Discount Value (₹)">
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="Enter discount"
                        value={discountAmount}
                        onChange={(e) => setDiscountAmount(e.target.value)}
                        className="h-10 pl-8 font-bold text-destructive bg-background"
                      />
                      <IndianRupee className="absolute left-2.5 top-3.5 h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </Field>
                </div>

                {/* Premium Billing Breakdown Board */}
                <div className="bg-muted/30 rounded-xl border border-border/70 p-4 space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <div className="flex justify-between items-center border-b border-border/60 pb-2 mb-2 font-bold text-foreground text-sm">
                    <span>Billing Breakdown Summary</span>
                    <span className="text-[10px] uppercase text-muted-foreground font-semibold">
                      GST {gstType === "inclusive" ? "Inclusive" : "Exclusive"} Calculation
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Base AMC Value:</span>
                    <span>₹{baseVal.toLocaleString("en-IN")}</span>
                  </div>
                  {discVal > 0 && (
                    <div className="flex justify-between items-center text-destructive">
                      <span>Applied Discount:</span>
                      <span>-₹{discVal.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span>Taxable Subtotal:</span>
                    <span className="font-bold">₹{taxableValue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Calculated GST ({gstPercent}%):</span>
                    <span>₹{gstValue.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-black border-t border-border/60 pt-2 mt-2 text-foreground bg-background/50 p-2 rounded">
                    <span>Grand Total AMC Price:</span>
                    <span>₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Section 5: Payment Processing & Dues */}
            <SectionCard
              icon={CreditCard}
              title="5. Payment Processing & Dues Configuration"
              accentClass="bg-primary/5 text-primary"
            >
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  {/* Select Payment Method */}
                  <Field label="Payment Method">
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-bold text-foreground"
                    >
                      {paymentModes.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  {/* Amount Paid Input */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold text-foreground">
                        Amount Paid <span className="text-destructive font-bold">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleSetPaidFull}
                        className="text-[10px] text-primary font-bold hover:underline cursor-pointer"
                      >
                        Set Full Paid
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="Enter paid amount"
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        className="h-10 pl-8 font-bold text-emerald-600 bg-background"
                        required
                      />
                      <IndianRupee className="absolute left-2.5 top-3.5 h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </div>

                  {/* Due Amount (Read-only status) */}
                  <Field label="Calculated Remaining Due">
                    <div
                      className={cn(
                        "h-10 flex items-center px-3 border rounded-lg text-sm font-bold",
                        duePayment > 0
                          ? "bg-red-50 text-destructive border-red-200 dark:bg-red-950/40 dark:border-red-900"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900"
                      )}
                    >
                      {duePayment > 0 ? (
                        <div className="flex items-center gap-1.5 w-full justify-between">
                          <span>₹{duePayment.toFixed(2)} Due</span>
                          <span className="text-[10px] uppercase font-semibold bg-destructive text-white px-1.5 py-0.5 rounded shrink-0">
                            Due Pending
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 w-full justify-between">
                          <span>Fully Paid</span>
                          <span className="text-[10px] uppercase font-semibold bg-emerald-600 text-white px-1.5 py-0.5 rounded shrink-0">
                            Cleared
                          </span>
                        </div>
                      )}
                    </div>
                  </Field>
                </div>

                {/* Due Clear Date selector */}
                {duePayment > 0 && (
                  <div className="bg-red-50/50 border border-red-200/60 dark:bg-red-950/20 dark:border-red-900/60 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between no-print transition-all">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                      <div className="text-xs">
                        <span className="font-bold text-foreground block">
                          Due Payment Follow-up Date *
                        </span>
                        <span className="text-muted-foreground">
                          Pick the date when the customer promised to clear the pending due balance.
                        </span>
                      </div>
                    </div>
                    <div className="w-full md:w-56 shrink-0">
                      <Input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="h-10 font-bold border-red-300 bg-background"
                        required
                      />
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Action Buttons matching AddCustomerPage */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.navigate({ to: "/amc" })}
                className="h-10 px-5 text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 px-6 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating AMC Contract...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Generate AMC & Move to Invoice
                  </>
                )}
              </Button>
            </div>
          </form>
        )}

        {/* STEP 2: GENERATED BILLING INVOICE PREVIEW VIEW */}
        {activeStep === 2 && generatedAmcRecord && (
          <div className="space-y-6">
            {/* Invoice Control Buttons (Hidden in print) */}
            <div className="flex justify-between items-center border border-border/70 shadow-sm rounded-xl p-4 bg-card no-print">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveStep(1)}
                className="gap-1.5 text-xs font-bold cursor-pointer border-border/70"
              >
                <ChevronLeft className="h-4 w-4" />
                Back to Configuration
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="gap-1.5 text-xs font-bold cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-800 border-border/70"
                >
                  <Receipt className="h-4 w-4" />
                  Print Invoice
                </Button>
                <Button
                  size="sm"
                  onClick={() => router.navigate({ to: "/amc" })}
                  className="gap-1.5 text-xs font-black cursor-pointer bg-primary text-primary-foreground shadow-sm"
                >
                  Done & Exit
                </Button>
              </div>
            </div>

            {/* PRINT AREA CONTAINER */}
            <div className="print-area bg-card border border-border/70 rounded-2xl p-6 md:p-8 shadow-[var(--shadow-elegant)] text-slate-800 space-y-8 font-sans">
              {/* Invoice Logo & Header */}
              <div className="flex justify-between items-start border-b pb-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                    Synergy Sales & Service
                  </h2>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">
                    Certified Appliance Care Partner
                  </p>
                  <p className="text-xs text-slate-500 mt-2 max-w-xs leading-normal">
                    F-No: 201, Industrial Park Phase-II, Electronic City, Bengaluru, 560100
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-black text-white bg-slate-800 px-2.5 py-1 rounded tracking-wider">
                    INVOICE
                  </span>
                  <div className="text-xs font-semibold text-slate-500 mt-3">
                    <div className="font-mono text-slate-800 font-bold">Ref: {invoiceId}</div>
                    <div>Date: {new Date().toISOString().split("T")[0]}</div>
                    <div className="text-emerald-600 font-bold mt-1">
                      Status: {duePayment <= 0 ? "Fully Paid" : parsedPaid > 0 ? "Partially Paid" : "Unpaid"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Billed To / Covered Asset Grid */}
              <div className="grid grid-cols-2 gap-8 text-xs">
                <div>
                  <div className="font-black text-slate-500 uppercase text-[10px] tracking-wider mb-2">
                    Customer Details (Billed To)
                  </div>
                  <div className="font-bold text-sm text-slate-900">{customerSearch}</div>
                  {selectedCustomerId && (
                    <div className="font-mono text-[10px] text-slate-400 mt-0.5">ID: {selectedCustomerId}</div>
                  )}
                  <div className="text-slate-600 mt-2 space-y-1">
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      {customerPhone}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {customerAddress}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="font-black text-slate-500 uppercase text-[10px] tracking-wider mb-2">
                    AMC Service Details
                  </div>
                  <div className="font-bold text-sm text-slate-900">{generatedAmcRecord.plan}</div>
                  <div className="text-slate-600 mt-2 space-y-1">
                    <p>
                      <span className="font-semibold">Covered Asset:</span> {generatedAmcRecord.product}
                    </p>
                    {generatedAmcRecord.serial && (
                      <p>
                        <span className="font-semibold">Serial Number:</span> {generatedAmcRecord.serial}
                      </p>
                    )}
                    <p>
                      <span className="font-semibold">Schedules:</span> {generatedAmcRecord.visits}
                    </p>
                    <p>
                      <span className="font-semibold text-primary">Validity:</span> {startDate} to {endDate}
                    </p>
                  </div>
                </div>
              </div>

              {/* Line items table */}
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b text-slate-600 font-bold uppercase text-[9px] tracking-wider">
                      <th className="p-3">S.No</th>
                      <th className="p-3">Description of SLA Services</th>
                      <th className="p-3 text-right">Covered Quantity</th>
                      <th className="p-3 text-right">Base Value (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b font-medium">
                      <td className="p-3 font-mono">01</td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{generatedAmcRecord.plan}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Annual maintenance & inspection service covering {generatedAmcRecord.product}. Expiry: {endDate}
                        </div>
                      </td>
                      <td className="p-3 text-right">1 Contract</td>
                      <td className="p-3 text-right">₹{baseVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Breakdown billing Math row */}
              <div className="grid grid-cols-2 gap-8 pt-4">
                <div className="text-xs space-y-2 bg-slate-50 p-4 rounded-xl border">
                  <div className="font-bold text-slate-800 text-[10px] uppercase tracking-wider mb-1">
                    Terms & Declarations
                  </div>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    1. This service contract is valid specifically for the coverage dates outlined above.
                  </p>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    2. In case of any pending due balance, it must be cleared on or before the due follow-up date.
                  </p>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    3. Preventive maintenance calls are scheduled periodically across the 12-month contract tenure.
                  </p>
                </div>

                <div className="text-xs space-y-2.5 font-medium text-slate-700">
                  <div className="flex justify-between items-center">
                    <span>Base Value:</span>
                    <span>₹{baseVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  </div>
                  {discVal > 0 && (
                    <div className="flex justify-between items-center text-destructive">
                      <span>Discount (Promo):</span>
                      <span>-₹{discVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center border-t pt-1">
                    <span>Taxable Amount:</span>
                    <span>₹{taxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500 text-[11px]">
                    <span>GST ({gstPercent}%) {gstType === "inclusive" ? "Included" : "Added"}:</span>
                    <span>₹{gstValue.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center border-t pt-2 font-black text-slate-900 text-sm">
                    <span>Grand Total:</span>
                    <span>₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between items-center text-emerald-600 font-bold border-t pt-1 text-[11px]">
                    <span>Amount Paid via {paymentMethod}:</span>
                    <span>₹{parsedPaid.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  </div>

                  {duePayment > 0 && (
                    <div className="bg-red-50 text-destructive p-2.5 rounded-lg border border-red-100 space-y-1 font-bold text-[11px] mt-2">
                      <div className="flex justify-between items-center">
                        <span>Balance Due:</span>
                        <span>₹{duePayment.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="text-[10px] text-red-600 font-medium">
                        Promised payment clearance date: <span className="underline font-bold">{dueDate}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Signatures footer */}
              <div className="grid grid-cols-2 gap-8 pt-12 border-t text-xs">
                <div>
                  <div className="h-10" />
                  <div className="border-t border-slate-300 pt-1 text-slate-400 font-semibold uppercase text-[9px] tracking-wider max-w-[200px]">
                    Customer Signature
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  <div className="h-10 text-[10px] text-slate-400 italic">Signed Electronically</div>
                  <div className="border-t border-slate-300 pt-1 text-slate-400 font-semibold uppercase text-[9px] tracking-wider w-full max-w-[200px]">
                    Authorized Synergy Executive
                  </div>
                </div>
              </div>
            </div>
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
