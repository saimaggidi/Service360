import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useMemo, useRef, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  FileText,
  Building2,
  ClipboardList,
  MessageSquare,
  CreditCard,
  X,
  RotateCcw,
  User,
  Phone,
  Image as ImageIcon,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { customers as defaultCustomers } from "@/lib/mock-data";

export const Route = createFileRoute("/billing_/new")({
  head: () => ({
    meta: [
      { title: "Create New Invoice — Service360" },
      { name: "description", content: "Create a new sales invoice for customer dispatch." },
    ],
  }),
  component: NewInvoicePage,
});

/* ─────────────────────── Catalog Data ─────────────────────── */
const catalogItems = [
  { id: "ITM-001", name: "AquaPure RO Purifier X7", sku: "AP-X7", cost: 18500, tax: 18 },
  { id: "ITM-002", name: "SolarMax 5kW Panel Kit", sku: "SM-5K", cost: 285000, tax: 12 },
  { id: "ITM-003", name: "GuardEye 4MP Dome Camera", sku: "GE-4MD", cost: 4200, tax: 18 },
  { id: "ITM-004", name: "CoolBreeze 2 Ton Split AC", sku: "CB-2T", cost: 42000, tax: 18 },
  { id: "ITM-005", name: "MediScan Ultrasound Pro", sku: "MS-USP", cost: 1250000, tax: 18 },
  { id: "ITM-006", name: "PowerSafe 5KVA UPS", sku: "PS-5K", cost: 68000, tax: 18 }
];

const paymentMethods = ["Cash Payment", "UPI / QR", "Bank Transfer", "Cheque", "Corporate Card", "Credit (Net 30)"];

type LineItem = { name: string; sku: string; cost: number; qty: number; tax: number; subtotal: number };
type AppliedPayment = { method: string; amount: number };

/* ──────────────── Section Card component ──────────────── */
function SectionCard({
  icon: Icon,
  title,
  accentClass,
  children,
}: {
  icon: any;
  title: string;
  accentClass: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-0">
        <div className={cn("flex items-center gap-2.5 px-5 py-3.5 border-b border-border/60", accentClass)}>
          <Icon className="h-4 w-4 shrink-0" />
          <span className="text-xs font-black uppercase tracking-widest">{title}</span>
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}

/* ─────────────────── Field label helper ─────────────────── */
function FL({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground/70">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function NewInvoicePage() {
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];

  // Load customers list
  const [customers, setCustomers] = useState<any[]>([]);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      if (saved) {
        setCustomers(JSON.parse(saved));
      } else {
        const mapped = defaultCustomers.map(c => ({ id: c.id, name: c.name, phone: c.phone || "+91 90000 12345" }));
        setCustomers(mapped);
      }
    }
  }, []);

  /* ── Section 1: Customer Details ── */
  const [customerId, setCustomerId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [warehouse, setWarehouse] = useState("Bengaluru Main Warehouse");
  const [orderDate, setOrderDate] = useState(today);
  const isGuest = customerId === "__guest__";

  /* ── Section 2: Line Items ── */
  const [items, setItems] = useState<LineItem[]>([
    { name: "", sku: "", cost: 0, qty: 1, tax: 18, subtotal: 0 },
  ]);

  const updateItem = (idx: number, field: keyof LineItem, value: any) => {
    const updated = items.map((item, i) => {
      if (i !== idx) return item;
      const next = { ...item, [field]: value };
      next.subtotal = next.cost * next.qty;
      return next;
    });
    setItems(updated);
  };

  const fillFromCatalog = (idx: number, catalogId: string) => {
    const cat = catalogItems.find((c) => c.id === catalogId);
    if (!cat) return;
    const updated = items.map((item, i) => {
      if (i !== idx) return item;
      return { ...item, name: cat.name, sku: cat.sku, cost: cat.cost, tax: cat.tax, subtotal: cat.cost * item.qty };
    });
    setItems(updated);
  };

  const addItem = () => setItems([...items, { name: "", sku: "", cost: 0, qty: 1, tax: 18, subtotal: 0 }]);
  const removeItem = (idx: number) => {
    if (items.length === 1) { toast.warning("At least one item is required."); return; }
    setItems(items.filter((_, i) => i !== idx));
  };

  /* ── Section 3: Remarks ── */
  const [notes, setNotes] = useState("");

  /* ── Section 4: Payment ── */
  const [payMethod, setPayMethod] = useState("Cash Payment");
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [appliedPayments, setAppliedPayments] = useState<AppliedPayment[]>([]);

  /* ── Upload Invoice Image states and handlers ── */
  const [invoiceFile, setInvoiceFile] = useState<{ name: string; url: string; type: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Unsupported file format. Please upload JPG, PNG, or PDF.");
      return;
    }
    const url = URL.createObjectURL(file);
    setInvoiceFile({
      name: file.name,
      url: url,
      type: file.type,
    });
    toast.success(`File "${file.name}" uploaded successfully.`);
  };

  const handleRemoveFile = () => {
    if (invoiceFile) {
      URL.revokeObjectURL(invoiceFile.url);
      setInvoiceFile(null);
      toast.info("Invoice attachment file removed.");
    }
  };

  const handleReplaceFile = () => {
    fileInputRef.current?.click();
  };

  const addPayment = () => {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) { toast.error("Enter a valid amount."); return; }
    setAppliedPayments([...appliedPayments, { method: payMethod, amount: amt }]);
    setPayAmount("");
    toast.success(`₹${amt.toLocaleString("en-IN")} (${payMethod}) added.`);
  };

  const removePayment = (idx: number) =>
    setAppliedPayments(appliedPayments.filter((_, i) => i !== idx));

  /* ── Breakdown calculations ── */
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number | "">(0);

  const mrp = useMemo(() => items.reduce((s, i) => s + i.subtotal, 0), [items]);
  const discountAmt = useMemo(() => Math.round(mrp * discountPct / 100), [mrp, discountPct]);
  const taxableAmt = mrp - discountAmt;
  
  const gstAmt = useMemo(() => {
    return items.reduce((sum, item) => {
      const itemDiscount = item.subtotal * discountPct / 100;
      const itemTaxable = item.subtotal - itemDiscount;
      return sum + Math.round(itemTaxable * (item.tax || 0) / 100);
    }, 0);
  }, [items, discountPct]);

  const otherAmt = Number(otherCharges) || 0;
  const grandTotal = taxableAmt + gstAmt + otherAmt;
  const totalPaid = useMemo(() => appliedPayments.reduce((s, p) => s + p.amount, 0), [appliedPayments]);
  const duePayment = Math.max(0, grandTotal - totalPaid);

  /* ── Save Invoice Logic ── */
  const saveInvoice = (status: "Draft" | "Paid" | "Partial" | "Unpaid") => {
    const customerObj = isGuest
      ? { name: guestName || "Guest Customer", phone: guestPhone }
      : (() => {
          const found = customers.find(c => c.id === customerId);
          return found ? { name: found.name, phone: found.phone } : { name: "Guest Customer", phone: "" };
        })();

    const invoiceId = `INV-${Math.floor(9000 + Math.random() * 1000)}`;
    
    // Determine exact payment status based on applied amounts
    const finalStatus = status === "Draft" 
      ? "Draft" 
      : totalPaid >= grandTotal 
        ? "Paid" 
        : totalPaid > 0 
          ? "Partial" 
          : "Unpaid";

    const newInvoice = {
      id: invoiceId,
      customer: customerObj.name,
      date: orderDate,
      amount: grandTotal,
      paid: totalPaid,
      status: finalStatus,
      due: duePayment > 0 ? new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] : "—",
      warehouse,
      items,
      mrp,
      discountPct,
      discountAmt,
      gstAmt,
      otherCharges: otherAmt,
      payments: appliedPayments,
      notes,
      attachmentFile: invoiceFile ? { name: invoiceFile.name, url: invoiceFile.url } : null
    };

    if (typeof window !== "undefined") {
      // 1. Save individual invoice
      localStorage.setItem(`invoice_${invoiceId}`, JSON.stringify(newInvoice));

      // 2. Add to invoices list
      const savedList = localStorage.getItem("invoices_list");
      const list = savedList ? JSON.parse(savedList) : [];
      list.unshift(newInvoice);
      localStorage.setItem("invoices_list", JSON.stringify(list));
    }

    return newInvoice;
  };

  const handleSaveAsDraft = () => {
    if (!customerId) { toast.error("Please select a customer or choose Guest."); return; }
    const inv = saveInvoice("Draft");
    toast.success(`Draft Invoice ${inv.id} saved.`);
    router.navigate({ to: "/billing" });
  };

  const handleGenerateInvoice = () => {
    if (!customerId) { toast.error("Please select a customer or choose Guest."); return; }
    const hasItems = items.some((i) => i.name.trim());
    if (!hasItems) { toast.error("Add at least one product line item."); return; }
    const inv = saveInvoice("Unpaid");
    toast.success(`Invoice ${inv.id} created successfully!`);
    router.navigate({ to: "/billing" });
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/billing" })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">Create Sales Invoice</span>
        </div>
      }
      subtitle="Issue a new GST-compliant sales invoice — select customer, configure products, process payments."
    >
      <div className="space-y-5 pb-28">

        {/* SECTION 1: Customer Details */}
        <SectionCard icon={Building2} title="1. Customer & Warehouse Logistics" accentClass="bg-primary/5 text-primary">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {/* Customer Select */}
            <div className="sm:col-span-2 lg:col-span-1">
              <FL label="Customer Account" required>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger><SelectValue placeholder="Select existing customer…" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__guest__">
                      <span className="flex items-center gap-2 font-semibold text-primary">
                        <User className="h-3.5 w-3.5" /> As a Guest (Walk-in)
                      </span>
                    </SelectItem>
                    {customers.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>
            </div>

            {/* Guest Fields */}
            {isGuest && (
              <>
                <FL label="Customer Name" required>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter customer name…"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FL>
                <FL label="Customer Phone Number" required>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter phone number…"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FL>
              </>
            )}

            {/* Warehouse */}
            <FL label="Distribution Warehouse" required>
              <Select value={warehouse} onValueChange={setWarehouse}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bengaluru Main Warehouse">Bengaluru Main Warehouse</SelectItem>
                  <SelectItem value="Hyderabad Regional Hub">Hyderabad Regional Hub</SelectItem>
                  <SelectItem value="Chennai Regional Warehouse">Chennai Regional Warehouse</SelectItem>
                  <SelectItem value="Pune Distribution Centre">Pune Distribution Centre</SelectItem>
                  <SelectItem value="Delhi NCR Stockroom">Delhi NCR Stockroom</SelectItem>
                </SelectContent>
              </Select>
            </FL>

            {/* Order Date */}
            <FL label="Invoice Date" required>
              <Input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </FL>

          </div>
        </SectionCard>

        {/* SECTION 2: Product Requirement Line Items */}
        <SectionCard icon={ClipboardList} title="2. Product / Service Line Items" accentClass="bg-emerald-500/5 text-emerald-700">
          <div className="space-y-3">
            {/* Headers */}
            <div className="hidden md:grid md:grid-cols-12 gap-2 px-1">
              <div className="col-span-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Product / Item Name</div>
              <div className="col-span-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">SKU</div>
              <div className="col-span-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Unit Cost (₹)</div>
              <div className="col-span-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Qty</div>
              <div className="col-span-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">GST (%)</div>
              <div className="col-span-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Subtotal</div>
              <div className="col-span-1" />
            </div>

            {/* Item Rows */}
            {items.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-border/50 bg-muted/30 p-3 space-y-3">
                {/* Catalog Fill Option */}
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                    Quick-fill from Catalog (optional)
                  </span>
                  <Select value="" onValueChange={(v) => fillFromCatalog(idx, v)}>
                    <SelectTrigger className="h-8 text-xs text-muted-foreground">
                      <SelectValue placeholder="Select catalog item to auto-fill fields…" />
                    </SelectTrigger>
                    <SelectContent>
                      {catalogItems.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} — ₹{c.cost.toLocaleString("en-IN")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Main Inputs Row */}
                <div className="grid grid-cols-12 gap-2 items-end">
                  
                  {/* Product Name */}
                  <div className="col-span-12 md:col-span-3">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">Product Name</span>
                    <Input
                      placeholder="Enter product / service name…"
                      value={item.name}
                      onChange={(e) => updateItem(idx, "name", e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>

                  {/* SKU */}
                  <div className="col-span-6 md:col-span-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">SKU</span>
                    <Input
                      placeholder="SKU…"
                      value={item.sku}
                      onChange={(e) => updateItem(idx, "sku", e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  {/* Cost */}
                  <div className="col-span-6 md:col-span-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">Unit Price (₹)</span>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">₹</span>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={item.cost === 0 ? "" : item.cost}
                        onChange={(e) => updateItem(idx, "cost", Number(e.target.value) || 0)}
                        className="h-9 text-xs pl-6"
                      />
                    </div>
                  </div>

                  {/* Qty */}
                  <div className="col-span-4 md:col-span-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">Qty</span>
                    <Input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) => updateItem(idx, "qty", Math.max(1, Number(e.target.value)))}
                      className="h-9 text-xs text-center"
                    />
                  </div>

                  {/* GST */}
                  <div className="col-span-4 md:col-span-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">GST (%)</span>
                    <Select value={String(item.tax)} onValueChange={(v) => updateItem(idx, "tax", Number(v))}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="12">12%</SelectItem>
                        <SelectItem value="18">18%</SelectItem>
                        <SelectItem value="28">28%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Subtotal */}
                  <div className="col-span-4 md:col-span-1 flex items-center justify-end h-9">
                    <span className="text-sm font-bold text-foreground">
                      ₹{item.subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Delete */}
                  <div className="col-span-4 md:col-span-1 flex justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive hover:bg-destructive/10 shrink-0"
                      onClick={() => removeItem(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                </div>
              </div>
            ))}

            {/* Add Line Item */}
            <Button
              variant="outline"
              size="sm"
              className="w-full h-9 text-xs border-dashed gap-1.5 hover:bg-muted/50 cursor-pointer"
              onClick={addItem}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Another Line Item
            </Button>

          </div>
        </SectionCard>

        {/* SECTION 3: Remarks */}
        <SectionCard icon={MessageSquare} title="3. Remarks & Notes" accentClass="bg-amber-500/5 text-amber-700">
          <Textarea
            placeholder="Enter customer special instructions, delivery conditions, billing notes, remarks..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </SectionCard>

        {/* SECTION 4: Payment + Final Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          
          {/* Payment Processing */}
          <div className="lg:col-span-3">
            <SectionCard icon={CreditCard} title="Payment Processing" accentClass="bg-blue-500/5 text-blue-700">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FL label="Select Method">
                    <Select value={payMethod} onValueChange={setPayMethod}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {paymentMethods.map((m) => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FL>

                  <FL label="Amount to Apply">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-medium">₹</span>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0.00"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value === "" ? "" : Number(e.target.value))}
                        className="pl-6"
                      />
                    </div>
                  </FL>
                </div>

                <div className="flex gap-3">
                  <Button
                    className="gap-2 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white font-semibold px-6 cursor-pointer"
                    onClick={addPayment}
                  >
                    <Plus className="h-4 w-4" />
                    Add Payment
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 cursor-pointer border-border/70"
                    onClick={() => setAppliedPayments([])}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset Payment
                  </Button>
                </div>

                {appliedPayments.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Applied Payments:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {appliedPayments.map((p, i) => (
                        <div key={i} className="flex items-center gap-1.5 bg-muted/60 border border-border/60 rounded-lg px-3 py-1.5 text-xs font-semibold">
                          <span>₹{p.amount.toLocaleString("en-IN")}</span>
                          <span className="text-muted-foreground">· {p.method}</span>
                          <button onClick={() => removePayment(i)} className="ml-1 text-muted-foreground hover:text-destructive transition-colors">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Upload Invoice Image */}
                <div className="pt-4 border-t border-border/40 space-y-3">
                  <span className="text-xs font-semibold text-foreground/70 block">
                    Upload Dispatch / Challan Attachment
                  </span>

                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/jpeg,image/png,application/pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileChange(e.target.files[0]);
                      }
                    }}
                  />

                  {invoiceFile ? (
                    <div className="rounded-lg border border-border/60 p-3 bg-muted/40 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          {invoiceFile.type.startsWith("image/") ? (
                            <ImageIcon className="h-5 w-5 text-primary shrink-0" />
                          ) : (
                            <FileText className="h-5 w-5 text-primary shrink-0" />
                          )}
                          <span className="text-xs font-medium truncate text-foreground/80">{invoiceFile.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button variant="outline" size="sm" onClick={handleReplaceFile} className="h-7 text-[10px] px-2.5 font-bold cursor-pointer">Replace</Button>
                          <Button variant="ghost" size="icon" onClick={handleRemoveFile} className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      {invoiceFile.type.startsWith("image/") && (
                        <div className="relative aspect-video w-full rounded-md border overflow-hidden bg-muted/30 max-h-36">
                          <img src={invoiceFile.url} className="h-full w-full object-cover" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "border-2 border-dashed border-border/80 rounded-lg p-5 flex flex-col items-center justify-center gap-1.5 bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors",
                        dragOver && "border-primary bg-primary/5"
                      )}
                    >
                      <Upload className="h-5 w-5 text-muted-foreground" />
                      <span className="text-xs font-semibold">Drag & drop receipt/document here or <span className="text-primary underline">browse</span></span>
                      <span className="text-[10px] text-muted-foreground">Supported: JPG, PNG, PDF up to 10MB</span>
                    </div>
                  )}
                </div>

              </div>
            </SectionCard>
          </div>

          {/* Final Breakdown */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3.5 bg-primary/5 text-primary border-b border-border/60">
                <span className="text-xs font-black uppercase tracking-widest">Final Bill Breakdown</span>
              </div>
              <CardContent className="p-5 space-y-4">
                
                {/* MRP */}
                <div className="flex justify-between items-center text-sm font-semibold">
                  <span className="text-muted-foreground">Subtotal Gross Value</span>
                  <span className="text-foreground">₹{mrp.toLocaleString("en-IN")}</span>
                </div>

                {/* Discount */}
                <div className="space-y-1.5 pt-2 border-t border-border/40">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Apply Discount (%)</span>
                    <span className="font-bold text-foreground/80">{discountPct}%</span>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={discountPct === 0 ? "" : discountPct}
                    onChange={(e) => setDiscountPct(Math.min(100, Math.max(0, Number(e.target.value)) || 0))}
                    placeholder="0"
                    className="h-8 text-xs"
                  />
                  {discountAmt > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-600 font-bold">
                      <span>Discount Saved Amount</span>
                      <span>- ₹{discountAmt.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                </div>

                {/* Taxable */}
                <div className="flex justify-between items-center text-xs pt-2 border-t border-border/40 font-semibold">
                  <span className="text-muted-foreground">Taxable Value</span>
                  <span className="text-foreground">₹{taxableAmt.toLocaleString("en-IN")}</span>
                </div>

                {/* GST */}
                <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground">
                  <span>Calculated GST Tax</span>
                  <span className="text-foreground">₹{gstAmt.toLocaleString("en-IN")}</span>
                </div>

                {/* Other Charges */}
                <div className="space-y-1.5 pt-2 border-t border-border/40">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Other / Delivery Charges (₹)</span>
                    <span className="font-bold text-foreground/80">₹{otherAmt}</span>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    value={otherCharges === 0 ? "" : otherCharges}
                    onChange={(e) => setOtherCharges(e.target.value === "" ? "" : Number(e.target.value) || 0)}
                    placeholder="0.00"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Grand Total */}
                <div className="flex justify-between items-center text-sm font-extrabold pt-3 border-t border-border/80 text-foreground">
                  <span>Grand Total</span>
                  <span className="text-primary text-base">₹{grandTotal.toLocaleString("en-IN")}</span>
                </div>

                {/* Paid */}
                <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground pt-1">
                  <span>Amount Paid</span>
                  <span className="text-emerald-600">₹{totalPaid.toLocaleString("en-IN")}</span>
                </div>

                {/* Due */}
                <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground border-b pb-3">
                  <span>Balance Due</span>
                  <span className={duePayment > 0 ? "text-destructive font-bold" : "text-muted-foreground"}>
                    ₹{duePayment.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-1 gap-2 pt-2">
                  <Button
                    onClick={handleGenerateInvoice}
                    className="w-full bg-primary hover:bg-primary/95 text-white font-bold h-10 cursor-pointer shadow-md gap-1.5"
                  >
                    <Save className="h-4 w-4" />
                    Save & Generate Invoice
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleSaveAsDraft}
                    className="w-full border-border/70 hover:bg-muted font-bold h-9 cursor-pointer gap-1.5"
                  >
                    Save as Draft
                  </Button>
                </div>

              </CardContent>
            </Card>
          </div>

        </div>

      </div>
    </AppShell>
  );
}
