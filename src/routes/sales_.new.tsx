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

export const Route = createFileRoute("/sales_/new")({
  head: () => ({
    meta: [
      { title: "Create New Sales Order — Service360" },
      { name: "description", content: "Place a new customer sales order and record downstream deliverables." },
    ],
  }),
  component: NewSalesOrderPage,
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

const paymentTerms = ["Immediate / Cash", "Net 15 Days", "Net 30 Days", "Net 60 Days", "Advance Payment (50%)", "EMI / Installments"];

type LineItem = { name: string; sku: string; cost: number; qty: number; tax: number; subtotal: number };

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

function NewSalesOrderPage() {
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

  /* ── Section 4: Payment Terms ── */
  const [payTerm, setPayTerm] = useState("Net 30 Days");

  /* ── Drag & Drop Uploader ── */
  const [orderFile, setOrderFile] = useState<{ name: string; url: string; type: string } | null>(null);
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
    setOrderFile({
      name: file.name,
      url: url,
      type: file.type,
    });
    toast.success(`File "${file.name}" uploaded successfully.`);
  };

  const handleRemoveFile = () => {
    if (orderFile) {
      URL.revokeObjectURL(orderFile.url);
      setOrderFile(null);
      toast.info("Sales attachment file removed.");
    }
  };

  const handleReplaceFile = () => {
    fileInputRef.current?.click();
  };

  /* ── Breakdown calculations ── */
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [shippingCharges, setShippingCharges] = useState<number | "">(0);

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

  const shippingAmt = Number(shippingCharges) || 0;
  const grandTotal = taxableAmt + gstAmt + shippingAmt;

  /* ── Save Sales Order ── */
  const saveSalesOrder = (status: "Draft" | "Approved" | "Pending") => {
    const customerObj = isGuest
      ? { name: guestName || "Guest Customer", phone: guestPhone }
      : (() => {
          const found = customers.find(c => c.id === customerId);
          return found ? { name: found.name, phone: found.phone } : { name: "Guest Customer", phone: "" };
        })();

    if (!isGuest && !customerId) {
      toast.error("Please choose a customer profile.");
      return;
    }
    if (isGuest && !guestName.trim()) {
      toast.error("Please enter guest customer name.");
      return;
    }

    const newOrder = {
      id: `SO-${Math.floor(8000 + Math.random() * 999)}`,
      customer: customerObj.name,
      phone: customerObj.phone,
      date: orderDate,
      amount: grandTotal,
      status: status,
      paymentTerm: payTerm,
      warehouse: warehouse,
      itemsCount: items.reduce((sum, i) => sum + i.qty, 0),
    };

    // Save orders list
    const savedOrders = localStorage.getItem("sales_orders_list");
    const ordersList = savedOrders ? JSON.parse(savedOrders) : [];
    ordersList.unshift(newOrder);
    localStorage.setItem("sales_orders_list", JSON.stringify(ordersList));

    toast.success(`Sales Order ${newOrder.id} (${status}) placed successfully!`);
    router.navigate({ to: "/sales" });
  };

  const handleResetForm = () => {
    setCustomerId("");
    setGuestName("");
    setGuestPhone("");
    setItems([{ name: "", sku: "", cost: 0, qty: 1, tax: 18, subtotal: 0 }]);
    setNotes("");
    setDiscountPct(0);
    setShippingCharges(0);
    setOrderFile(null);
    toast.info("Billing order form cleared.");
  };

  return (
    <AppShell
      title="Create Sales Order"
      subtitle="Calculate lines, allocate dispatch stock, and clear orders."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold gap-1 cursor-pointer"
            onClick={() => router.navigate({ to: "/sales" })}
          >
            <ArrowLeft className="h-4 w-4" /> Back to Pipeline
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold gap-1 cursor-pointer"
            onClick={handleResetForm}
          >
            <RotateCcw className="h-4 w-4" /> Reset Form
          </Button>
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left Column: Form Sections (2/3 width) */}
        <div className="lg:col-span-2 space-y-5">
          {/* Section 1: Customer Details */}
          <SectionCard icon={User} title="Customer & Fulfillment Details" accentClass="bg-primary/5 text-primary">
            <div className="grid gap-4 sm:grid-cols-2">
              <FL label="Select Customer Profile" required>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger className="h-10 text-xs bg-background">
                    <SelectValue placeholder="Choose Account Profile" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__guest__">+ Guest / Counter Sale</SelectItem>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>

              <FL label="Fulfillment Warehouse" required>
                <Select value={warehouse} onValueChange={setWarehouse}>
                  <SelectTrigger className="h-10 text-xs bg-background">
                    <SelectValue placeholder="Choose Warehouse" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bengaluru Main Warehouse">Bengaluru Main Warehouse</SelectItem>
                    <SelectItem value="Hyderabad Regional Hub">Hyderabad Regional Hub</SelectItem>
                    <SelectItem value="Chennai Regional Warehouse">Chennai Regional Warehouse</SelectItem>
                  </SelectContent>
                </Select>
              </FL>

              {isGuest && (
                <>
                  <FL label="Guest Customer Name" required>
                    <Input
                      placeholder="Enter guest client name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                    />
                  </FL>
                  <FL label="Guest Phone Number" required>
                    <Input
                      placeholder="10-digit mobile number"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                    />
                  </FL>
                </>
              )}

              <FL label="Order Posting Date" required>
                <Input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                />
              </FL>
            </div>
          </SectionCard>

          {/* Section 2: Line Items */}
          <SectionCard icon={ClipboardList} title="Sales Order Line Items" accentClass="bg-blue-500/5 text-blue-600 dark:text-blue-400">
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div key={idx} className="relative p-4 border rounded-lg bg-muted/10 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider">Item #{idx + 1}</span>
                    {items.length > 1 && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeItem(idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <FL label="Search Catalog Item">
                        <Select onValueChange={(v) => fillFromCatalog(idx, v)}>
                          <SelectTrigger className="h-9 text-xs bg-background">
                            <SelectValue placeholder="Select Catalog Product" />
                          </SelectTrigger>
                          <SelectContent>
                            {catalogItems.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name} — ₹{c.cost.toLocaleString("en-IN")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FL>
                    </div>

                    <FL label="SKU Code">
                      <Input
                        placeholder="SKU"
                        value={item.sku}
                        onChange={(e) => updateItem(idx, "sku", e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FL>
                  </div>

                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <FL label="Custom Description">
                        <Input
                          placeholder="Product description"
                          value={item.name}
                          onChange={(e) => updateItem(idx, "name", e.target.value)}
                          className="h-9 text-xs"
                        />
                      </FL>
                    </div>

                    <FL label="Unit Price">
                      <Input
                        type="number"
                        value={item.cost || ""}
                        onChange={(e) => updateItem(idx, "cost", Number(e.target.value))}
                        className="h-9 text-xs"
                      />
                    </FL>

                    <FL label="Qty">
                      <Input
                        type="number"
                        value={item.qty || ""}
                        onChange={(e) => updateItem(idx, "qty", Number(e.target.value))}
                        className="h-9 text-xs"
                      />
                    </FL>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-1 border-t border-dashed">
                    <span className="text-muted-foreground">GST Slab: <span className="font-semibold text-foreground">{item.tax}%</span></span>
                    <span className="font-bold text-foreground">Subtotal: ₹{item.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              ))}

              <Button variant="outline" size="sm" className="w-full font-bold text-xs" onClick={addItem}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Custom Line Item
              </Button>
            </div>
          </SectionCard>

          {/* Section 3: Attachment drag & drop */}
          <SectionCard icon={ImageIcon} title="Order Compliance Attachment" accentClass="bg-amber-500/5 text-amber-600 dark:text-amber-400">
            <div
              className={cn(
                "border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center transition-all bg-muted/5",
                dragOver ? "border-primary bg-primary/5" : "border-border/80"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/jpeg,image/png,application/pdf"
                onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
              />

              {!orderFile ? (
                <div className="text-center space-y-2 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="text-xs">
                    <span className="font-extrabold text-primary hover:underline">Click to upload</span> or drag and drop
                  </div>
                  <p className="text-[10px] text-muted-foreground">Supports PDF, JPG or PNG up to 10MB</p>
                </div>
              ) : (
                <div className="w-full flex items-center justify-between p-3 rounded-lg border bg-background">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-5 w-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{orderFile.name}</div>
                      <div className="text-[10px] text-muted-foreground uppercase">{orderFile.type.split("/")[1]} file</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={handleReplaceFile}>
                      <Upload className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={handleRemoveFile}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>
        </div>

        {/* Right Column: Calculations & Summary (1/3 width) */}
        <div className="space-y-5">
          <SectionCard icon={CreditCard} title="Summary & Terms" accentClass="bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">
            <div className="space-y-4">
              <FL label="Sales Payment Terms" required>
                <Select value={payTerm} onValueChange={setPayTerm}>
                  <SelectTrigger className="h-10 text-xs bg-background">
                    <SelectValue placeholder="Choose payment terms" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentTerms.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>

              <FL label="Internal Team Notes / Remarks">
                <Textarea
                  placeholder="Enter invoice delivery terms, warranty additions, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="text-xs"
                />
              </FL>

              {/* Financial Calculation Breakdown */}
              <div className="space-y-3 pt-3 border-t">
                <FL label="Discount Slab (%)">
                  <Input
                    type="number"
                    value={discountPct || ""}
                    onChange={(e) => setDiscountPct(Math.min(100, Math.max(0, Number(e.target.value))))}
                    placeholder="0"
                    className="h-9 text-xs"
                  />
                </FL>

                <FL label="Shipping & Freight Charges (₹)">
                  <Input
                    type="number"
                    value={shippingCharges || ""}
                    onChange={(e) => setShippingCharges(Number(e.target.value))}
                    placeholder="0.00"
                    className="h-9 text-xs"
                  />
                </FL>

                <div className="p-3.5 bg-muted/30 rounded-lg border space-y-2 text-xs font-medium">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Base Value:</span>
                    <span>₹{mrp.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Discount Billed:</span>
                    <span>-₹{discountAmt.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>GST (Billed):</span>
                    <span>₹{gstAmt.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Freight Billed:</span>
                    <span>₹{shippingAmt.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between font-black text-sm text-foreground pt-1.5 border-t">
                    <span>Grand Total:</span>
                    <span>₹{grandTotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button variant="outline" className="font-bold text-xs" onClick={() => saveSalesOrder("Draft")}>
                    <Save className="h-4 w-4 mr-1" /> Save Draft
                  </Button>
                  <Button className="bg-primary text-white font-bold text-xs hover:bg-primary/95" onClick={() => saveSalesOrder("Approved")}>
                    <Plus className="h-4 w-4 mr-1" /> Place Order
                  </Button>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
