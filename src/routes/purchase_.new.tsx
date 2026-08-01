import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef } from "react";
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
  BarChart3,
  X,
  RotateCcw,
  User,
  Phone,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/purchase_/new")({
  head: () => ({
    meta: [
      { title: "Raise Purchase Order — Service360" },
      { name: "description", content: "Create a new purchase order for stock procurement." },
    ],
  }),
  component: NewPurchaseOrderPage,
});

/* ─────────────────────── Catalog Data ─────────────────────── */
const initialSuppliers = [
  { id: "SPL-001", name: "Kent RO Systems Ltd.", city: "Noida" },
  { id: "SPL-002", name: "Luminous Power Technologies", city: "Gurugram" },
  { id: "SPL-003", name: "Daikin Airconditioning India", city: "Neemrana" },
  { id: "SPL-004", name: "Hikvision Security India", city: "Mumbai" },
  { id: "SPL-005", name: "Blue Star Ltd.", city: "Pune" },
];

const catalogItems = [
  { id: "ITM-001", name: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", cost: 650, tax: 18 },
  { id: "ITM-002", name: "Solar Inverter 3kVA SineWave", sku: "PR-INV-3K", cost: 24500, tax: 12 },
  { id: "ITM-003", name: "Copper Tubing Coil 1/4\" (15m)", sku: "SP-COP-14", cost: 1800, tax: 18 },
  { id: "ITM-004", name: "Daikin Compressor 1.5TR R32", sku: "SP-COMP-15", cost: 8200, tax: 18 },
  { id: "ITM-005", name: "Cat6 LAN Network Cable 305m", sku: "SP-CAT6-305", cost: 6400, tax: 18 },
  { id: "ITM-006", name: "Hikvision CCTV Dome Camera 4MP", sku: "PR-CCTV-4M", cost: 1950, tax: 18 },
  { id: "ITM-007", name: "Lead Acid Tubular Battery 150Ah", sku: "PR-BAT-150", cost: 9800, tax: 12 },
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

/* ═══════════════════════ MAIN PAGE ═══════════════════════ */
function NewPurchaseOrderPage() {
  const router = useRouter();

  /* Load suppliers */
  const suppliers: any[] = (() => {
    if (typeof window === "undefined") return initialSuppliers;
    const s = localStorage.getItem("service360_suppliers");
    return s ? JSON.parse(s) : initialSuppliers;
  })();

  const today = new Date().toISOString().split("T")[0];

  /* ── Section 1: Vendor ── */
  const [supplierId, setSupplierId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [warehouse, setWarehouse] = useState("Bengaluru Main Warehouse");
  const [orderDate, setOrderDate] = useState(today);
  const isGuest = supplierId === "__guest__";

  /* ── Section 2: Line Items ── */
  const [items, setItems] = useState<LineItem[]>([
    { name: "", sku: "", cost: 0, qty: 1, tax: 18, subtotal: 0 },
  ]);

  /* ── Auto-populate from Request Order Conversion ── */
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedConverted = localStorage.getItem("converted_order_request");
      if (savedConverted) {
        try {
          const req = JSON.parse(savedConverted);
          if (req.supplierType === "Guest") {
            setSupplierId("__guest__");
            setGuestName(req.supplierName || "");
            setGuestPhone(req.guestPhone || "");
          } else {
            const foundSup = suppliers.find((s) => s.name === req.supplierName);
            if (foundSup) setSupplierId(foundSup.id);
          }

          if (req.items && req.items.length > 0) {
            const populatedLineItems = req.items.map((it: any) => {
              const matchedCatalog = catalogItems.find((cat) => cat.name === it.productName);
              const unitCost = matchedCatalog ? matchedCatalog.cost : 1000;
              const taxRate = matchedCatalog ? matchedCatalog.tax : 18;
              return {
                name: it.productName,
                sku: it.sku || matchedCatalog?.sku || "SKU-AUTO",
                cost: unitCost,
                qty: it.qty || 1,
                tax: taxRate,
                subtotal: unitCost * (it.qty || 1),
              };
            });
            setItems(populatedLineItems);
          }
          toast.success(`Loaded ${req.items?.length || 0} products from Request Order ${req.requestNo}`);
          localStorage.removeItem("converted_order_request");
        } catch (e) {
          console.error("Error populating converted request order:", e);
        }
      }
    }
  }, []);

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
      toast.info("Invoice file removed.");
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
  
  // Sum GST from individual line items proportionally discounted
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

  /* ── Build & persist PO ── */
  const buildAndSavePO = (status: "Draft" | "Placed") => {
    const existing: any[] = (() => {
      const s = localStorage.getItem("service360_purchase_orders");
      return s ? JSON.parse(s) : [];
    })();

    const supplierObj = isGuest
      ? { id: "__guest__", name: guestName || "Guest", city: "", phone: guestPhone }
      : suppliers.find((s) => s.id === supplierId) ?? { id: "", name: "Unknown", city: "" };

    const po = {
      id: `PO-${new Date().getFullYear()}-${String(existing.length + 1).padStart(3, "0")}`,
      supplierId: supplierObj.id,
      supplierName: supplierObj.name,
      supplierPhone: isGuest ? guestPhone : "",
      orderDate,
      warehouse,
      items,
      mrp,
      discountPct,
      discountAmt,
      gstAmt,
      otherCharges: otherAmt,
      subtotal: mrp,
      taxTotal: gstAmt,
      freight: otherAmt,
      grandTotal,
      payments: appliedPayments,
      totalPaid,
      duePayment,
      deliveryStatus: status,
      paymentStatus: totalPaid >= grandTotal ? "Paid" : totalPaid > 0 ? "Partially Paid" : "Unpaid",
      notes,
      invoiceFile: invoiceFile ? { name: invoiceFile.name, url: invoiceFile.url, type: invoiceFile.type } : null,
    };

    const updated = [po, ...existing];
    localStorage.setItem("service360_purchase_orders", JSON.stringify(updated));
    localStorage.setItem("service360_draft_preview_id", po.id);
    return po;
  };

  const handleSaveAsDraft = () => {
    if (!supplierId) { toast.error("Please select a supplier or choose Guest."); return; }
    const po = buildAndSavePO("Draft");
    toast.success(`Draft ${po.id} saved.`);
    router.navigate({ to: "/purchase/draft" });
  };

  const handleMoveToInvoice = () => {
    if (!supplierId) { toast.error("Please select a supplier or choose Guest."); return; }
    const hasItems = items.some((i) => i.name.trim());
    if (!hasItems) { toast.error("Add at least one item."); return; }
    const po = buildAndSavePO("Placed");
    toast.success(`Purchase Order ${po.id} placed!`);
    router.navigate({ to: "/purchase" });
  };

  /* ════════════════════ JSX ════════════════════ */
  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/purchase" })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">Raise Purchase Order</span>
        </div>
      }
      subtitle="Create a new procurement order — fill vendor details, add items, apply payments and place or draft."
    >
      <div className="space-y-5 pb-28">

        {/* ──────────────────────────────────── */}
        {/* SECTION 1: Vendor & Logistics        */}
        {/* ──────────────────────────────────── */}
        <SectionCard icon={Building2} title="1. Vendor & Logistics" accentClass="bg-primary/5 text-primary">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Supplier select */}
            <div className="sm:col-span-2 lg:col-span-1">
              <FL label="Supplier / Vendor" required>
                <Select value={supplierId} onValueChange={setSupplierId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__guest__">
                      <span className="flex items-center gap-2 font-semibold text-primary">
                        <User className="h-3.5 w-3.5" /> As a Guest
                      </span>
                    </SelectItem>
                    {suppliers.map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} — {s.city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>
            </div>

            {/* Guest fields — shown only when Guest selected */}
            {isGuest && (
              <>
                <FL label="Guest Name" required>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter name…"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FL>
                <FL label="Guest Phone Number" required>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="+91 XXXXX XXXXX"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FL>
              </>
            )}

            {/* Warehouse */}
            <FL label="Destination Warehouse" required>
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
            <FL label="Order Date" required>
              <Input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </FL>
          </div>
        </SectionCard>

        {/* ──────────────────────────────────── */}
        {/* SECTION 2: Line Items               */}
        {/* ──────────────────────────────────── */}
        <SectionCard icon={ClipboardList} title="2. Procurement Line Items" accentClass="bg-emerald-500/5 text-emerald-700">
          <div className="space-y-3">
            {/* Column headers */}
            <div className="hidden md:grid md:grid-cols-12 gap-2 px-1">
              <div className="col-span-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Product / Item Name</div>
              <div className="col-span-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">SKU</div>
              <div className="col-span-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Unit Cost (₹) <span className="normal-case font-normal">(optional)</span></div>
              <div className="col-span-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Qty</div>
              <div className="col-span-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">GST (%)</div>
              <div className="col-span-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Subtotal</div>
              <div className="col-span-1" />
            </div>

            {/* Item rows */}
            {items.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border/50 bg-muted/30 p-3 space-y-3"
              >
                {/* Catalog quick-select (full row) */}
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                    Quick-fill from Catalog (optional)
                  </span>
                  <Select
                    value=""
                    onValueChange={(v) => fillFromCatalog(idx, v)}
                  >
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

                {/* Main fields row */}
                <div className="grid grid-cols-12 gap-2 items-end">
                  {/* Product Name — 3 cols */}
                  <div className="col-span-12 md:col-span-3">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">Product Name</span>
                    <Input
                      placeholder="Enter product / item name…"
                      value={item.name}
                      onChange={(e) => updateItem(idx, "name", e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>

                  {/* SKU — 2 cols */}
                  <div className="col-span-6 md:col-span-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">SKU</span>
                    <Input
                      placeholder="SKU…"
                      value={item.sku}
                      onChange={(e) => updateItem(idx, "sku", e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  {/* Unit Cost — 2 cols */}
                  <div className="col-span-6 md:col-span-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">Unit Cost (₹)</span>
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

                  {/* Qty — 1 col */}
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

                  {/* GST (%) — 2 cols */}
                  <div className="col-span-4 md:col-span-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 md:hidden">GST (%)</span>
                    <Select value={String(item.tax)} onValueChange={(v) => updateItem(idx, "tax", Number(v))}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="12">12%</SelectItem>
                        <SelectItem value="18">18%</SelectItem>
                        <SelectItem value="28">28%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Subtotal — 1 col */}
                  <div className="col-span-4 md:col-span-1 flex items-center justify-end h-9">
                    <span className="text-sm font-bold text-foreground">
                      ₹{item.subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Delete — 1 col */}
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

            {/* Add item */}
            <Button
              variant="outline"
              size="sm"
              className="w-full h-9 text-xs border-dashed gap-1.5 hover:bg-muted/50 cursor-pointer"
              onClick={addItem}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Another Item
            </Button>
          </div>
        </SectionCard>

        {/* ──────────────────────────────────── */}
        {/* SECTION 3: Remarks                  */}
        {/* ──────────────────────────────────── */}
        <SectionCard icon={MessageSquare} title="3. Remarks & Internal Notes" accentClass="bg-amber-500/5 text-amber-700">
          <Textarea
            placeholder="Enter procurement notes, special delivery instructions, PO terms, or internal remarks…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </SectionCard>

        {/* ──────────────────────────────────── */}
        {/* SECTION 4: Payment + Final Breakdown */}
        {/* ──────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* ── Payment Processing (left, 3 cols) ── */}
          <div className="lg:col-span-3">
            <SectionCard icon={CreditCard} title="Payment Processing" accentClass="bg-blue-500/5 text-blue-700">
              <div className="space-y-4">
                {/* Method + Amount row */}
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

                {/* Action buttons */}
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

                {/* Applied payments chips */}
                {appliedPayments.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Applied Payments:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {appliedPayments.map((p, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-1.5 bg-muted/60 border border-border/60 rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          <span>₹{p.amount.toLocaleString("en-IN")}</span>
                          <span className="text-muted-foreground">· {p.method}</span>
                          <button
                            onClick={() => removePayment(i)}
                            className="ml-1 text-muted-foreground hover:text-destructive transition-colors"
                          >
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
                    Upload Invoice Image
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
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleReplaceFile}
                            className="h-7 text-[10px] px-2.5 font-bold cursor-pointer"
                          >
                            Replace
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleRemoveFile}
                            className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Preview for images */}
                      {invoiceFile.type.startsWith("image/") && (
                        <div className="relative aspect-video rounded-md overflow-hidden border bg-black/5 max-h-32 flex items-center justify-center">
                          <img
                            src={invoiceFile.url}
                            alt="Invoice Preview"
                            className="h-full w-auto object-contain"
                          />
                        </div>
                      )}

                      {/* PDF notice */}
                      {invoiceFile.type === "application/pdf" && (
                        <div className="text-[10px] text-muted-foreground bg-muted/50 p-2 rounded flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span>PDF Document attached and ready to save.</span>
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
                        "border border-dashed rounded-lg p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors duration-200",
                        dragOver
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border hover:border-primary/50 hover:bg-muted/40 text-muted-foreground"
                      )}
                    >
                      <Upload className="h-6 w-6 mb-2 text-muted-foreground" />
                      <span className="text-xs font-semibold text-foreground/85">
                        Drag & drop your invoice file here, or <span className="text-primary hover:underline">browse</span>
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-1">
                        Supports: JPG, PNG, PDF (up to 5MB)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </SectionCard>
          </div>

          {/* ── Final Breakdown (right, 2 cols) ── */}
          <div className="lg:col-span-2">
            <SectionCard icon={BarChart3} title="Final Breakdown" accentClass="bg-primary/5 text-primary">
              <div className="space-y-0">
                {/* MRP */}
                <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                  <span className="text-sm text-muted-foreground">MRP</span>
                  <span className="text-sm font-semibold">₹{mrp.toLocaleString("en-IN")}</span>
                </div>

                {/* Discount */}
                <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Total Discount</span>
                    <div className="flex items-center gap-1">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={discountPct}
                        onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                        className="h-6 w-12 text-[11px] px-1.5 text-center border-border/60"
                      />
                      <span className="text-[10px] text-muted-foreground">%</span>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-destructive">
                    {discountAmt > 0 ? `-₹${discountAmt.toLocaleString("en-IN")}` : "—"}
                  </span>
                </div>

                {/* GST */}
                <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                  <span className="text-sm text-muted-foreground">Total GST (Itemized)</span>
                  <span className="text-sm font-semibold">₹{gstAmt.toLocaleString("en-IN")}</span>
                </div>

                {/* Other charges */}
                <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                  <span className="text-sm text-muted-foreground">Other Charges (Shipping/Inst.)</span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground">₹</span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={otherCharges === 0 ? "0" : otherCharges}
                      onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
                      className="h-7 w-20 text-xs text-right border-border/60"
                    />
                  </div>
                </div>

                {/* Grand Total */}
                <div className="flex justify-between items-center py-3 border-b border-border/60">
                  <span className="text-base font-bold">Grand Total</span>
                  <span className="text-base font-bold text-primary">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Paid */}
                <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                  <span className="text-sm text-muted-foreground">Paid</span>
                  <span className="text-sm font-semibold text-success">
                    ₹{totalPaid.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Due Payment */}
                <div className="flex justify-between items-center mt-2 px-3 py-2.5 rounded-lg border border-border/60 bg-muted/30">
                  <span className="text-sm font-bold">Due Payment</span>
                  <span className={cn(
                    "text-sm font-bold",
                    duePayment > 0 ? "text-destructive" : "text-success"
                  )}>
                    ₹{duePayment.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────── */}
      {/* Sticky Bottom Action Bar        */}
      {/* ──────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur border-t border-border/60 px-6 py-3.5 flex items-center justify-between gap-3 shadow-lg">
        <Button
          variant="ghost"
          className="gap-2 text-muted-foreground cursor-pointer"
          onClick={() => router.navigate({ to: "/purchase" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="gap-2 cursor-pointer border-border/70 px-6 h-10 font-semibold"
            onClick={handleSaveAsDraft}
          >
            <Save className="h-4 w-4" />
            Save In Draft
          </Button>

          <Button
            className="gap-2 cursor-pointer px-7 h-10 font-semibold bg-[#1a2744] hover:bg-[#1a2744]/90 shadow-md"
            onClick={handleMoveToInvoice}
          >
            <FileText className="h-4 w-4" />
            Move to Invoice
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
