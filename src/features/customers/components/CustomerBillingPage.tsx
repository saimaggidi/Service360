import { Link, useRouter, notFound, useLoaderData } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { customers } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  ClipboardList,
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
  Trash2,
  Search,
  Building,
  Mail,
  Phone,
  CheckCircle,
  CreditCard,
  Smartphone,
} from "lucide-react";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import { StatusBadge } from "@/components/data-primitives";
import { useCompanyBranding, UpiPaymentQrBox } from "@/features/settings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";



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

interface LineItem {
  id: string;
  productName: string;
  remark: string;
  baseMrp: number;
  discount: number;
  price: number;
  quantity: number;
  gstRate: number;
}

export function CustomerBillingPage() {
  const loaderData = useLoaderData({ strict: false }) as any;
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
  const { branding } = useCompanyBranding();

  const [activeStep, setActiveStep] = useState(1);

  // Line items state matching the mockup
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: "item-1",
      productName: "Kinetic Engine Core v4",
      remark: "",
      baseMrp: 20000,
      discount: 1500,
      price: 18500,
      quantity: 1,
      gstRate: 18,
    },
  ]);

  // Form Fields - Payment Processing
  const [paymentMethod, setPaymentMethod] = useState("Cash Payment");
  const [applyAmount, setApplyAmount] = useState("500.00");
  const [appliedPayments, setAppliedPayments] = useState<number[]>([5000]); // default to match mockup Paid row (5000)

  // Due prompt states
  const [isDuePromptOpen, setIsDuePromptOpen] = useState(false);
  const [generatedInvoiceId, setGeneratedInvoiceId] = useState("");
  const [dueDateValue, setDueDateValue] = useState(
    new Date(new Date().setDate(new Date().getDate() + 15)).toISOString().split("T")[0]
  );

  // Breakdown Rates
  const [discountRate, setDiscountRate] = useState(10);
  const [gstRate, setGstRate] = useState(10);
  const [otherCharges, setOtherCharges] = useState("00");

  // Adjustment to align with the mockup breakdown math
  const [exchangeCredit] = useState(5000); // 5000 default exchange credit to match mockup breakdown exactly

  // Calculations for Line Items
  const calculateLineTotal = (item: LineItem) => {
    const itemSubtotal = item.price * item.quantity;
    const gstAmt = itemSubtotal * (item.gstRate / 100);
    return itemSubtotal + gstAmt;
  };

  const calculateLineGst = (item: LineItem) => {
    const itemSubtotal = item.price * item.quantity;
    return itemSubtotal * (item.gstRate / 100);
  };

  // Overall calculations for breakdown
  const lineTotalMrp = lineItems.reduce((sum, item) => sum + item.baseMrp * item.quantity, 0);
  const discountableAmount = Math.max(0, lineTotalMrp - exchangeCredit);
  const totalDiscount = discountableAmount * (discountRate / 100);
  const subtotal = discountableAmount - totalDiscount;
  const gstAmount = subtotal * (gstRate / 100);
  const grandTotal = subtotal - gstAmount + (Number(otherCharges) || 0);
  const totalPaid = appliedPayments.reduce((sum, val) => sum + val, 0);
  const duePayment = grandTotal - totalPaid;

  // Add an empty line item
  const handleAddLineItem = () => {
    const newId = `item-${Math.floor(Math.random() * 100000)}`;
    setLineItems((prev) => [
      ...prev,
      {
        id: newId,
        productName: "",
        remark: "",
        baseMrp: 0,
        discount: 0,
        price: 0,
        quantity: 1,
        gstRate: 10,
      },
    ]);
  };

  // Remove a line item
  const handleRemoveLineItem = (id: string) => {
    if (lineItems.length === 1) {
      toast.error("At least one line item is required");
      return;
    }
    setLineItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Update field of a line item
  const handleUpdateLineItem = (id: string, updates: Partial<LineItem>) => {
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const newItem = { ...item, ...updates };

        // Auto lookup price & SKU if product name changes
        if (updates.productName !== undefined) {
          const prod = productDatabase[updates.productName] || { price: 0 };
          newItem.baseMrp = prod.price;
          newItem.price = Math.max(0, prod.price - newItem.discount);
        }

        // Keep price = baseMrp - discount synced
        if (updates.discount !== undefined) {
          newItem.price = Math.max(0, newItem.baseMrp - (Number(updates.discount) || 0));
        }

        if (updates.price !== undefined) {
          newItem.discount = Math.max(0, newItem.baseMrp - (Number(updates.price) || 0));
        }

        return newItem;
      })
    );
  };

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

  // Move to step 3 (Invoice Summary screen)
  const handleMoveToInvoice = () => {
    const hasUnselectedProduct = lineItems.some((item) => !item.productName);
    if (hasUnselectedProduct) {
      toast.error("Please select a product for all line items");
      return;
    }

    if (duePayment > 0) {
      setIsDuePromptOpen(true);
    } else {
      executeInvoiceGeneration("—");
    }
  };

  const executeInvoiceGeneration = (finalDueDate: string) => {
    // Generate simulated invoice id
    const newInvoiceId = `INV-${Math.floor(9000 + Math.random() * 999)}`;
    setGeneratedInvoiceId(newInvoiceId);

    // Save invoices list to localStorage
    const savedInvoices = localStorage.getItem(`invoices_${customer.id}`);
    const invoicesList = savedInvoices ? JSON.parse(savedInvoices) : [];
    
    const newInvoice = {
      id: newInvoiceId,
      customer: customer.name,
      date: new Date().toISOString().split("T")[0],
      amount: grandTotal,
      paid: totalPaid,
      status: duePayment <= 0 ? "Paid" : totalPaid > 0 ? "Partial" : "Unpaid",
      due: finalDueDate,
    };
    invoicesList.unshift(newInvoice);
    localStorage.setItem(`invoices_${customer.id}`, JSON.stringify(invoicesList));

    // Update timeline
    const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
    const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];
    
    const newTimelineItem = {
      iconName: "Receipt",
      tone: "success",
      title: "Invoice created",
      desc: `Created invoice ${newInvoiceId} for ₹${grandTotal.toLocaleString("en-IN")} · Status: ${newInvoice.status} · Due: ${finalDueDate}`,
      time: "Just now",
    };
    timelineList.unshift(newTimelineItem);
    localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));

    // Transition to step 3
    setActiveStep(3);
    toast.success(`Invoice ${newInvoiceId} generated successfully!`);
    setIsDuePromptOpen(false);
  };

  return (
    <AppShell>
      {/* Dynamic Print Stylesheet injected inline */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          main, .no-print, header, nav, footer, sidebar {
            display: none !important;
          }
          .print-area {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .print-area * {
            color: black !important;
          }
        }
      `}</style>

      <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 py-2">
        {/* Header Section */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border no-print">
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
                {activeStep === 1 ? "Create New Bill" : "Invoice Generated"}
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">Calculate totals, apply discounts, and process payments.</p>
            </div>
          </div>
        </div>

        {/* Customer Profile Banner */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground border">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-none">{customer.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-mono bg-muted px-2 py-0.5 rounded border">ID: {customer.id}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {customer.city}, India
                </span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Account Status</div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
              ● New Customer
            </div>
          </div>
        </div>

        {/* Stepper progress bar */}
        <div className="flex items-center justify-center py-4 w-full max-w-xl mx-auto">
          <div className="relative flex items-center justify-between w-full">
            {/* Step 1: Billing */}
            <div className="flex flex-col items-center z-10">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-white shadow-md font-bold">
                <Check className="h-5 w-5 stroke-[2.5]" />
              </div>
              <span className="mt-2 text-xs font-semibold text-slate-800">Billing</span>
            </div>

            {/* Line 1 -> 3 */}
            <div className="absolute top-[18px] left-[15%] right-[15%] h-[2px] bg-slate-200" />

            {/* Step 3: Invoice */}
            <div className="flex flex-col items-center z-10">
              <div className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all ${
                activeStep === 3
                  ? "bg-slate-700 border-slate-700 text-white font-bold shadow-md"
                  : "border-muted bg-card text-muted-foreground font-semibold"
              }`}>
                3
              </div>
              <span className={`mt-2 text-xs font-semibold ${activeStep === 3 ? "text-slate-800" : "text-muted-foreground"}`}>Invoice</span>
            </div>
          </div>
        </div>

        {/* STEP 1: Billing Form */}
        {activeStep === 1 && (
          <form onSubmit={(e) => { e.preventDefault(); handleMoveToInvoice(); }} className="space-y-6 no-print">
            {/* Line Items Container */}
            <div className="space-y-4">
              {lineItems.map((item, index) => (
                <Card key={item.id} className="overflow-hidden border border-border shadow-sm bg-card relative">
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLineItem(item.id)}
                      className="absolute top-3 right-3 text-muted-foreground hover:text-destructive p-1 rounded hover:bg-muted"
                      title="Remove product"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}

                  <CardContent className="p-5 space-y-4">
                    {/* Product Selection row */}
                    <div className="grid gap-4 md:grid-cols-[1fr_auto] items-end">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-foreground">Select Product</label>
                        <Select
                          value={item.productName}
                          onValueChange={(val) => handleUpdateLineItem(item.id, { productName: val })}
                        >
                          <SelectTrigger className="bg-background">
                            <SelectValue placeholder="- select product to add -" />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.keys(productDatabase).map((pName) => (
                              <SelectItem key={pName} value={pName}>
                                {pName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {lineItems.length === 1 && (
                        <div className="flex items-center justify-center h-10 w-10 text-muted-foreground">
                          <Search className="h-5 w-5" />
                        </div>
                      )}
                    </div>

                    {/* Remarks field */}
                    <div className="space-y-2">
                      <Textarea
                        placeholder="Enter product remark here, if any.."
                        value={item.remark}
                        onChange={(e) => handleUpdateLineItem(item.id, { remark: e.target.value })}
                        rows={2}
                        className="bg-background resize-none text-sm"
                      />
                    </div>

                    {/* Stats numeric row */}
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7 pt-2 items-end">
                      <div className="space-y-1">
                        <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Base MRP</div>
                        <div className="font-bold text-foreground text-lg py-1.5">
                          ₹ {item.baseMrp.toLocaleString("en-IN")}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Discount (₹)</label>
                        <Input
                          type="number"
                          min="0"
                          value={item.discount || ""}
                          onChange={(e) => handleUpdateLineItem(item.id, { discount: Number(e.target.value) || 0 })}
                          className="bg-background h-9 text-sm"
                          placeholder="0"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Price</label>
                        <Input
                          type="number"
                          min="0"
                          value={item.price || ""}
                          onChange={(e) => handleUpdateLineItem(item.id, { price: Number(e.target.value) || 0 })}
                          className="bg-background h-9 text-sm"
                          placeholder="0"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Quantity</label>
                        <div className="flex items-center border rounded-md h-9 bg-background">
                          <button
                            type="button"
                            onClick={() => handleUpdateLineItem(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                            className="px-2.5 py-1 text-muted-foreground hover:text-foreground font-bold"
                          >
                            -
                          </button>
                          <span className="flex-1 text-center text-sm font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateLineItem(item.id, { quantity: item.quantity + 1 })}
                            className="px-2.5 py-1 text-muted-foreground hover:text-foreground font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">GST %</label>
                        <Select
                          value={String(item.gstRate)}
                          onValueChange={(val) => handleUpdateLineItem(item.id, { gstRate: Number(val) })}
                        >
                          <SelectTrigger className="bg-background h-9 text-xs">
                            <SelectValue placeholder="Rate" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5 %</SelectItem>
                            <SelectItem value="10">10 %</SelectItem>
                            <SelectItem value="12">12 %</SelectItem>
                            <SelectItem value="18">18 %</SelectItem>
                            <SelectItem value="28">28 %</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">GST Amt</div>
                        <div className="font-semibold text-foreground text-sm py-2">
                          ₹ {calculateLineGst(item).toLocaleString("en-IN")}
                        </div>
                      </div>

                      <div className="space-y-1 text-right">
                        <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Line Total</div>
                        <div className="font-extrabold text-foreground text-lg py-1.5">
                          ₹ {calculateLineTotal(item).toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Add More Products Button */}
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleAddLineItem}
                className="border-dashed border-2 hover:border-solid hover:bg-muted/40 font-bold px-8 py-5 rounded-lg flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                + Add More Products
              </Button>
            </div>

            {/* Two Column Section */}
            <div className="grid gap-6 md:grid-cols-5">
              {/* Payment Processing Card */}
              <div className="md:col-span-3">
                <Card className="overflow-hidden border border-border shadow-sm">
                  <div className="bg-muted/30 border-b px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                      <Banknote className="h-4 w-4 text-slate-600" />
                      Payment Processing
                    </div>
                  </div>
                  
                  <CardContent className="p-5 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground">SELECT METHOD</label>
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

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground">AMOUNT TO APPLY</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold">₹</span>
                          <Input
                            type="number"
                            value={applyAmount}
                            onChange={(e) => setApplyAmount(e.target.value)}
                            className="pl-7 bg-background h-10 text-sm font-medium"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        onClick={handleAddPayment}
                        className="bg-slate-700 text-white hover:bg-slate-800 font-bold px-6 h-10 flex-1 sm:flex-none"
                      >
                        + AddPayment
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleResetPayment}
                        className="border-slate-200 text-muted-foreground hover:bg-muted font-bold px-6 h-10 gap-1.5 flex-1 sm:flex-none"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reset Payment
                      </Button>
                    </div>

                    {/* Applied payment tags list */}
                    <div className="pt-4 border-t space-y-2">
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Applied:</div>
                      <div className="flex flex-wrap items-center gap-2">
                        {appliedPayments.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">No payments applied.</span>
                        ) : (
                          appliedPayments.map((p, idx) => (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="px-3 py-1.5 font-bold text-sm bg-slate-100 text-slate-700 border flex items-center gap-1.5 rounded shadow-sm"
                            >
                              ₹ {p.toLocaleString("en-IN")}
                              <button
                                type="button"
                                onClick={() => handleRemovePayment(idx)}
                                className="h-4 w-4 text-slate-400 hover:text-red-600 flex items-center justify-center rounded-full hover:bg-slate-200 transition-colors font-bold text-xs"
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

              {/* Final Breakdown Card */}
              <div className="md:col-span-2">
                <Card className="overflow-hidden border border-border shadow-sm bg-card">
                  <div className="bg-muted/30 border-b px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                      <Calculator className="h-4 w-4 text-slate-600" />
                      Final Breakdown
                    </div>
                  </div>
                  
                  <CardContent className="p-4 space-y-4">
                    {/* Line Total row */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground font-semibold">Line Total</span>
                      <span className="font-bold text-foreground">₹ {lineTotalMrp.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Discount row */}
                    <div className="flex items-center justify-between text-sm border-t pt-3">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground font-semibold">Total Discount</span>
                        <Select value={String(discountRate)} onValueChange={(val) => setDiscountRate(Number(val))}>
                          <SelectTrigger className="w-[75px] h-6 text-[10px] py-0 px-1.5 font-bold bg-muted/65 border">
                            <SelectValue placeholder="Rate" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">0%</SelectItem>
                            <SelectItem value="5">5%</SelectItem>
                            <SelectItem value="10">10%</SelectItem>
                            <SelectItem value="15">15%</SelectItem>
                            <SelectItem value="20">20%</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <span className="font-bold text-red-600">-₹{totalDiscount.toLocaleString("en-IN")}</span>
                    </div>

                    {/* GST INC row */}
                    <div className="flex items-center justify-between text-sm border-t pt-3">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground font-semibold">Total GST (INC)</span>
                        <Select value={String(gstRate)} onValueChange={(val) => setGstRate(Number(val))}>
                          <SelectTrigger className="w-[75px] h-6 text-[10px] py-0 px-1.5 font-bold bg-muted/65 border">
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
                    <div className="flex items-center justify-between text-sm border-t pt-3">
                      <span className="text-muted-foreground font-semibold">Other Charges (Shipping/Inst.)</span>
                      <div className="relative w-20">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-[10px] font-bold">₹</span>
                        <Input
                          value={otherCharges}
                          onChange={(e) => setOtherCharges(e.target.value)}
                          className="w-full text-right h-6 text-xs pl-5 pr-1.5 bg-muted/40 font-bold"
                        />
                      </div>
                    </div>

                    {/* Grand Total row */}
                    <div className="flex items-center justify-between border-t border-dashed pt-3">
                      <span className="text-base font-bold text-foreground">Grand Total</span>
                      <span className="text-xl font-extrabold text-foreground">₹ {grandTotal.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Paid row */}
                    <div className="flex items-center justify-between border-t pt-3">
                      <span className="text-sm font-semibold text-muted-foreground">Paid</span>
                      <span className="text-base font-bold text-foreground">₹ {totalPaid.toLocaleString("en-IN")}</span>
                    </div>

                    {/* Due Payment box row */}
                    <div className="rounded bg-slate-100 border p-3 flex items-center justify-between mt-2">
                      <span className="text-sm font-bold text-slate-800">Due Payment</span>
                      <span className="text-base font-extrabold text-slate-700">₹ {duePayment.toLocaleString("en-IN")}</span>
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
                asChild
                className="min-w-[100px] border-slate-200 text-muted-foreground"
              >
                <Link to="/customers/$id" params={{ id: customer.id }}>
                  Cancel
                </Link>
              </Button>
              <Button
                type="button"
                onClick={handleMoveToInvoice}
                className="bg-slate-700 hover:bg-slate-800 text-white font-bold flex items-center gap-2 px-5"
              >
                <FileText className="h-4 w-4" />
                Move to Invoice
              </Button>
            </div>
          </form>
        )}

        {/* STEP 3: Invoice Summary Receipt Screen */}
        {activeStep === 3 && (
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Checkmark Banner (Hidden in Print) */}
            <div className="flex flex-col items-center justify-center text-center space-y-3 no-print bg-emerald-500/5 border border-emerald-500/20 p-6 rounded-xl">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">Invoice Generated Successfully!</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  GST-compliant billing has been logged for this customer.
                </p>
              </div>
            </div>

            {/* Action buttons (Hidden in Print) */}
            <div className="flex flex-wrap items-center justify-between gap-3 no-print bg-muted/10 p-4 rounded-xl border">
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => window.print()}
                  className="font-bold gap-1.5 cursor-pointer text-xs"
                >
                  <Printer className="h-4 w-4" />
                  Print Invoice / Save PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    router.navigate({ to: "/customers/$id", params: { id: customer.id } });
                  }}
                  className="font-bold text-xs cursor-pointer"
                >
                  Go Back to Profile
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={duePayment <= 0 ? "success" : "warning"}>
                  {duePayment <= 0 ? "Paid" : "Outstanding Balance"}
                </StatusBadge>
              </div>
            </div>

            {/* Invoice Printable Card */}
            <Card className="border border-border/85 shadow-md bg-white text-slate-800 print-area p-8 sm:p-12 relative overflow-hidden">
              
              {/* Header Banner - Company Info */}
              <div className="flex flex-col md:flex-row justify-between items-start border-b pb-8 gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {branding.showLogoOnInvoice && branding.logoUrl ? (
                      <img
                        src={branding.logoUrl}
                        alt="Company Logo"
                        className="object-contain"
                        style={{ height: `${branding.logoHeight || 44}px`, maxWidth: "220px" }}
                      />
                    ) : (
                      <>
                        <div className="h-9 w-9 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-black text-lg shadow-sm">
                          {branding.companyName ? branding.companyName.charAt(0) : "S"}
                        </div>
                        <div className="leading-none">
                          <span className="text-lg font-black tracking-tight text-slate-900 block uppercase">
                            {branding.companyName || "SYNERGY"}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground tracking-widest block">
                            {branding.companyTagline || "SALES & SERVICE"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 space-y-0.5 pt-1">
                    <p className="flex items-center gap-1.5">
                      <Building className="h-3 w-3 text-slate-400" />
                      <span>{branding.addressLine1 || "Plot #44, Hitec City Phase 2"}</span>
                    </p>
                    {branding.addressLine2 && <p className="pl-4">{branding.addressLine2}</p>}
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3 text-slate-400" /> Phone: {branding.companyPhone || "+91 90000 12345"}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3 text-slate-400" /> Email: {branding.companyEmail || "billing@synergy.com"}
                    </p>
                    <p className="font-semibold text-slate-700 mt-1">
                      GSTIN: {branding.gstin || "36AAAAA1111A1Z1"}
                      {branding.panNumber && (
                        <span className="ml-2 font-normal text-slate-500">| PAN: {branding.panNumber}</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-left md:text-right space-y-2">
                  <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded">
                    TAX INVOICE
                  </span>
                  <h2 className="text-3xl font-black text-slate-900 leading-tight pt-1">{generatedInvoiceId}</h2>
                  
                  <div className="text-xs text-slate-500 space-y-1">
                    <p><span className="font-semibold text-slate-700">Invoice Date:</span> {new Date().toISOString().split("T")[0]}</p>
                    {duePayment > 0 && <p><span className="font-semibold text-slate-700">Due Date:</span> {dueDateValue}</p>}
                    <p><span className="font-semibold text-slate-700">Prepared By:</span> Billing Administrator</p>
                  </div>
                </div>
              </div>

              {/* Client / Customer Billing Information */}
              <div className="grid md:grid-cols-2 gap-6 py-8 border-b">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-2">BILLED TO (CUSTOMER DETAILS)</span>
                  <h4 className="text-base font-bold text-slate-900">{customer.name}</h4>
                  <div className="text-xs text-slate-500 space-y-0.5 mt-1">
                    <p><span className="font-semibold text-slate-700">Phone:</span> {customer.phone || "—"}</p>
                    <p><span className="font-semibold text-slate-700">Address:</span> {customer.city ? `${customer.city}, India` : "—"}</p>
                    <p>Status: Registered Member</p>
                  </div>
                </div>
                <div className="md:text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-2">PAYMENT TERMS</span>
                  <div className="text-xs text-slate-500 space-y-1">
                    <p><span className="font-semibold text-slate-700">Method:</span> {paymentMethod}</p>
                    <p><span className="font-semibold text-slate-700">Status:</span> {duePayment <= 0 ? "Paid In Full" : "Partially Settled"}</p>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="py-8">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-3">ITEMIZED CHARGES</span>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                        <th className="p-3 w-12 text-center">S.No</th>
                        <th className="p-3">Product / Service Description</th>
                        <th className="p-3 w-20 text-center">Qty</th>
                        <th className="p-3 w-32 text-right">Unit Rate (₹)</th>
                        <th className="p-3 w-36 text-right">Total Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lineItems.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="p-3 font-semibold text-slate-800">{item.productName}</td>
                          <td className="p-3 text-center font-medium">{item.quantity}</td>
                          <td className="p-3 text-right font-medium">₹ {item.price.toLocaleString("en-IN")}</td>
                          <td className="p-3 text-right font-semibold text-slate-900">₹ {(item.price * item.quantity).toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pricing Calculations Summaries */}
              <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-t pt-6">
                
                {/* Notes / Terms */}
                <div className="max-w-md space-y-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block">INVOICE NOTES</span>
                  {branding.invoiceNotes ? (
                    <p className="text-[10px] text-slate-500 whitespace-pre-line leading-relaxed">
                      {branding.invoiceNotes}
                    </p>
                  ) : (
                    <ul className="text-[10px] text-slate-500 list-decimal pl-4 space-y-1 leading-relaxed">
                      <li>This is a computer-generated tax invoice verified by authorized signatory.</li>
                      <li>Receipt is valid subject to realization of payments.</li>
                      <li>Manufacturer warranties apply directly as per standard terms.</li>
                    </ul>
                  )}
                  {branding.jurisdiction && (
                    <p className="text-[9px] text-slate-400 italic pt-1">
                      * {branding.jurisdiction}
                    </p>
                  )}
                </div>

                {/* Total Block */}
                <div className="w-full md:w-80 space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>Subtotal (Net Amount)</span>
                    <span className="font-semibold">₹ {subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  
                  {exchangeCredit > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-600">
                      <span>Exchange / Trade-in Discount</span>
                      <span>- ₹ {exchangeCredit.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-xs text-slate-500">
                    <span>CGST @ {(gstRate / 2)}%</span>
                    <span>₹ {Math.floor(gstAmount / 2).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-500">
                    <span>SGST @ {(gstRate / 2)}%</span>
                    <span>₹ {(gstAmount - Math.floor(gstAmount / 2)).toLocaleString("en-IN")}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-slate-500 border-b pb-2">
                    <span>Discount ({discountRate}%)</span>
                    <span>- ₹ {totalDiscount.toLocaleString("en-IN")}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-slate-800">
                    <span>Grand Total Billed</span>
                    <span className="font-bold">₹ {grandTotal.toLocaleString("en-IN")}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-emerald-600">
                    <span>Total Paid</span>
                    <span>₹ {totalPaid.toLocaleString("en-IN")}</span>
                  </div>

                  <div className="flex justify-between items-center text-base font-extrabold text-slate-900 pt-1 border-t">
                    <span>Balance Due</span>
                    <span className="text-primary text-lg">₹ {duePayment.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              {/* Remittance & Payment QR Code Section */}
              {branding.showBankDetailsOnInvoice && (
                <div className="my-6">
                  {branding.paymentDisplayMode === "upi_qr_only" ? (
                    // Mode 1: Only UPI QR Code with UPI ID (No bank account displayed)
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                          <Smartphone className="h-4 w-4 text-primary" /> Instant Scan & Pay via UPI
                        </span>
                        <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Instant Settlement
                        </span>
                      </div>
                      <UpiPaymentQrBox
                        upiId={branding.upiId || "synergybilling@hdfcbank"}
                        payeeName={branding.upiPayeeName || branding.companyName}
                        customQrUrl={branding.customUpiQrUrl}
                        sourceType={branding.upiQrSourceType}
                        size={110}
                        variant="standalone"
                      />
                    </div>
                  ) : branding.paymentDisplayMode === "both" ? (
                    // Mode 2: Both Bank Details & UPI QR Code side-by-side
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-200 pb-2 mb-3 gap-2">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                          <CreditCard className="h-4 w-4 text-primary" /> Payment Remittance: Bank Transfer & UPI Scan
                        </span>
                        {branding.upiId && (
                          <span className="text-[11px] font-semibold text-slate-700 bg-white px-2.5 py-0.5 rounded border border-slate-300">
                            UPI: <span className="font-mono text-primary font-bold">{branding.upiId}</span>
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                        <div className="lg:col-span-7 grid grid-cols-2 gap-3 text-[11px] text-slate-600">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">Bank Name</span>
                            <span className="font-bold text-slate-800">{branding.bankName || "HDFC Bank Ltd."}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">Account Number</span>
                            <span className="font-mono font-bold text-slate-800">{branding.accountNumber || "50200089123456"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">IFSC Code</span>
                            <span className="font-mono font-bold text-slate-800">{branding.ifscCode || "HDFC0000456"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">Branch</span>
                            <span className="font-medium text-slate-700 truncate block">{branding.branchName || "Main Branch"}</span>
                          </div>
                        </div>
                        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-4 flex items-center justify-center">
                          <UpiPaymentQrBox
                            upiId={branding.upiId || "synergybilling@hdfcbank"}
                            payeeName={branding.upiPayeeName || branding.companyName}
                            customQrUrl={branding.customUpiQrUrl}
                            sourceType={branding.upiQrSourceType}
                            size={95}
                            variant="inline"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Mode 3: Bank Account Wire Details Only
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                          <CreditCard className="h-4 w-4 text-primary" /> Bank Remittance / Wire Transfer (RTGS / NEFT / IMPS)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-600">
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-medium">Bank Name</span>
                          <span className="font-bold text-slate-800">{branding.bankName}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-medium">Account Number</span>
                          <span className="font-mono font-bold text-slate-800">{branding.accountNumber}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-medium">IFSC Code</span>
                          <span className="font-mono font-bold text-slate-800">{branding.ifscCode}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-medium">Branch</span>
                          <span className="font-medium text-slate-700 truncate block">{branding.branchName || "Main Branch"}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-12 pt-16 border-t mt-12 text-xs text-slate-500">
                <div>
                  <div className="h-14 border-b border-slate-300 w-48 flex items-end pb-1">
                    <span className="text-[11px] text-slate-400 italic">Client acknowledgment</span>
                  </div>
                  <p className="mt-2 font-bold text-slate-700">Customer Signature</p>
                  <p className="text-[10px]">Received goods in good working condition</p>
                </div>
                <div className="text-right flex flex-col items-end">
                  <div className="min-h-[56px] border-b border-slate-300 w-52 flex flex-col items-end justify-end pb-1 relative">
                    {branding.showSignatureOnInvoice && branding.signatureUrl ? (
                      <div className="relative flex items-center justify-end">
                        <img
                          src={branding.signatureUrl}
                          alt="Authorized Signature"
                          className="h-12 max-w-[170px] object-contain"
                        />
                        {branding.showStampOnInvoice && branding.stampUrl && (
                          <img
                            src={branding.stampUrl}
                            alt="Official Seal"
                            className="absolute -top-3 -right-3 h-12 w-12 object-contain opacity-80 pointer-events-none transform -rotate-12"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="h-8" />
                    )}
                  </div>
                  <p className="mt-2 font-bold text-slate-800">
                    {branding.signatoryName || "Synergy Sales Authority"}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {branding.signatoryDesignation || "Authorized signatory"}
                  </p>
                </div>
              </div>

            </Card>

          </div>
        )}
      </div>

      {/* Due Payment Prompt Dialog */}
      <Dialog open={isDuePromptOpen} onOpenChange={setIsDuePromptOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Outstanding Due Amount</DialogTitle>
            <DialogDescription>
              This invoice has a remaining due balance of <span className="font-bold text-foreground">₹{duePayment.toLocaleString("en-IN")}</span>. Please specify the date by which the payment should be made.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="due-date-picker" className="font-semibold text-sm">Expect Payment By</Label>
              <Input
                id="due-date-picker"
                type="date"
                value={dueDateValue}
                onChange={(e) => setDueDateValue(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                required
                className="bg-background"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsDuePromptOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => executeInvoiceGeneration(dueDateValue)} className="bg-slate-700 hover:bg-slate-800 text-white font-semibold">
              Confirm & Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
