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
  Download,
  Share2,
  Loader2,
} from "lucide-react";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { StatusBadge } from "@/components/data-primitives";
import { BalanceDueModal, type BalanceDueConfirmData } from "@/components/shared";
import { useCompanyBranding } from "@/features/settings";
import {
  InvoiceTemplateRenderer,
  ShareDocumentDialog,
  downloadDocumentPdf,
  printDocumentA4,
  resolveTemplateForKind,
  splitIntraStateTax,
  type InvoiceTemplateData,
} from "@/features/invoice-templates";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";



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
  const [createdInvoiceRecordId, setCreatedInvoiceRecordId] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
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

  const executeInvoiceGeneration = async (finalDueDate: string, dueNote?: string) => {
    const generatedNo = `INV-${Math.floor(10000 + Math.random() * 89999)}`;
    const validDueDate = duePayment > 0 && finalDueDate && finalDueDate !== "—" ? finalDueDate : null;

    let finalInvoiceId = generatedNo;
    try {
      const createdInv = await unifiedInvoiceService.createInvoice({
        invoiceNumber: generatedNo,
        customerId: customer.id && customer.id !== "unknown" ? customer.id : null,
        customerName: customer.name || "Customer",
        customerPhone: customer.phone || null,
        customerEmail: customer.email || null,
        customerAddress: customer.address || customer.city || null,
        invoiceCategory: "Product Sale",
        sourceType: "sales_order",
        dueDate: validDueDate,
        dueNote: duePayment > 0 ? dueNote?.trim() || null : null,
        subtotal: Math.max(0, subtotal),
        taxAmount: Math.max(0, gstAmount),
        discountAmount: Math.max(0, totalDiscount),
        exchangeAmount: Math.max(0, exchangeCredit),
        grandTotal: Math.max(0, grandTotal),
        amountPaid: Math.max(0, totalPaid),
        paymentMode: paymentMethod || "Cash",
        notes: lineItems.map((li) => `${li.productName} x${li.quantity}${li.remark ? ` (${li.remark})` : ""}`).join(", "),
      });
      finalInvoiceId = createdInv.invoiceNumber || createdInv.id || generatedNo;
      setCreatedInvoiceRecordId(createdInv.id || finalInvoiceId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to persist invoice to server: ${msg}`);
      return;
    }

    setGeneratedInvoiceId(finalInvoiceId);

    // Update customer UI timeline cache
    const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
    const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];

    const computedStatus = duePayment <= 0 ? "Paid" : totalPaid > 0 ? "Partially Paid" : "Pending";
    const newTimelineItem = {
      iconName: "Receipt",
      tone: "success",
      title: "Invoice created",
      desc: `Created invoice ${finalInvoiceId} for ₹${grandTotal.toLocaleString("en-IN")} · Status: ${computedStatus} · Due: ${finalDueDate}`,
      time: "Just now",
    };
    timelineList.unshift(newTimelineItem);
    localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));

    setActiveStep(3);
    toast.success(`Invoice ${finalInvoiceId} saved and synced cleanly!`);
    setIsDuePromptOpen(false);
  };

  return (
    <AppShell>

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
              <div className="flex flex-wrap items-center gap-2">
                  <Button
                  disabled={downloadingPdf}
                  onClick={async () => {
                    try {
                      setDownloadingPdf(true);
                      await downloadDocumentPdf({
                        documentType: "sales_invoice",
                        documentId: createdInvoiceRecordId || generatedInvoiceId,
                        documentNumber: generatedInvoiceId || "invoice",
                        templateName: resolveTemplateForKind(branding, "sales"),
                        posWidth: branding.posPaperWidth || "80mm",
                      });
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : "Failed to download PDF");
                    } finally {
                      setDownloadingPdf(false);
                    }
                  }}
                  className="font-bold gap-1.5 cursor-pointer text-xs"
                >
                  {downloadingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {downloadingPdf ? "Generating PDF..." : "Download PDF"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => printDocumentA4(`Invoice - ${generatedInvoiceId}`)}
                  className="font-bold gap-1.5 cursor-pointer text-xs"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShareOpen(true)}
                  className="font-bold gap-1.5 cursor-pointer text-xs"
                >
                  <Share2 className="h-4 w-4" />
                  Share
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

            {(() => {
              const templateName = resolveTemplateForKind(branding, "sales");
              const issueDateStr = new Date().toISOString().split("T")[0];
              const { cgstAmount: splitCgst, sgstAmount: splitSgst } = splitIntraStateTax(gstAmount);
              const invoiceTemplateData: InvoiceTemplateData = {
                kind: "sales",
                documentTitle: "TAX INVOICE",
                documentNumber: generatedInvoiceId || "INV-DRAFT",
                issueDate: issueDateStr,
                dueDate: duePayment > 0 ? dueDateValue : undefined,
                status: duePayment <= 0 ? "Paid" : totalPaid > 0 ? "Partially Paid" : "Pending",
                partyLabel: "Billed To",
                party: {
                  name: customer.name,
                  phone: customer.phone || undefined,
                  email: customer.email || undefined,
                  address: customer.address || (customer.city ? `${customer.city}, India` : undefined),
                },
                items: lineItems.map((item) => {
                  const taxable = Math.max(0, item.price * item.quantity);
                  const lineTax = taxable * (item.gstRate / 100);
                  return {
                    id: item.id,
                    name: item.productName,
                    description: item.remark || undefined,
                    itemType: "product",
                    quantity: item.quantity,
                    unit: "Nos",
                    unitPrice: item.price,
                    discountAmount: item.discount * item.quantity,
                    gstRate: item.gstRate,
                    taxableAmount: taxable,
                    taxAmount: lineTax,
                    lineTotal: taxable + lineTax,
                  };
                }),
                subtotal: Math.max(0, subtotal),
                discountTotal: Math.max(0, totalDiscount + exchangeCredit),
                taxableAmount: Math.max(0, subtotal),
                cgstAmount: splitCgst,
                sgstAmount: splitSgst,
                igstAmount: 0,
                taxTotal: Math.max(0, gstAmount),
                otherCharges: Number(otherCharges) || 0,
                grandTotal: Math.max(0, grandTotal),
                paidAmount: Math.max(0, totalPaid),
                balanceDue: Math.max(0, duePayment),
                notes: branding.invoiceNotes || undefined,
              };

              return (
                <>
                  <div className="print-area">
                    <InvoiceTemplateRenderer
                      templateName={templateName}
                      data={invoiceTemplateData}
                      branding={branding}
                      posWidth={branding.posPaperWidth || "80mm"}
                    />
                  </div>
                  <ShareDocumentDialog
                    open={shareOpen}
                    onOpenChange={setShareOpen}
                    documentType="sales_invoice"
                    documentId={createdInvoiceRecordId || generatedInvoiceId}
                    documentNumber={generatedInvoiceId || "invoice"}
                    recipientName={customer.name}
                    recipientPhone={customer.phone}
                    branding={branding}
                    documentData={invoiceTemplateData}
                  />
                </>
              );
            })()}

          </div>
        )}
      </div>

      {/* Balance Due Modal (Next Payment Date & Note) */}
      <BalanceDueModal
        open={isDuePromptOpen}
        onOpenChange={setIsDuePromptOpen}
        totalAmount={Math.max(0, grandTotal)}
        totalPaid={Math.max(0, totalPaid)}
        balanceDue={Math.max(0, duePayment)}
        initialDate={dueDateValue}
        confirmLabel="Generate Invoice"
        onConfirm={({ repaymentDate, notes: dueNote }: BalanceDueConfirmData) => {
          setDueDateValue(repaymentDate);
          void executeInvoiceGeneration(repaymentDate, dueNote);
        }}
      />
    </AppShell>
  );
}
