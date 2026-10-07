import { Link, useRouter, notFound, useLoaderData } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { customers } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  Banknote,
  Calculator,
  RotateCcw,
  Plus,
  FileText,
  Printer,
  ChevronRight,
  Save,
} from "lucide-react";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import { StatusBadge } from "@/components/data-primitives";




// Product catalog database with prices and SKUs
const productDatabase: Record<string, { price: number; sku: string }> = {
  "Kinetic Engine Core v4": { price: 20000, sku: "KEC4-2023-X99" },
  "CoolBreeze 2 Ton Split AC": { price: 42000, sku: "CB-2T-SPLIT" },
  "AquaPure RO Purifier X7": { price: 18500, sku: "AP-RO-X7" },
  "PowerSafe 5KVA UPS": { price: 68000, sku: "PS-5KVA-UPS" },
  "GuardEye 4MP Dome Camera": { price: 4200, sku: "GE-4MP-DOME" },
  "SolarMax 5kW Panel Kit": { price: 285000, sku: "SM-5KW-KIT" },
  "MediScan Ultrasound Pro": { price: 1250000, sku: "MS-US-PRO" },
};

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

  const createDefaultProduct = (index: number = 0): RegisteredProduct => ({
    productName: "Kinetic Engine Core v4",
    serialNo: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    referenceBy: "Website Form",
    warrantyCode: "MDL-2024-K",
    serviceTimeline: "1 Year",
    warrantyStartDate: new Date().toISOString().split("T")[0],
    warrantyEndDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0],
    firstServiceDate: new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString().split("T")[0],
    additionalRemark: "",
  });

  const createDefaultInstallation = (productIndex: number = 0): InstallationDetail => ({
    productIndex,
    installationDate: new Date().toISOString().split("T")[0],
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
      return [{
        productName: legacyProductName,
        serialNo: getDraftValue("serialNo", ""),
        purchaseDate: getDraftValue("purchaseDate", new Date().toISOString().split("T")[0]),
        referenceBy: getDraftValue("referenceBy", "Website Form"),
        warrantyCode: getDraftValue("warrantyCode", "MDL-2024-K"),
        serviceTimeline: getDraftValue("serviceTimeline", "1 Year"),
        warrantyStartDate: getDraftValue("warrantyStartDate", new Date().toISOString().split("T")[0]),
        warrantyEndDate: getDraftValue("warrantyEndDate", new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0]),
        firstServiceDate: getDraftValue("firstServiceDate", new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString().split("T")[0]),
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
    getDraftValue("exchangeName", "Kinetic Engine Core v4")
  );
  const [offerPrice, setOfferPrice] = useState(
    getDraftValue("offerPrice", "5000")
  );

  // Form Fields - Existing Product
  const [brand, setBrand] = useState(
    getDraftValue("brand", "")
  );
  const [modelName, setModelName] = useState(
    getDraftValue("modelName", "")
  );
  const [purchaseYear, setPurchaseYear] = useState(
    getDraftValue("purchaseYear", "2001")
  );
  const [existingSerialNo, setExistingSerialNo] = useState(
    getDraftValue("existingSerialNo", "")
  );
  const [existingRemark, setExistingRemark] = useState(
    getDraftValue("existingRemark", "")
  );

  // Form Fields - Step 2: Billing details
  const [paymentMethod, setPaymentMethod] = useState("Cash Payment");
  const [applyAmount, setApplyAmount] = useState("500.00");
  const [appliedPayments, setAppliedPayments] = useState<number[]>([5000]); // default to match mockup Paid row
  const [discountRate, setDiscountRate] = useState(10);
  const [gstRate, setGstRate] = useState(10);
  const [otherCharges, setOtherCharges] = useState("00");

  // Sum dynamic line items
  const productBillingLines = registeredProducts.map((p) => {
    const details = productDatabase[p.productName] || { price: 20000, sku: "KEC4-2023-X99" };
    return {
      name: p.productName,
      price: details.price,
      sku: details.sku,
      serialNo: p.serialNo,
    };
  });

  // Calculate Breakdown Values dynamically
  const mrp = productBillingLines.reduce((sum, line) => sum + line.price, 0);
  const exchangeCredit = isExchangeOpen && exchangeName ? (Number(offerPrice) || 0) : 0;
  const discountableAmount = mrp - exchangeCredit;
  const totalDiscount = discountableAmount * (discountRate / 100);
  const subtotal = discountableAmount - totalDiscount;
  const gstAmount = subtotal * (gstRate / 100); // 10% INC GST
  const grandTotal = subtotal - gstAmount + (Number(otherCharges) || 0);
  const totalPaid = appliedPayments.reduce((sum, val) => sum + val, 0);
  const duePayment = grandTotal - totalPaid;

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
    const productsList = savedProducts ? JSON.parse(savedProducts) : [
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
    productsList.unshift(newProduct);
    localStorage.setItem(`products_${customer.id}`, JSON.stringify(productsList));

    // Update localStorage timeline
    const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
    const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [
      {
        iconName: "Wrench",
        tone: "info",
        title: "Service completed",
        desc: "SR-10199 · HVAC quarterly maintenance",
        time: "2 hrs ago",
      },
      {
        iconName: "Receipt",
        tone: "success",
        title: "Payment received ₹2,45,000",
        desc: "INV-9911 fully paid via bank transfer",
        time: "Yesterday",
      },
    ];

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

  // Add a payment tag
  const handleAddPayment = () => {
    const amountVal = Number(applyAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }
    setAppliedPayments((prev) => [...prev, amountVal]);
    toast.success(`Payment of ₹${amountVal.toLocaleString("en-IN")} added`);
  };

  // Reset payment list
  const handleResetPayment = () => {
    setAppliedPayments([]);
    toast.info("Applied payments reset");
  };

  // Remove a single payment tag
  const handleRemovePayment = (indexToRemove: number) => {
    setAppliedPayments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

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
    const productsList = savedProducts ? JSON.parse(savedProducts) : [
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
    productsList.unshift(...newProductsToSave);
    localStorage.setItem(`products_${customer.id}`, JSON.stringify(productsList));

    // Update localStorage invoices list
    const savedInvoices = localStorage.getItem(`invoices_${customer.id}`);
    const invoicesList = savedInvoices ? JSON.parse(savedInvoices) : [
      {
        id: "INV-9911",
        customer: customer.name,
        date: "2024-09-01",
        amount: 245000,
        paid: 245000,
        status: "Paid",
        due: "—",
      },
    ];
    
    const newInvoice = {
      id: newInvoiceId,
      customer: customer.name,
      date: new Date().toISOString().split("T")[0],
      amount: grandTotal,
      paid: totalPaid,
      status: duePayment <= 0 ? "Paid" : totalPaid > 0 ? "Partial" : "Unpaid",
      due: duePayment > 0 ? new Date(new Date().setDate(new Date().getDate() + 15)).toISOString().split("T")[0] : "—",
    };
    invoicesList.unshift(newInvoice);
    localStorage.setItem(`invoices_${customer.id}`, JSON.stringify(invoicesList));

    // Update localStorage timeline
    const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
    const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [
      {
        iconName: "Wrench",
        tone: "info",
        title: "Service completed",
        desc: "SR-10199 · HVAC quarterly maintenance",
        time: "2 hrs ago",
      },
      {
        iconName: "Receipt",
        tone: "success",
        title: "Payment received ₹2,45,000",
        desc: "INV-9911 fully paid via bank transfer",
        time: "Yesterday",
      },
    ];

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
    <AppShell>
      <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 py-2">
        
        {/* Header Section */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div className="flex items-center gap-3">
            <Link
              to="/customers/$id"
              params={{ id: customer.id }}
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-black tracking-tight text-foreground">
                {activeStep === 1 && "Add Product"}
                {activeStep === 2 && "Product Billing"}
                {activeStep === 3 && "Invoice & Summary"}
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">Register new devices, set warranties, and process client billing.</p>
            </div>
          </div>

          {/* Toggle Switcher - Step 1 Only */}
          {activeStep === 1 && (
            <div className="inline-flex rounded-lg border bg-muted p-0.5 text-sm font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("register")}
                className={`rounded-md px-4 py-1.5 transition-all ${
                  activeTab === "register"
                    ? "bg-card text-foreground shadow-sm font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Register New Product
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("existing")}
                className={`rounded-md px-4 py-1.5 transition-all ${
                  activeTab === "existing"
                    ? "bg-card text-foreground shadow-sm font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Existing Product
              </button>
            </div>
          )}
        </div>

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
                              <SelectValue placeholder="Select product" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Kinetic Engine Core v4">Kinetic Engine Core v4</SelectItem>
                              <SelectItem value="CoolBreeze 2 Ton Split AC">CoolBreeze 2 Ton Split AC</SelectItem>
                              <SelectItem value="AquaPure RO Purifier X7">AquaPure RO Purifier X7</SelectItem>
                              <SelectItem value="PowerSafe 5KVA UPS">PowerSafe 5KVA UPS</SelectItem>
                              <SelectItem value="GuardEye 4MP Dome Camera">GuardEye 4MP Dome Camera</SelectItem>
                              <SelectItem value="SolarMax 5kW Panel Kit">SolarMax 5kW Panel Kit</SelectItem>
                              <SelectItem value="MediScan Ultrasound Pro">MediScan Ultrasound Pro</SelectItem>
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

            {/* Section 1: Line Items */}
            <Card className="overflow-hidden border border-border shadow-sm">
              <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <ClipboardList className="h-5 w-5 text-primary" />
                  Line Items
                </div>
              </div>
              <CardContent className="p-4 space-y-4">
                
                {productBillingLines.map((line, idx) => (
                  <div key={idx} className="rounded-lg border bg-background p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Product #{idx + 1}</div>
                      <div className="font-bold text-foreground text-sm">{line.name}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">
                        SKU: {line.sku} | S/N: <span className="font-semibold">{line.serialNo || "—"}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="space-y-1 text-right min-w-[100px]">
                        <div className="text-[10px] uppercase font-bold text-muted-foreground">Qty</div>
                        <div className="font-bold text-foreground text-sm">1</div>
                      </div>

                      <div className="space-y-1 text-right min-w-[120px]">
                        <div className="text-[10px] uppercase font-bold text-muted-foreground">Price</div>
                        <div className="font-bold text-foreground text-sm">
                          ₹ {line.price.toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Exchange Item Row (rendered conditionally if exchange is opened in step 1) */}
                {isExchangeOpen && exchangeName && (
                  <div className="rounded-lg border bg-muted/20 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {/* Image Placeholder */}
                      <div className="h-12 w-12 rounded bg-muted border flex items-center justify-center shrink-0 text-muted-foreground">
                        <ArrowLeftRight className="h-5 w-5" />
                      </div>
                      
                      <div className="space-y-1">
                        <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Exchange Product Name</div>
                        <div className="font-bold text-foreground text-sm">{exchangeName}</div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {(productDatabase[exchangeName] || { sku: "EXCH-ITEM" }).sku}-EXCH
                        </div>
                      </div>
                    </div>

                    <div className="text-right min-w-[120px]">
                      <div className="text-xs uppercase font-bold text-muted-foreground">Offer Price</div>
                      <div className="font-bold text-destructive text-sm">
                        ₹ -{Number(offerPrice).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>
                )}

              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-3">

              {/* Bottom Left: Payment Processing Card */}
              <div className="md:col-span-2 space-y-6">
                <Card className="overflow-hidden border border-border shadow-sm">
                  <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-foreground">
                      <Banknote className="h-5 w-5 text-primary" />
                      Payment Processing
                    </div>
                  </div>
                  
                  <CardContent className="p-6 space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-foreground">Select Method</label>
                        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                          <SelectTrigger className="bg-background h-10">
                            <SelectValue placeholder="Select Payment Method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Cash Payment">Cash Payment</SelectItem>
                            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                            <SelectItem value="UPI Payment">UPI Payment / QR</SelectItem>
                            <SelectItem value="Credit Card">Credit Card</SelectItem>
                            <SelectItem value="Cheque">Cheque</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-foreground">Amount to Apply</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">₹</span>
                          <Input
                            type="number"
                            value={applyAmount}
                            onChange={(e) => setApplyAmount(e.target.value)}
                            className="pl-7 bg-background h-10 text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        onClick={handleAddPayment}
                        className="bg-accent-foreground text-background hover:bg-accent-foreground/90 font-bold px-6 h-10 flex-1 sm:flex-none"
                      >
                        + Add Payment
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={handleResetPayment}
                        className="bg-muted text-muted-foreground hover:bg-muted/80 font-bold px-6 h-10 gap-1.5 flex-1 sm:flex-none"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reset Payment
                      </Button>
                    </div>

                    {/* Applied payment tags list */}
                    <div className="pt-4 border-t space-y-2">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Applied Payments:</div>
                      <div className="flex flex-wrap items-center gap-2">
                        {appliedPayments.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">No payments applied yet.</span>
                        ) : (
                          appliedPayments.map((p, idx) => (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="px-3 py-1.5 font-semibold text-sm bg-muted text-foreground border flex items-center gap-1.5 rounded-lg shadow-sm"
                            >
                              ₹ {p.toLocaleString("en-IN")}
                              <button
                                type="button"
                                onClick={() => handleRemovePayment(idx)}
                                className="h-4 w-4 text-muted-foreground hover:text-destructive flex items-center justify-center rounded-full hover:bg-border transition-colors font-bold text-xs"
                              >
                                ×
                              </button>
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>

                  </CardContent>
                </Card>
              </div>

              {/* Bottom Right: Final Breakdown Card */}
              <div className="space-y-6">
                <Card className="overflow-hidden border border-border shadow-sm bg-card">
                  <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-foreground">
                      <Calculator className="h-5 w-5 text-primary" />
                      Final Breakdown
                    </div>
                  </div>
                  
                  <CardContent className="p-4 space-y-4">
                    
                    {/* MRP row */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground font-medium">MRP</span>
                      <span className="font-bold text-foreground">₹ {mrp.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Exchange row */}
                    {isExchangeOpen && exchangeName && (
                      <div className="flex items-center justify-between text-sm border-t pt-2.5">
                        <span className="text-muted-foreground font-medium">Exchange Credit</span>
                        <span className="font-bold text-foreground">-₹ {exchangeCredit.toLocaleString("en-IN")}</span>
                      </div>
                    )}

                    {/* Discount row */}
                    <div className="flex items-center justify-between text-sm border-t pt-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground font-medium">Total Discount</span>
                        <Badge variant="outline" className="px-1.5 py-0 bg-muted/50 border font-bold text-[10px]">
                          {discountRate}%
                        </Badge>
                      </div>
                      <span className="font-bold text-destructive">-₹{totalDiscount.toLocaleString("en-IN")}</span>
                    </div>

                    {/* GST INC row */}
                    <div className="flex items-center justify-between text-sm border-t pt-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground font-medium">Total GST (INC)</span>
                        <Select value={String(gstRate)} onValueChange={(val) => setGstRate(Number(val))}>
                          <SelectTrigger className="w-[70px] h-6 text-[10px] py-0 px-1.5 font-bold bg-muted/50 border">
                            <SelectValue placeholder="Rate" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5%</SelectItem>
                            <SelectItem value="10">10%</SelectItem>
                            <SelectItem value="12">12%</SelectItem>
                            <SelectItem value="18">18%</SelectItem>
                            <SelectItem value="28">28%</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <span className="font-bold text-foreground">₹ {gstAmount.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Other Charges input row */}
                    <div className="flex items-center justify-between text-sm border-t pt-2.5">
                      <span className="text-muted-foreground font-medium">Other Charges (Shipping/Inst.)</span>
                      <div className="relative w-20">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-[10px] font-bold">₹</span>
                        <Input
                          value={otherCharges}
                          onChange={(e) => setOtherCharges(e.target.value)}
                          className="w-full text-right h-6 text-xs pl-5 pr-1.5 bg-muted/30 font-bold"
                        />
                      </div>
                    </div>

                    {/* Grand Total row */}
                    <div className="flex items-center justify-between border-t border-dashed pt-3">
                      <span className="text-base font-bold text-foreground">Grand Total</span>
                      <span className="text-xl font-extrabold text-foreground">₹ {grandTotal.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Paid row */}
                    <div className="flex items-center justify-between border-t pt-2.5">
                      <span className="text-sm font-semibold text-muted-foreground">Paid</span>
                      <span className="text-base font-bold text-foreground">₹ {totalPaid.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Due Payment box row */}
                    <div className="rounded-lg bg-muted/60 border p-3 flex items-center justify-between mt-2">
                      <span className="text-sm font-bold text-foreground">Due Payment</span>
                      <span className="text-base font-extrabold text-primary">₹ {duePayment.toLocaleString("en-IN")}</span>
                    </div>

                  </CardContent>
                </Card>
              </div>

            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                type="button"
                onClick={() => setActiveStep(1)}
                className="min-w-[100px]"
              >
                Back
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  toast.success("Draft saved successfully!");
                  router.navigate({ to: "/customers/$id", params: { id: customer.id } });
                }}
                className="bg-muted hover:bg-muted/80 text-foreground font-semibold gap-2"
              >
                <FileText className="h-4 w-4" />
                Save In Draft
              </Button>
              <Button
                type="button"
                onClick={handleMoveToInvoice}
                className="bg-primary hover:bg-primary/95 text-white gap-2 font-semibold"
              >
                <ClipboardList className="h-4 w-4 text-white" />
                Move to Invoice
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
