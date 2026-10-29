
import { useMemo, useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { DataTable, StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { customers, products } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Plus, Eye, ReceiptText, IndianRupee, Wallet, CheckCircle2, Search, UserPlus, Users,
  Trash2, ArrowRight, ArrowLeft, FileText, Printer, Send, Package, BadgeIndianRupee, ShieldCheck,
} from "lucide-react";



/* ---------------------------------- data --------------------------------- */

type CN = {
  id: string;
  customer: string;
  phone: string;
  product: string;
  date: string;
  amount: number;
  advance: number;
  reason: string;
  status: "Draft" | "Issued" | "Adjusted" | "Invoiced" | "Cancelled";
};

const defaultCreditNotes: CN[] = [
  { id: "CN-3301", customer: "Acme Manufacturing", phone: "+91 98450 12345", product: "CoolBreeze 2 Ton Split AC", date: "2026-08-02", amount: 42000, advance: 15000, reason: "Advance received", status: "Issued" },
  { id: "CN-3302", customer: "Green Valley Apartments", phone: "+91 98765 43210", product: "AquaPure RO Purifier X7", date: "2026-08-01", amount: 18500, advance: 5000, reason: "Sales return", status: "Adjusted" },
  { id: "CN-3303", customer: "Sunrise Hospital", phone: "+91 99887 65432", product: "MediScan Ultrasound Pro", date: "2026-07-29", amount: 1250000, advance: 300000, reason: "Booking advance", status: "Invoiced" },
  { id: "CN-3304", customer: "Metro Residency", phone: "+91 98450 99876", product: "SolarMax 5kW Panel Kit", date: "2026-07-27", amount: 285000, advance: 50000, reason: "Advance received", status: "Draft" },
  { id: "CN-3305", customer: "Prakash Industries", phone: "+91 98765 11122", product: "PowerSafe 5KVA UPS", date: "2026-07-25", amount: 68000, advance: 68000, reason: "Price adjustment", status: "Cancelled" },
];

const tone = (s: CN["status"]): StatusTone =>
  s === "Issued" ? "info" : s === "Adjusted" ? "warning" : s === "Invoiced" ? "success" : s === "Cancelled" ? "destructive" : "muted";

const inr = (n: number | undefined | null) => {
  if (n === undefined || n === null || isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

const initials = (n: string) => (n || "").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const reasons = ["Advance received", "Booking advance", "Sales return", "Price adjustment", "Damaged goods", "Post-sale discount"];

/* --------------------------------- wizard -------------------------------- */

type Line = { key: string; productId: string; name: string; qty: number; rate: number; gst: number };

function CreditNoteWizard({ 
  open, 
  onOpenChange,
  onSave
}: { 
  open: boolean; 
  onOpenChange: (v: boolean) => void;
  onSave: (newCn: CN) => void;
}) {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [nc, setNc] = useState({ name: "", phone: "", email: "", city: "", gstin: "", address: "" });
  const [lines, setLines] = useState<Line[]>([]);
  const [advance, setAdvance] = useState(0);
  const [reason, setReason] = useState(reasons[0]);
  const [payMode, setPayMode] = useState("UPI");
  const [notes, setNotes] = useState("");
  const [issued, setIssued] = useState(false);
  const [invoiced, setInvoiced] = useState(false);
  const [tempCnId, setTempCnId] = useState("");

  const cust = customers.find((c) => c.id === picked);
  const customerName = mode === "existing" ? cust?.name ?? "" : nc.name;
  const customerPhone = mode === "existing" ? cust?.phone ?? "" : nc.phone;

  const filtered = customers.filter(
    (c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.phone.includes(query) || c.contact.toLowerCase().includes(query.toLowerCase()),
  );

  const subTotal = lines.reduce((s, l) => s + l.qty * l.rate, 0);
  const taxTotal = lines.reduce((s, l) => s + (l.qty * l.rate * l.gst) / 100, 0);
  const grand = Math.round(subTotal + taxTotal);
  const balance = Math.max(grand - advance, 0);

  const invNo = `INV-99${50 + Math.floor(Math.random() * 100)}`;

  useEffect(() => {
    if (open && !tempCnId) {
      setTempCnId(`CN-33${Math.floor(10 + Math.random() * 900)}`);
    }
  }, [open, tempCnId]);

  const addLine = (id: string) => {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    setLines((l) => [...l, { key: `${id}-${l.length}`, productId: p.id, name: p.name, qty: 1, rate: p.price, gst: 18 }]);
  };
  const upd = (key: string, patch: Partial<Line>) => setLines((l) => l.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  const stepOk = [
    mode === "existing" ? !!picked : nc.name.trim() !== "" && nc.phone.trim() !== "",
    lines.length > 0,
    advance > 0,
    true,
  ][step];

  const steps = ["Customer", "Products", "Credit Amount", "Review & Issue"];

  const reset = () => {
    setStep(0); setMode("existing"); setQuery(""); setPicked(null);
    setNc({ name: "", phone: "", email: "", city: "", gstin: "", address: "" });
    setLines([]); setAdvance(0); setReason(reasons[0]); setNotes(""); setIssued(false); setInvoiced(false);
    setTempCnId("");
  };

  const handleIssueCN = () => {
    setIssued(true);
    const newCNItem: CN = {
      id: tempCnId,
      customer: customerName,
      phone: customerPhone,
      product: lines.map(l => l.name).join(", "),
      date: new Date().toISOString().split("T")[0],
      amount: grand,
      advance: advance,
      reason: reason,
      status: "Issued"
    };
    onSave(newCNItem);
    toast.success(`Credit Note ${tempCnId} issued successfully!`);
  };

  return (
    <Sheet open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-3xl">
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-primary" />
            Generate Credit Note
          </SheetTitle>
          <SheetDescription>Capture the customer, products and advance credit, then convert to an invoice.</SheetDescription>
        </SheetHeader>

        {/* stepper */}
        <div className="flex items-center gap-2 border-b bg-muted/30 px-6 py-3">
          {steps.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <div
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold",
                  i < step || issued ? "border-success bg-success/15 text-success"
                    : i === step ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                {i < step || issued ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              <span className={cn("hidden truncate text-xs sm:block", i === step ? "font-semibold" : "text-muted-foreground")}>{s}</span>
              {i < steps.length - 1 && <div className="h-px flex-1 bg-border" />}
            </div>
          ))}
        </div>

        <div className="space-y-4 px-6 py-5">
          {/* STEP 0 — CUSTOMER */}
          {step === 0 && !issued && (
            <>
              <div className="grid grid-cols-2 gap-3">
                {([
                  { k: "existing", icon: Users, t: "Existing Customer", d: "Search from your CRM database" },
                  { k: "new", icon: UserPlus, t: "New Customer", d: "Create a quick customer record" },
                ] as const).map((o) => (
                  <button
                    key={o.k}
                    type="button"
                    onClick={() => setMode(o.k)}
                    className={cn(
                      "rounded-lg border p-4 text-left transition-colors cursor-pointer",
                      mode === o.k ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "hover:bg-muted/40",
                    )}
                  >
                    <o.icon className={cn("h-5 w-5", mode === o.k ? "text-primary" : "text-muted-foreground")} />
                    <div className="mt-2 text-sm font-semibold">{o.t}</div>
                    <div className="text-xs text-muted-foreground">{o.d}</div>
                  </button>
                ))}
              </div>

              {mode === "existing" ? (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-8" placeholder="Search by name, contact or phone…" value={query} onChange={(e) => setQuery(e.target.value)} />
                  </div>
                  <div className="max-h-[320px] space-y-2 overflow-y-auto rounded-lg border p-2 bg-background">
                    {filtered.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setPicked(c.id)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors cursor-pointer",
                          picked === c.id ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/50",
                        )}
                      >
                        <Avatar className="h-9 w-9"><AvatarFallback className="bg-primary/10 text-xs text-primary">{initials(c.name)}</AvatarFallback></Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{c.name}</div>
                          <div className="truncate text-xs text-muted-foreground">{c.contact} · {c.phone} · {c.city}</div>
                        </div>
                        <StatusBadge tone={c.status === "VIP" ? "warning" : "success"}>{c.status}</StatusBadge>
                      </button>
                    ))}
                    {filtered.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">No customers found</div>}
                  </div>
                  {cust && (
                    <Card className="border-primary/30 bg-primary/5">
                      <CardContent className="grid grid-cols-2 gap-3 p-4 text-sm sm:grid-cols-4">
                        {[["Customer", cust.name], ["Phone", cust.phone], ["City", cust.city], ["AMC", cust.amc]].map(([k, v]) => (
                          <div key={k}><div className="text-[11px] uppercase text-muted-foreground">{k}</div><div className="font-medium">{v}</div></div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {([
                    ["name", "Customer Name *", "Ramesh Traders"],
                    ["phone", "Phone Number *", "+91 90000 00000"],
                    ["email", "Email", "name@company.com"],
                    ["city", "City", "Bengaluru"],
                    ["gstin", "GSTIN", "29ABCDE1234F1Z5"],
                  ] as const).map(([k, l, p]) => (
                    <div key={k} className="space-y-1.5">
                      <Label>{l}</Label>
                      <Input placeholder={p} value={nc[k]} onChange={(e) => setNc({ ...nc, [k]: e.target.value })} />
                    </div>
                  ))}
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Billing Address</Label>
                    <Textarea rows={2} placeholder="Street, area, landmark, PIN" value={nc.address} onChange={(e) => setNc({ ...nc, address: e.target.value })} />
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 1 — PRODUCTS */}
          {step === 1 && !issued && (
            <>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[240px] flex-1 space-y-1.5">
                  <Label>Add product</Label>
                  <Select onValueChange={addLine}>
                    <SelectTrigger><SelectValue placeholder="Select a product to add…" /></SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name} — {inr(p.price)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Badge variant="outline" className="h-9 gap-1 px-3 bg-background"><Package className="h-3.5 w-3.5" />{lines.length} line items</Badge>
              </div>

              <Card className="overflow-hidden bg-card">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                      <th className="px-3 py-2">Product</th>
                      <th className="w-20 px-3 py-2 text-right">Qty</th>
                      <th className="w-28 px-3 py-2 text-right">Rate</th>
                      <th className="w-20 px-3 py-2 text-right">GST %</th>
                      <th className="w-28 px-3 py-2 text-right">Amount</th>
                      <th className="w-10 px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {lines.length === 0 ? (
                      <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No products added yet</td></tr>
                    ) : lines.map((l) => (
                      <tr key={l.key} className="border-b last:border-0">
                        <td className="px-3 py-2 font-medium">{l.name}<div className="text-xs text-muted-foreground">{l.productId}</div></td>
                        <td className="px-3 py-2"><Input className="h-8 text-right" type="number" min={1} value={l.qty} onChange={(e) => upd(l.key, { qty: Math.max(1, +e.target.value || 1) })} /></td>
                        <td className="px-3 py-2"><Input className="h-8 text-right" type="number" value={l.rate} onChange={(e) => upd(l.key, { rate: +e.target.value || 0 })} /></td>
                        <td className="px-3 py-2"><Input className="h-8 text-right" type="number" value={l.gst} onChange={(e) => upd(l.key, { gst: +e.target.value || 0 })} /></td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">{inr(Math.round(l.qty * l.rate * (1 + l.gst / 100)))}</td>
                        <td className="px-3 py-2">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" aria-label="Remove line" onClick={() => setLines((x) => x.filter((y) => y.key !== l.key))}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              <Card className="bg-muted/30">
                <CardContent className="space-y-1.5 p-4 text-sm">
                  <Row k="Sub Total" v={inr(subTotal)} />
                  <Row k="GST" v={inr(Math.round(taxTotal))} />
                  <Separator />
                  <Row k="Grand Total" v={inr(grand)} bold />
                </CardContent>
              </Card>
            </>
          )}

          {/* STEP 2 — CREDIT AMOUNT */}
          {step === 2 && !issued && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Credit / Advance Amount *</Label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-8" type="number" min={0} value={advance || ""} placeholder="0" onChange={(e) => setAdvance(Math.min(+e.target.value || 0, grand))} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[10, 25, 50, 100].map((p) => (
                      <Button key={p} size="sm" type="button" variant="outline" className="h-7 cursor-pointer" onClick={() => setAdvance(Math.round((grand * p) / 100))}>{p}%</Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Reason</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{reasons.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Payment Mode</Label>
                  <Select value={payMode} onValueChange={setPayMode}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{["Cash", "UPI", "Card", "Bank Transfer", "Cheque"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Reference No.</Label>
                  <Input placeholder="UTR / Txn / Cheque no." />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Internal Notes</Label>
                  <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any remarks for accounts team…" />
                </div>
              </div>

              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="grid grid-cols-3 gap-3 p-4 text-center">
                  <Mini k="Order Value" v={inr(grand)} />
                  <Mini k="Credit / Advance" v={inr(advance)} tone="text-success" />
                  <Mini k="Balance Due" v={inr(balance)} tone="text-destructive" />
                </CardContent>
              </Card>
            </>
          )}

          {/* STEP 3 — REVIEW / ISSUED */}
          {step === 3 && (
            <div className="space-y-4">
              {issued && (
                <div className="flex items-center gap-3 rounded-lg border border-success/30 bg-success/10 p-4">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  <div className="text-sm">
                    <div className="font-semibold">{invoiced ? `Invoice ${invNo} generated` : `Credit note ${tempCnId} issued`}</div>
                    <div className="text-muted-foreground">
                      {invoiced ? `Advance ${inr(advance)} adjusted · balance ${inr(balance)} payable.` : "You can now generate the invoice against this credit note."}
                    </div>
                  </div>
                </div>
              )}

              <Card className="bg-card">
                <CardHeader className="flex-row items-center justify-between border-b pb-3">
                  <CardTitle className="text-base">{invoiced ? `Tax Invoice ${invNo}` : `Credit Note ${tempCnId}`}</CardTitle>
                  <StatusBadge tone={invoiced ? "success" : issued ? "info" : "muted"}>{invoiced ? "Invoiced" : issued ? "Issued" : "Draft"}</StatusBadge>
                </CardHeader>
                <CardContent className="space-y-4 p-4 text-sm">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <Field k="Customer" v={customerName || "—"} />
                    <Field k="Phone" v={customerPhone || "—"} />
                    <Field k="Date" v="2026-08-07" />
                    <Field k="Reason" v={reason} />
                  </div>
                  <Separator />
                  <div className="space-y-1.5">
                    {lines.map((l) => (
                      <div key={l.key} className="flex items-center justify-between gap-3">
                        <span className="truncate">{l.name} <span className="text-muted-foreground">× {l.qty}</span></span>
                        <span className="tabular-nums">{inr(Math.round(l.qty * l.rate * (1 + l.gst / 100)))}</span>
                      </div>
                    ))}
                  </div>
                  <Separator />
                  <Row k="Sub Total" v={inr(subTotal)} />
                  <Row k="GST" v={inr(Math.round(taxTotal))} />
                  <Row k="Grand Total" v={inr(grand)} bold />
                  <Row k={`Credit / Advance (${payMode})`} v={`− ${inr(advance)}`} />
                  <Separator />
                  <Row k="Balance Payable" v={inr(balance)} bold />
                  {notes && <p className="rounded-md bg-muted/40 p-2 text-xs text-muted-foreground">{notes}</p>}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t bg-background/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" disabled={step === 0 || issued} onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="h-4 w-4" />Back
          </Button>
          <div className="flex items-center gap-2">
            {step < 3 && (
              <Button disabled={!stepOk} onClick={() => setStep((s) => s + 1)}>
                Continue<ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {step === 3 && !issued && (
              <>
                <Button variant="outline"><FileText className="h-4 w-4" />Save Draft</Button>
                <Button onClick={handleIssueCN} className="bg-primary text-white cursor-pointer"><ReceiptText className="h-4 w-4" />Issue Credit Note</Button>
              </>
            )}
            {issued && !invoiced && (
              <>
                <Button variant="outline" onClick={() => toast.info(`Printing credit note ${tempCnId}...`)}><Printer className="h-4 w-4" />Print</Button>
                <Button onClick={() => setInvoiced(true)} className="bg-primary text-white cursor-pointer"><BadgeIndianRupee className="h-4 w-4" />Generate Invoice</Button>
              </>
            )}
            {invoiced && (
              <>
                <Button variant="outline" onClick={() => toast.info(`Printing invoice ${invNo}...`)}><Printer className="h-4 w-4" />Print Invoice</Button>
                <Button onClick={() => { onOpenChange(false); reset(); }} className="bg-primary text-white cursor-pointer"><Send className="h-4 w-4" />Send & Close</Button>
              </>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between", bold && "text-base font-bold")}>
      <span className={cn(!bold && "text-muted-foreground")}>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}
function Mini({ k, v, tone }: { k: string; v: string; tone?: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className={cn("mt-0.5 text-lg font-bold tabular-nums", tone)}>{v}</div>
    </div>
  );
}
function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="font-medium">{v}</div>
    </div>
  );
}

/* ---------------------------------- page --------------------------------- */

export function CreditNotesPage() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<CN | null>(null);

  // Defer local storage syncing post hydration
  const [cNotesList, setCNotesList] = useState<CN[]>(defaultCreditNotes);

  // Inline editing states
  const [isEditing, setIsEditing] = useState(false);
  const [editCustomer, setEditCustomer] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editProduct, setEditProduct] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editStatus, setEditStatus] = useState<CN["status"]>("Issued");
  const [editAmount, setEditAmount] = useState(0);
  const [editAdvance, setEditAdvance] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("credit_notes_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCNotesList(parsed);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleAddNewCN = (newCnItem: CN) => {
    const updated = [newCnItem, ...cNotesList];
    setCNotesList(updated);
    localStorage.setItem("credit_notes_list", JSON.stringify(updated));
  };

  const handleConvertToInvoice = (cnId: string) => {
    const updated = cNotesList.map(c => {
      if (c.id === cnId) {
        return { ...c, status: "Invoiced" as const };
      }
      return c;
    });
    setCNotesList(updated);
    localStorage.setItem("credit_notes_list", JSON.stringify(updated));
    setDetail(null);
    toast.success(`Credit Note ${cnId} converted to Tax Invoice successfully!`);
  };

  const startEditing = () => {
    if (!detail) return;
    setEditCustomer(detail.customer);
    setEditPhone(detail.phone || "");
    setEditProduct(detail.product);
    setEditReason(detail.reason);
    setEditStatus(detail.status);
    setEditAmount(detail.amount);
    setEditAdvance(detail.advance);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!detail) return;
    const updated = cNotesList.map(c => {
      if (c.id === detail.id) {
        const updatedItem = {
          ...c,
          customer: editCustomer,
          phone: editPhone,
          product: editProduct,
          reason: editReason,
          status: editStatus,
          amount: editAmount,
          advance: editAdvance
        };
        setDetail(updatedItem);
        return updatedItem;
      }
      return c;
    });
    setCNotesList(updated);
    localStorage.setItem("credit_notes_list", JSON.stringify(updated));
    setIsEditing(false);
    toast.success(`Credit Note ${detail.id} updated successfully.`);
  };

  const rows = cNotesList.filter(
    (c) => c && c.customer && (
      c.customer.toLowerCase().includes(q.toLowerCase()) || 
      c.id.toLowerCase().includes(q.toLowerCase()) || 
      (c.phone && c.phone.includes(q))
    )
  );

  return (
    <AppShell
      title="Credit Notes"
      subtitle="Issue credit / advance notes and convert them into invoices"
      actions={<Button size="sm" onClick={() => setOpen(true)} className="cursor-pointer"><Plus className="h-4 w-4" />Generate Credit Note</Button>}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Credit Notes" value={String(cNotesList.length)} hint="This financial year" icon={ReceiptText} tone="primary" />
        <StatCard label="Advance Held" value="₹42.8 L" hint="Unadjusted" icon={Wallet} tone="info" />
        <StatCard label="Adjusted to Invoice" value="₹1.16 Cr" hint="86 notes" icon={CheckCircle2} tone="success" />
        <StatCard label="Pending Conversion" value={String(cNotesList.filter(c => c.status === "Issued").length)} hint="Awaiting invoice" icon={IndianRupee} tone="warning" />
      </div>

      <Tabs defaultValue="all" className="mt-4">
        <TabsList>
          <TabsTrigger value="all">All Notes</TabsTrigger>
          <TabsTrigger value="advance">Advance Held</TabsTrigger>
          <TabsTrigger value="invoiced">Invoiced</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search credit notes, customer or phone…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="h-10 rounded-full border-border pl-9"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <Button size="sm" onClick={() => setOpen(true)} className="h-9 gap-1 font-semibold">
                  <Plus className="h-4 w-4" />
                  Generate Note
                </Button>
              </div>
            </div>
          </div>
          <DataTable
            rows={rows}
            onRowClick={setDetail}
            hideCheckbox={true}
            showSlNo={true}
            columns={[
              { key: "id", header: "CN #", cell: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.id}</span> },
              { key: "customer", header: "Customer", cell: (r) => (
                <div className="flex items-center gap-2.5">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-[10px] text-primary font-semibold">
                      {initials(r.customer)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{r.customer}</div>
                    {r.phone && (
                      <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                        {r.phone}
                      </div>
                    )}
                  </div>
                </div>
              ) },
              { key: "product", header: "Product", cell: (r) => <span className="font-medium text-foreground/90">{r.product}</span> },
              { key: "date", header: "Date", cell: (r) => <span className="tabular-nums text-xs text-muted-foreground">{r.date}</span> },
              { key: "amount", header: "Order Value", align: "right", cell: (r) => <div className="font-semibold text-foreground">{inr(r.amount)}</div> },
              { key: "advance", header: "Credit / Advance", align: "right", cell: (r) => <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{inr(r.advance)}</div> },
              { key: "balance", header: "Balance", align: "right", cell: (r) => (
                <div className={cn("text-xs font-semibold", (r.amount - r.advance) > 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>
                  {inr(r.amount - r.advance)}
                </div>
              ) },
              { key: "status", header: "Status", cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge> },
              { key: "act", header: "Action", align: "right", cell: (r) => (
                <Button size="sm" variant="outline" className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground" onClick={(e) => { e.stopPropagation(); setDetail(r); }}>
                  <Eye className="h-3.5 w-3.5" /> View
                </Button>
              ) },
            ]}
          />
        </TabsContent>

        <TabsContent value="advance" className="mt-3">
          <DataTable
            rows={cNotesList.filter((c) => c.status === "Issued" || c.status === "Draft")}
            onRowClick={setDetail}
            hideCheckbox={true}
            showSlNo={true}
            columns={[
              { key: "id", header: "CN #", cell: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.id}</span> },
              { key: "customer", header: "Customer", cell: (r) => (
                <div className="min-w-0">
                  <div className="font-semibold text-foreground truncate">{r.customer}</div>
                  {r.phone && (
                    <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                      {r.phone}
                    </div>
                  )}
                </div>
              ) },
              { key: "advance", header: "Advance Held", align: "right", cell: (r) => <div className="font-semibold text-foreground">{inr(r.advance)}</div> },
              { key: "reason", header: "Reason", cell: (r) => <span className="text-muted-foreground">{r.reason}</span> },
              { key: "status", header: "Status", cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge> },
              { key: "act", header: "Action", align: "right", cell: (r) => (
                <Button size="sm" variant="outline" className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground" onClick={(e) => { e.stopPropagation(); setDetail(r); }}>
                  <Eye className="h-3.5 w-3.5" /> View
                </Button>
              ) },
            ]}
          />
        </TabsContent>

        <TabsContent value="invoiced" className="mt-3">
          <DataTable
            rows={cNotesList.filter((c) => c.status === "Invoiced" || c.status === "Adjusted")}
            onRowClick={setDetail}
            hideCheckbox={true}
            showSlNo={true}
            columns={[
              { key: "id", header: "CN #", cell: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.id}</span> },
              { key: "customer", header: "Customer", cell: (r) => (
                <div className="min-w-0">
                  <div className="font-semibold text-foreground truncate">{r.customer}</div>
                  {r.phone && (
                    <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
                      {r.phone}
                    </div>
                  )}
                </div>
              ) },
              { key: "amount", header: "Invoice Value", align: "right", cell: (r) => <div className="font-semibold text-foreground">{inr(r.amount)}</div> },
              { key: "advance", header: "Adjusted", align: "right", cell: (r) => <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{inr(r.advance)}</div> },
              { key: "status", header: "Status", cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge> },
              { key: "act", header: "Action", align: "right", cell: (r) => (
                <Button size="sm" variant="outline" className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground" onClick={(e) => { e.stopPropagation(); setDetail(r); }}>
                  <Eye className="h-3.5 w-3.5" /> View
                </Button>
              ) },
            ]}
          />
        </TabsContent>
      </Tabs>

      <CreditNoteWizard open={open} onOpenChange={setOpen} onSave={handleAddNewCN} />

      {/* detail sheet */}
      <Sheet open={!!detail} onOpenChange={(v) => { if (!v) { setDetail(null); setIsEditing(false); } }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 font-mono">{detail.id}
                  <StatusBadge tone={tone(detail.status)}>{detail.status}</StatusBadge>
                </SheetTitle>
                <SheetDescription>{detail.customer} · {detail.phone}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                {isEditing ? (
                  <div className="space-y-4 mt-4">
                    <div className="space-y-3 rounded-lg border p-4 bg-muted/10 text-sm">
                      <div className="space-y-1">
                        <Label>Customer Name</Label>
                        <Input value={editCustomer} onChange={(e) => setEditCustomer(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>Phone</Label>
                        <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>Product Description</Label>
                        <Input value={editProduct} onChange={(e) => setEditProduct(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label>Reason</Label>
                          <Select value={editReason} onValueChange={setEditReason}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{reasons.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Status</Label>
                          <Select value={editStatus} onValueChange={(v) => setEditStatus(v as CN["status"])}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {["Draft", "Issued", "Adjusted", "Invoiced", "Cancelled"].map((s) => (
                                <SelectItem key={s} value={s}>{s}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label>Order Value (₹)</Label>
                          <Input type="number" value={editAmount} onChange={(e) => setEditAmount(+e.target.value || 0)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Credit / Advance (₹)</Label>
                          <Input type="number" value={editAdvance} onChange={(e) => setEditAdvance(+e.target.value || 0)} />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1 cursor-pointer" onClick={() => setIsEditing(false)}>Cancel</Button>
                      <Button className="flex-1 bg-primary text-white cursor-pointer" onClick={handleSaveEdit}>Save Changes</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm mt-4 bg-muted/20">
                      <Field k="Product" v={detail.product} />
                      <Field k="Date" v={detail.date} />
                      <Field k="Reason" v={detail.reason} />
                      <Field k="Status" v={detail.status} />
                    </div>
                    <Card><CardContent className="space-y-1.5 p-4 text-sm bg-card">
                      <Row k="Order Value" v={inr(detail.amount)} />
                      <Row k="Credit / Advance" v={`− ${inr(detail.advance)}`} />
                      <Separator />
                      <Row k="Balance Payable" v={inr(detail.amount - detail.advance)} bold />
                    </CardContent></Card>
                    <div className="flex items-center gap-2 rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-muted-foreground">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-info" />
                      Credit notes are GST-compliant and auto-adjust against the linked invoice on conversion.
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button variant="outline" className="flex-1 cursor-pointer" onClick={startEditing}><FileText className="h-4 w-4" />Edit Details</Button>
                      <Button variant="outline" className="flex-1 cursor-pointer" onClick={() => toast.info(`Printing credit note ${detail.id}...`)}><Printer className="h-4 w-4" />Print</Button>
                      <Button 
                        className="flex-1 bg-primary text-white cursor-pointer" 
                        disabled={detail.status === "Invoiced" || detail.status === "Cancelled"}
                        onClick={() => handleConvertToInvoice(detail.id)}
                      >
                        <BadgeIndianRupee className="h-4 w-4" />Generate Invoice
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
