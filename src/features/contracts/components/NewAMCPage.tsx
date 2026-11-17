import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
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
  X,
} from "lucide-react";
import { customers, amcPlans } from "@/lib/mock-data";

// Fallback default products for a customer if none are stored in localStorage
const defaultProducts = [
  {
    name: "CoolBreeze 2T Split AC",
    qty: 10,
    purchase: "2024-08-15",
    warranty: "Active",
    amc: "Yes",
  },
  { name: "AquaPure RO X7", qty: 4, purchase: "2025-03-20", warranty: "Active", amc: "Yes" },
  { name: "PowerSafe 5KVA UPS", qty: 2, purchase: "2023-11-10", warranty: "Expired", amc: "No" },
];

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

export function NewAMCPage() {
  const router = useRouter();

  // Step state: 1 = Billing Form, 2 = Printable Invoice Preview
  const [activeStep, setActiveStep] = useState<1 | 2>(1);

  // Customer List loading
  const [customerList] = useState<any[]>(() => {
    let list = [...customers];
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        parsed.forEach((x: any) => {
          if (!list.some((existing) => existing.id === x.id)) {
            list.push(x);
          }
        });
      }
    }
    return list;
  });

  // Customer Input and Autocomplete states
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Autocomplete filtering
  const suggestions = useMemo(() => {
    if (!customerSearch.trim()) return [];
    return customerList.filter((c) =>
      c.name.toLowerCase().includes(customerSearch.toLowerCase())
    );
  }, [customerSearch, customerList]);

  // Product purchase mapping
  const customerProducts = useMemo(() => {
    if (!selectedCustomerId) return [];
    if (typeof window === "undefined") return defaultProducts;
    const saved = localStorage.getItem(`products_${selectedCustomerId}`);
    return saved ? JSON.parse(saved) : defaultProducts;
  }, [selectedCustomerId]);

  const [selectedProduct, setSelectedProduct] = useState("");

  // AMC Contract States
  const [amcPlan, setAmcPlan] = useState("Gold");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState("");
  const [basePrice, setBasePrice] = useState("8000");

  // Plan presets configuration
  const planDetails: Record<string, { visits: string; price: number; desc: string }> = {
    Bronze: { visits: "4 visits/year", price: 2500, desc: "Essential checkups & filter cleans" },
    Silver: { visits: "6 visits/year", price: 5000, desc: "Priority support & regular diagnostics" },
    Gold: { visits: "12 visits/year", price: 8000, desc: "Comprehensive routine servicing & checkups" },
    Platinum: { visits: "24 visits/year + parts", price: 12000, desc: "Zero-cost spare replacements & 24/7 care" },
  };

  // Pre-fill plan calculation
  useEffect(() => {
    if (amcPlan && planDetails[amcPlan]) {
      setBasePrice(String(planDetails[amcPlan].price));
    }
  }, [amcPlan]);

  // Auto-calculate end date to +1 year when start date changes
  useEffect(() => {
    if (startDate) {
      const d = new Date(startDate);
      d.setFullYear(d.getFullYear() + 1);
      setEndDate(d.toISOString().split("T")[0]);
    }
  }, [startDate]);

  // GST & Discount Configurations
  const [gstPercent, setGstPercent] = useState("18");
  const [gstType, setGstType] = useState<"inclusive" | "exclusive">("exclusive");
  const [discountAmount, setDiscountAmount] = useState("0");

  // Payment section configurations
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [amountPaid, setAmountPaid] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30); // Default due date 30 days out
    return d.toISOString().split("T")[0];
  });

  // Check sessionStorage on load for redirects (Conversions / Renewals)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const prefillCustName = sessionStorage.getItem("amc_prefill_customer");
      const prefillProduct = sessionStorage.getItem("amc_prefill_product");
      const prefillVal = sessionStorage.getItem("amc_prefill_value");
      const prefillPlan = sessionStorage.getItem("amc_prefill_plan");

      if (prefillCustName) {
        setCustomerSearch(prefillCustName);
        // Find matching customer
        const found = customerList.find(
          (c) => c.name.toLowerCase() === prefillCustName.toLowerCase()
        );
        if (found) {
          setSelectedCustomerId(found.id);
          setCustomerPhone(found.phone);
          setCustomerAddress(found.city ? `${found.city}, India` : "India");
        } else {
          // If not found in customers list, assign mock ID and details
          setSelectedCustomerId("CUS-MOCK");
          setCustomerPhone("+91 98765 43210");
          setCustomerAddress("Address Details");
        }

        if (prefillProduct) {
          setSelectedProduct(prefillProduct);
        }
        if (prefillVal) {
          setBasePrice(prefillVal);
        }
        if (prefillPlan) {
          // Standardize plan case
          const matchedPlan = ["Bronze", "Silver", "Gold", "Platinum"].find(
            (p) => p.toLowerCase() === prefillPlan.toLowerCase()
          );
          if (matchedPlan) {
            setAmcPlan(matchedPlan);
          }
        }

        // Clean up sessionStorage
        sessionStorage.removeItem("amc_prefill_customer");
        sessionStorage.removeItem("amc_prefill_product");
        sessionStorage.removeItem("amc_prefill_value");
        sessionStorage.removeItem("amc_prefill_plan");

        toast.success(`Loaded details to convert/renew AMC for ${prefillCustName}.`);
      }
    }
  }, [customerList]);

  // Billing Math Calculations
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
    // Inclusive math
    grandTotal = taxableValue;
    gstValue = grandTotal * (gstRate / (100 + gstRate));
  }

  const parsedPaid = parseFloat(amountPaid) || 0;
  const duePayment = Math.max(0, grandTotal - parsedPaid);

  // Auto set fully paid default trigger
  const handleSetPaidFull = () => {
    setAmountPaid(String(grandTotal.toFixed(2)));
  };

  // State storage generated variables for Invoice View
  const [invoiceId, setInvoiceId] = useState("");
  const [generatedAmcRecord, setGeneratedAmcRecord] = useState<any>(null);

  // Submit and Generate AMC + Invoice Record
  const handleCreateAMC = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerSearch.trim()) {
      toast.error("Please select or enter a customer name");
      return;
    }
    if (!selectedProduct) {
      toast.error("Please select a product covered by the AMC");
      return;
    }

    const uniqueInvoiceId = `INV-AMC-${Math.floor(80000 + Math.random() * 19999)}`;
    const uniqueAmcId = `AMC-${Math.floor(3350 + Math.random() * 999)}`;

    const amcRecord = {
      id: uniqueAmcId,
      customer: customerSearch,
      plan: `${amcPlan} Contract`,
      product: selectedProduct,
      visits: planDetails[amcPlan]?.visits || "4 visits/year",
      value: grandTotal,
      start: startDate,
      expiry: endDate,
      status: "Active",
      phone: customerPhone || "+91 90000 12345",
      address: customerAddress || "India",
      days: 365,
      nextVisit: new Date(new Date().setDate(new Date().getDate() + 90))
        .toISOString()
        .split("T")[0],
    };

    setInvoiceId(uniqueInvoiceId);
    setGeneratedAmcRecord(amcRecord);

    // Save to AMC plans list
    if (typeof window !== "undefined") {
      // Load current AMC plans
      const currentRaw = localStorage.getItem("amc_plans_list");
      const currentList = currentRaw ? JSON.parse(currentRaw) : amcPlans;
      const updatedList = [amcRecord, ...currentList];
      localStorage.setItem("amc_plans_list", JSON.stringify(updatedList));

      // Save invoice record to customer list
      if (selectedCustomerId && selectedCustomerId !== "CUS-MOCK") {
        const currentInvoicesRaw = localStorage.getItem(`invoices_${selectedCustomerId}`);
        const currentInvoices = currentInvoicesRaw ? JSON.parse(currentInvoicesRaw) : [];
        const newInvoice = {
          id: uniqueInvoiceId,
          customer: customerSearch,
          date: new Date().toISOString().split("T")[0],
          amount: grandTotal,
          paid: parsedPaid,
          status: duePayment <= 0 ? "Paid" : parsedPaid > 0 ? "Partial" : "Unpaid",
          due: duePayment > 0 ? dueDate : "—",
          itemDetails: `${amcPlan} Contract covering ${selectedProduct}`,
        };
        currentInvoices.unshift(newInvoice);
        localStorage.setItem(`invoices_${selectedCustomerId}`, JSON.stringify(currentInvoices));

        // Save timeline item
        const timelineRaw = localStorage.getItem(`timeline_${selectedCustomerId}`);
        const timelineList = timelineRaw ? JSON.parse(timelineRaw) : [];
        const newTimeline = {
          iconName: "Receipt",
          tone: "success",
          title: "AMC Invoice Generated",
          desc: `Created AMC Plan ${uniqueAmcId} covered under Invoice ${uniqueInvoiceId} for ₹${grandTotal.toLocaleString("en-IN")}`,
          time: "Just now",
        };
        timelineList.unshift(newTimeline);
        localStorage.setItem(`timeline_${selectedCustomerId}`, JSON.stringify(timelineList));
      }
    }

    toast.success(`Successfully registered AMC contract ${uniqueAmcId}!`);
    setActiveStep(2); // Redirect to invoice screen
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
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      Customer Name <span className="text-destructive font-bold">*</span>
                    </label>
                    <div className="relative">
                      <Input
                        placeholder="Type customer name to search..."
                        value={customerSearch}
                        onChange={(e) => {
                          setCustomerSearch(e.target.value);
                          setSelectedCustomerId(""); // Reset ID on change
                          setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => {
                          // Allow clicks on list by delaying blur check slightly
                          setTimeout(() => setShowSuggestions(false), 200);
                        }}
                        className="h-10 pr-8 bg-background font-medium"
                        required
                      />
                      <User className="absolute right-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                    </div>

                    {/* Autocomplete Box */}
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-background border border-border/80 rounded-lg shadow-lg z-50 py-1 divide-y divide-border/40">
                        {suggestions.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setCustomerSearch(c.name);
                              setSelectedCustomerId(c.id);
                              setCustomerPhone(c.phone);
                              setCustomerAddress(c.city ? `${c.city}, India` : "India");
                              setShowSuggestions(false);
                              toast.info(`Selected profile: ${c.name}`);
                            }}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-muted/60 transition-colors flex justify-between items-center cursor-pointer"
                          >
                            <span className="font-bold text-foreground">{c.name}</span>
                            <span className="font-mono text-[10px] text-muted-foreground">{c.id}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Customer Phone */}
                  <Field label="Customer Contact Phone">
                    <div className="relative">
                      <Input
                        placeholder="Auto-populated or enter manually"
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
                      value={selectedCustomerId || "Not selected (New Customer ID will register)"}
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
              icon={FileText}
              title="2. Product Coverage Selection"
              accentClass="bg-primary/5 text-primary"
            >
              <div className="space-y-4">
                {selectedCustomerId ? (
                  <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700">Previous Purchases Found:</span>
                    <span className="font-black text-primary text-sm bg-card border px-2 py-0.5 rounded shadow-2xs">
                      {customerProducts.length} Product(s)
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    Search or select a customer above to view their previous purchases.
                  </p>
                )}

                <Field label="Select covered product for AMC *" required>
                  {selectedCustomerId ? (
                    <select
                      value={selectedProduct}
                      onChange={(e) => setSelectedProduct(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-bold text-foreground"
                    >
                      <option value="">- choose product from customer's profile -</option>
                      {customerProducts.map((p: any, i: number) => (
                        <option key={i} value={p.name}>
                          {p.name} (Bought: {p.purchase})
                        </option>
                      ))}
                      <option value="Custom General Appliance">Custom General Appliance / Product</option>
                    </select>
                  ) : (
                    <Input
                      placeholder="Select a customer first to load product details"
                      disabled
                      className="bg-muted cursor-not-allowed h-10"
                    />
                  )}
                </Field>
              </div>
            </SectionCard>

            {/* Section 3: AMC Plan Tier Specifications */}
            <SectionCard
              icon={Calendar}
              title="3. AMC Plan Tier Specifications"
              accentClass="bg-primary/5 text-primary"
            >
              <div className="space-y-4">
                {/* Plan Selection Cards */}
                <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                  {Object.keys(planDetails).map((tier) => (
                    <div
                      key={tier}
                      onClick={() => setAmcPlan(tier)}
                      className={cn(
                        "border rounded-xl p-3 cursor-pointer transition-all flex flex-col justify-between h-28 hover:shadow-sm",
                        amcPlan === tier
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border/70 bg-card hover:bg-muted/40"
                      )}
                    >
                      <div>
                        <div className="font-bold text-xs uppercase text-muted-foreground tracking-wider">
                          {tier}
                        </div>
                        <div className="text-[10px] text-muted-foreground leading-snug mt-1">
                          {planDetails[tier].desc}
                        </div>
                      </div>
                      <div className="flex justify-between items-baseline mt-2 pt-2 border-t border-border/40">
                        <span className="text-[10px] font-black text-foreground">
                          {planDetails[tier].visits.split(" ")[0]} visits
                        </span>
                        <span className="text-xs font-black text-primary">
                          ₹{planDetails[tier].price.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Date Selection Details */}
                <div className="grid gap-4 md:grid-cols-3 pt-2">
                  <Field label="Contract Start Date">
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 font-bold bg-background"
                    />
                  </Field>

                  <Field label="Contract Expiry Date">
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-10 font-bold bg-background"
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
                      <option value="0">0% (Nil)</option>
                      <option value="5">5% (Slab A)</option>
                      <option value="12">12% (Slab B)</option>
                      <option value="18">18% (Standard GST)</option>
                      <option value="28">28% (Luxury)</option>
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
                      <option value="UPI">UPI (GPay / PhonePe)</option>
                      <option value="Cash">Cash Payments</option>
                      <option value="Card">Credit / Debit Card</option>
                      <option value="Bank Transfer">Net Banking / NEFT</option>
                      <option value="Cheque">Cheque Deposit</option>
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
                          Pick the date when the customer promised to clear the pending due.
                        </span>
                      </div>
                    </div>
                    <div className="w-full md:w-56 shrink-0">
                      <Input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="h-10 font-bold border-red-300 bg-background"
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
                className="h-10 px-6 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Generate AMC & Move to Invoice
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
                  <div className="font-bold text-sm text-slate-900">{amcPlan} Contract</div>
                  <div className="text-slate-600 mt-2 space-y-1">
                    <p>
                      <span className="font-semibold">Covered Asset:</span> {selectedProduct}
                    </p>
                    <p>
                      <span className="font-semibold">Schedules:</span> {planDetails[amcPlan]?.visits || "4 visits/year"}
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
                        <div className="font-bold text-slate-900">{amcPlan} Maintenance SLA Plan</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Standard regular checks covering {selectedProduct}. Expiry: {endDate}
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
                    3. Under Gold/Platinum tiers, minor cleanings are free of any service visit charges.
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
    </AppShell>
  );
}
