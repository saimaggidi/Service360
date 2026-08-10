import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  CreditCard,
  BookOpen,
  Paperclip,
  MessageSquare,
  Package,
  ShoppingBag,
  TrendingUp,
  Coins,
  Edit3,
  Upload,
  Eye,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Truck,
  Download,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
export interface SupplierRecord {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  city: string;
  gst?: string;
  address?: string;
  category?: string;
  activeOrders: number;
  rating?: number;
}

const initialSuppliers: SupplierRecord[] = [
  { id: "SPL-001", name: "Kent RO Systems Ltd.", contact: "Anil Kumar", phone: "9845012345", email: "contact@kent.co.in", city: "Noida", activeOrders: 1 },
  { id: "SPL-002", name: "Luminous Power Technologies", contact: "Rajesh Shah", phone: "9876543211", email: "supply@luminous.com", city: "Gurugram", activeOrders: 1 },
  { id: "SPL-003", name: "Daikin Airconditioning India", contact: "Monica Sen", phone: "9876543212", email: "parts@daikin.in", city: "Neemrana", activeOrders: 0 },
  { id: "SPL-004", name: "Hikvision Security India", contact: "Vikram Dev", phone: "9876543213", email: "b2b@hikvision.in", city: "Mumbai", activeOrders: 0 },
  { id: "SPL-005", name: "Blue Star Ltd.", contact: "Sanjay Dutt", phone: "9876543214", email: "procurement@bluestar.in", city: "Pune", activeOrders: 1 }
];

export const Route = createFileRoute("/suppliers_/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Supplier Profile (${params.id}) — Service360` },
      { name: "description", content: "Vendor profile details, transactions, purchase orders, payments, and financial ledger." },
    ],
  }),
  component: SupplierProfileDetailPage,
});

const initialPurchaseOrders = [
  {
    id: "PO-2026-001",
    supplierId: "SPL-001",
    supplierName: "Kent RO Systems Ltd.",
    orderDate: "2026-07-20",
    expectedDate: "2026-07-26",
    warehouse: "Bengaluru Main Warehouse",
    items: [
      { id: "ITM-001", name: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", cost: 650, quantity: 50, tax: 18, subtotal: 32500 }
    ],
    subtotal: 32500,
    taxTotal: 5850,
    freight: 1200,
    grandTotal: 39550,
    deliveryStatus: "Received",
    paymentStatus: "Paid",
    notes: "Consignment delivered in good condition. All items allocated to stock."
  },
  {
    id: "PO-2026-002",
    supplierId: "SPL-002",
    supplierName: "Luminous Power Technologies",
    orderDate: "2026-07-25",
    expectedDate: "2026-08-02",
    warehouse: "Hyderabad Regional Hub",
    items: [
      { id: "ITM-002", name: "Solar Inverter 3kVA SineWave", sku: "PR-INV-3K", cost: 24500, quantity: 5, tax: 12, subtotal: 122500 },
      { id: "ITM-007", name: "Lead Acid Tubular Battery 150Ah", sku: "PR-BAT-150", cost: 9800, quantity: 3, tax: 12, subtotal: 29400 }
    ],
    subtotal: 151900,
    taxTotal: 18228,
    freight: 4500,
    grandTotal: 174628,
    deliveryStatus: "Placed",
    paymentStatus: "Partially Paid",
    notes: "Initial advance payment of 40% cleared."
  },
  {
    id: "PO-2026-003",
    supplierId: "SPL-005",
    supplierName: "Blue Star Ltd.",
    orderDate: "2026-07-28",
    expectedDate: "2026-08-05",
    warehouse: "Chennai Regional Warehouse",
    items: [
      { id: "ITM-004", name: "Daikin Compressor 1.5TR R32", sku: "SP-COMP-15", cost: 8200, quantity: 10, tax: 18, subtotal: 82000 }
    ],
    subtotal: 82000,
    taxTotal: 14760,
    freight: 2500,
    grandTotal: 99260,
    deliveryStatus: "Draft",
    paymentStatus: "Unpaid",
    notes: "Awaiting final review before dispatch."
  }
];

function StatBlock({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  hint: string;
  icon: any;
  tone?: "primary" | "success" | "warning" | "info" | "destructive";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    destructive: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  };
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground truncate">{label}</div>
            <div className="mt-1 text-2xl font-bold tracking-tight">{value}</div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SupplierProfileDetailPage() {
  const { id } = Route.useParams();
  const router = useRouter();

  // Load suppliers list
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(() => {
    if (typeof window === "undefined") return initialSuppliers;
    const saved = localStorage.getItem("service360_suppliers");
    return saved ? JSON.parse(saved) : initialSuppliers;
  });

  // Find target supplier
  const supplier = useMemo(() => {
    return suppliers.find((s) => s.id === id) || {
      id: id,
      name: "Supplier Vendor",
      contact: "N/A",
      phone: "N/A",
      email: "N/A",
      city: "Bengaluru",
      gst: "N/A",
      address: "N/A",
      category: "General Vendor",
      activeOrders: 0,
    };
  }, [suppliers, id]);

  // Purchase Orders
  const [purchaseOrders] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialPurchaseOrders;
    const saved = localStorage.getItem("service360_purchase_orders");
    return saved ? JSON.parse(saved) : initialPurchaseOrders;
  });

  // Filter POs for this supplier
  const supplierPOs = useMemo(() => {
    return purchaseOrders.filter((po) => po.supplierId === id || po.supplierName === supplier.name);
  }, [purchaseOrders, id, supplier.name]);

  // Edit Supplier Drawer state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(supplier.name);
  const [editContact, setEditContact] = useState(supplier.contact);
  const [editPhone, setEditPhone] = useState(supplier.phone);
  const [editEmail, setEditEmail] = useState(supplier.email);
  const [editCity, setEditCity] = useState(supplier.city);
  const [editGst, setEditGst] = useState(supplier.gst || "");
  const [editAddress, setEditAddress] = useState(supplier.address || "");

  useEffect(() => {
    setEditName(supplier.name);
    setEditContact(supplier.contact);
    setEditPhone(supplier.phone);
    setEditEmail(supplier.email);
    setEditCity(supplier.city);
    setEditGst(supplier.gst || "");
    setEditAddress(supplier.address || "");
  }, [supplier]);

  const handleSaveSupplierProfile = () => {
    const updated = suppliers.map((s) => {
      if (s.id === id) {
        return {
          ...s,
          name: editName,
          contact: editContact,
          phone: editPhone,
          email: editEmail,
          city: editCity,
          gst: editGst,
          address: editAddress,
        };
      }
      return s;
    });
    setSuppliers(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("service360_suppliers", JSON.stringify(updated));
    }
    setIsEditing(false);
    toast.success("Supplier profile details updated!");
  };

  // Selected PO Sheet View
  const [selectedPO, setSelectedPO] = useState<any | null>(null);

  // Documents
  const [docs, setDocs] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem(`supplier_docs_${id}`);
    return saved
      ? JSON.parse(saved)
      : [
          { name: "GST_Certificate.pdf", type: "GST Certificate", date: "2025-01-10", size: "1.2 MB" },
          { name: "PAN_Card.pdf", type: "PAN Card", date: "2025-01-11", size: "640 KB" },
          { name: "Supplier_Agreement_2026.pdf", type: "Supplier Agreement", date: "2026-01-02", size: "4.8 MB" },
        ];
  });

  const docInputRef = useRef<HTMLInputElement>(null);
  const handleUploadDoc = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newDoc = {
        name: file.name,
        type: file.name.endsWith(".pdf") ? "Agreement/Invoice" : "Attachment",
        date: new Date().toISOString().split("T")[0],
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
      };
      const updated = [...docs, newDoc];
      setDocs(updated);
      if (typeof window !== "undefined") {
        localStorage.setItem(`supplier_docs_${id}`, JSON.stringify(updated));
      }
      toast.success(`Uploaded document ${file.name}`);
    }
  };

  // Internal Notes
  const [internalNotes, setInternalNotes] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem(`supplier_notes_${id}`);
    return saved
      ? JSON.parse(saved)
      : [
          {
            id: "n1",
            userName: "Anand Krishnan",
            role: "Administrator",
            date: "2026-07-20 11:30 AM",
            content: "Special bulk discount of 5% applies for purchase orders exceeding ₹1,00,000.",
          },
        ];
  });
  const [newNoteContent, setNewNoteContent] = useState("");

  const handleAddNote = () => {
    if (!newNoteContent.trim()) return;
    const note = {
      id: `note-${Date.now()}`,
      userName: "Anand Krishnan",
      role: "Administrator",
      date: new Date().toLocaleString(),
      content: newNoteContent.trim(),
    };
    const updated = [...internalNotes, note];
    setInternalNotes(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`supplier_notes_${id}`, JSON.stringify(updated));
    }
    setNewNoteContent("");
    toast.success("Internal note logged!");
  };

  // Calculations for KPIs
  const totalCount = supplierPOs.length;
  const totalValue = supplierPOs.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
  const totalPaid = supplierPOs.reduce((sum, o) => {
    const paid =
      o.totalPaid ||
      (o.paymentStatus === "Paid"
        ? o.grandTotal
        : o.paymentStatus === "Partially Paid"
        ? o.grandTotal * 0.5
        : 0);
    return sum + paid;
  }, 0);
  const dueAmount = Math.max(0, totalValue - totalPaid);

  // Products Purchased aggregation
  const purchasedProducts = useMemo(() => {
    const map: Record<string, { name: string; lastDate: string; lastPrice: number; totalQty: number; totalPrice: number }> = {};
    supplierPOs.forEach((po) => {
      if (po.items) {
        po.items.forEach((item: any) => {
          const key = item.name || "Spare Part";
          const qty = item.quantity || item.qty || 1;
          const cost = item.cost || 0;
          if (!map[key]) {
            map[key] = {
              name: key,
              lastDate: po.orderDate,
              lastPrice: cost,
              totalQty: qty,
              totalPrice: cost * qty,
            };
          } else {
            const entry = map[key];
            entry.totalQty += qty;
            entry.totalPrice += cost * qty;
            if (new Date(po.orderDate).getTime() > new Date(entry.lastDate).getTime()) {
              entry.lastDate = po.orderDate;
              entry.lastPrice = cost;
            }
          }
        });
      }
    });
    return Object.values(map).map((p) => ({
      ...p,
      avgPrice: Math.round(p.totalPrice / p.totalQty),
    }));
  }, [supplierPOs]);

  // Payment History
  const paymentHistory = useMemo(() => {
    const history: any[] = [];
    supplierPOs.forEach((po) => {
      const paidAmt =
        po.totalPaid ||
        (po.paymentStatus === "Paid"
          ? po.grandTotal
          : po.paymentStatus === "Partially Paid"
          ? po.grandTotal * 0.5
          : 0);
      if (paidAmt > 0) {
        history.push({
          date: po.orderDate,
          mode: "NEFT / Bank Transfer",
          ref: `${po.id}-PAY`,
          amount: paidAmt,
          status: "Cleared",
        });
      }
    });
    return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [supplierPOs]);

  // Ledger calculation
  const ledgerRows = useMemo(() => {
    const rows: any[] = [];
    let running = 0;
    supplierPOs.forEach((po) => {
      running += po.grandTotal || 0;
      rows.push({
        date: po.orderDate,
        ref: po.id,
        type: "Purchase Invoice",
        debit: 0,
        credit: po.grandTotal || 0,
        runningBalance: running,
        remarks: `Inventory stock consignment from ${supplier.name}`,
      });

      const paidAmt =
        po.totalPaid ||
        (po.paymentStatus === "Paid"
          ? po.grandTotal
          : po.paymentStatus === "Partially Paid"
          ? po.grandTotal * 0.5
          : 0);

      if (paidAmt > 0) {
        running -= paidAmt;
        rows.push({
          date: po.orderDate,
          ref: `${po.id}-PAY`,
          type: "Payment Settlement",
          debit: paidAmt,
          credit: 0,
          runningBalance: running,
          remarks: `Payment cleared to ${supplier.name}`,
        });
      }
    });
    return rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [supplierPOs, supplier.name]);

  const deliveryToneMap: Record<string, StatusTone> = {
    Draft: "info",
    Placed: "warning",
    Received: "success",
    Cancelled: "destructive",
  };

  return (
    <AppShell
      title={`Supplier Profile — ${supplier.name}`}
      subtitle={`Vendor ID: ${supplier.id} | Location: ${supplier.city}`}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1 text-xs font-bold cursor-pointer"
            onClick={() => router.navigate({ to: "/suppliers" })}
          >
            <ArrowLeft className="h-4 w-4" /> Back to Directory
          </Button>
          <Button
            size="sm"
            className="gap-1 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-sm"
            onClick={() => setIsEditing(true)}
          >
            <Edit3 className="h-4 w-4" /> Edit Vendor Info
          </Button>
        </div>
      }
    >
      {/* Header Overview Card */}
      <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-gradient-to-r from-card via-card to-muted/20">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              <Avatar className="h-14 w-14 border-2 border-primary/20 shadow-sm">
                <AvatarFallback className="bg-primary/10 text-primary font-extrabold text-xl">
                  {supplier.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-xl font-bold text-foreground">{supplier.name}</h1>
                  <Badge variant="outline" className="text-xs font-bold bg-primary/10 text-primary border-primary/30">
                    {supplier.id}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <span className="flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-primary" /> {supplier.contact} (Contact)
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-primary" /> +91 {supplier.phone}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-primary" /> {supplier.email}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground/80 mt-1 flex items-center justify-center sm:justify-start gap-1">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  {supplier.address || `${supplier.city}, India`} | GSTIN: <span className="font-mono font-bold text-foreground/90">{supplier.gst || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBlock
          label="Total Procurement Volume"
          value={`₹${totalValue.toLocaleString("en-IN")}`}
          hint="Cumulative PO order value"
          icon={ShoppingBag}
          tone="primary"
        />
        <StatBlock
          label="Total Payments Cleared"
          value={`₹${totalPaid.toLocaleString("en-IN")}`}
          hint="Paid vendor invoices"
          icon={CheckCircle2}
          tone="success"
        />
        <StatBlock
          label="Accounts Payable Balance"
          value={`₹${dueAmount.toLocaleString("en-IN")}`}
          hint="Current outstanding ledger balance"
          icon={Coins}
          tone={dueAmount > 0 ? "destructive" : "success"}
        />
        <StatBlock
          label="Purchase Orders Raised"
          value={String(totalCount)}
          hint="Total POs issued to supplier"
          icon={FileText}
          tone="info"
        />
      </div>

      {/* Detailed Profile Tabs */}
      <Tabs defaultValue="pos" className="mt-4">
        <TabsList className="w-full sm:w-auto justify-start sm:justify-center overflow-x-auto sm:overflow-x-visible flex-nowrap sm:flex-wrap scrollbar-none bg-transparent sm:bg-muted/40 border-b sm:border border-border/60 h-auto sm:h-9 p-0 sm:p-1 shrink-0 gap-1.5 sm:gap-0">
          <TabsTrigger value="pos" className="gap-2 text-xs font-semibold px-3 shrink-0">
            <FileText className="h-4 w-4" />
            Purchase Orders ({supplierPOs.length})
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2 text-xs font-semibold px-3 shrink-0">
            <Package className="h-4 w-4" />
            Purchased Products ({purchasedProducts.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-2 text-xs font-semibold px-3 shrink-0">
            <CreditCard className="h-4 w-4" />
            Payments ({paymentHistory.length})
          </TabsTrigger>
          <TabsTrigger value="ledger" className="gap-2 text-xs font-semibold px-3 shrink-0">
            <BookOpen className="h-4 w-4" />
            Financial Ledger
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-2 text-xs font-semibold px-3 shrink-0">
            <Paperclip className="h-4 w-4" />
            Documents ({docs.length})
          </TabsTrigger>
          <TabsTrigger value="notes" className="gap-2 text-xs font-semibold px-3 shrink-0">
            <MessageSquare className="h-4 w-4" />
            Notes ({internalNotes.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PURCHASE ORDERS */}
        <TabsContent value="pos" className="space-y-0 mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm sm:min-w-full min-w-[800px]">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">PO Number</th>
                    <th className="px-4 py-3">Order Date</th>
                    <th className="px-4 py-3">Expected Date</th>
                    <th className="px-4 py-3">Destination Warehouse</th>
                    <th className="px-4 py-3 font-right">Grand Total</th>
                    <th className="px-4 py-3">Delivery Status</th>
                    <th className="px-4 py-3">Payment Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierPOs.map((po) => (
                    <tr key={po.id} className="border-b last:border-0 align-middle hover:bg-muted/30">
                      <td className="px-4 py-3 font-bold text-primary">{po.id}</td>
                      <td className="px-4 py-3 text-muted-foreground">{po.orderDate}</td>
                      <td className="px-4 py-3 text-muted-foreground">{po.expectedDate}</td>
                      <td className="px-4 py-3 text-foreground/90">{po.warehouse}</td>
                      <td className="px-4 py-3 font-bold text-foreground">₹{po.grandTotal?.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={deliveryToneMap[po.deliveryStatus] ?? "muted"}>
                          {po.deliveryStatus}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={
                            po.paymentStatus === "Paid"
                              ? "success"
                              : po.paymentStatus === "Partially Paid"
                              ? "warning"
                              : "destructive"
                          }
                        >
                          {po.paymentStatus}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-bold gap-1 cursor-pointer"
                          onClick={() => setSelectedPO(po)}
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {supplierPOs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-muted-foreground italic">
                        No purchase orders recorded for this supplier yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 2: PRODUCTS PURCHASED */}
        <TabsContent value="products" className="space-y-0 mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm sm:min-w-full min-w-[800px]">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Product / Spare Part Name</th>
                    <th className="px-4 py-3 text-center">Total Qty Procured</th>
                    <th className="px-4 py-3">Avg Unit Cost</th>
                    <th className="px-4 py-3">Last Unit Price</th>
                    <th className="px-4 py-3">Last Purchase Date</th>
                    <th className="px-4 py-3 text-right">Total Spent</th>
                  </tr>
                </thead>
                <tbody>
                  {purchasedProducts.map((p, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/30">
                      <td className="px-4 py-3 font-semibold text-foreground">{p.name}</td>
                      <td className="px-4 py-3 text-center font-bold text-primary">{p.totalQty} units</td>
                      <td className="px-4 py-3 text-muted-foreground">₹{p.avgPrice.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 font-medium text-foreground">₹{p.lastPrice.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.lastDate}</td>
                      <td className="px-4 py-3 text-right font-bold text-foreground">₹{p.totalPrice.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                  {purchasedProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-muted-foreground italic">
                        No catalog items procured from this supplier yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 3: PAYMENTS */}
        <TabsContent value="payments" className="space-y-0 mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm sm:min-w-full min-w-[700px]">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Payment Date</th>
                    <th className="px-4 py-3">Transaction Reference</th>
                    <th className="px-4 py-3">Payment Mode</th>
                    <th className="px-4 py-3 font-right">Amount Cleared</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentHistory.map((p, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/30">
                      <td className="px-4 py-3 text-muted-foreground">{p.date}</td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{p.ref}</td>
                      <td className="px-4 py-3 text-foreground/80">{p.mode}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600 dark:text-emerald-400">₹{p.amount.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge tone="success">{p.status}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                  {paymentHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-muted-foreground italic">
                        No payment records found for this vendor.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 4: FINANCIAL LEDGER */}
        <TabsContent value="ledger" className="space-y-0 mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <div className="p-4 border-b bg-muted/30 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-foreground">Supplier Double-Entry Ledger</h3>
                <p className="text-xs text-muted-foreground">Chronological log of invoices raised (Credits) and payments issued (Debits).</p>
              </div>
              <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1 cursor-pointer" onClick={() => window.print()}>
                <Download className="h-3.5 w-3.5" /> Export Statement
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm sm:min-w-full min-w-[900px]">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reference #</th>
                    <th className="px-4 py-3">Voucher Type</th>
                    <th className="px-4 py-3">Remarks</th>
                    <th className="px-4 py-3 text-right text-emerald-600">Debit (Paid)</th>
                    <th className="px-4 py-3 text-right text-rose-600">Credit (Billed)</th>
                    <th className="px-4 py-3 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerRows.map((r, idx) => (
                    <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/30">
                      <td className="px-4 py-3 text-muted-foreground">{r.date}</td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-primary">{r.ref}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-bold py-0.5",
                            r.type === "Payment Settlement"
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                              : "bg-blue-500/10 text-blue-600 border-blue-500/30"
                          )}
                        >
                          {r.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground truncate max-w-[220px]">{r.remarks}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">
                        {r.debit > 0 ? `₹${r.debit.toLocaleString("en-IN")}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600">
                        {r.credit > 0 ? `₹${r.credit.toLocaleString("en-IN")}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-foreground">
                        ₹{r.runningBalance.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                  {ledgerRows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-muted-foreground italic">
                        No financial transactions logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 5: DOCUMENTS */}
        <TabsContent value="documents" className="space-y-0 mt-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-sm text-foreground">Supplier Compliance & Contracts</h3>
                <p className="text-xs text-muted-foreground">GST Certificates, PAN Cards, MSME details and agreements.</p>
              </div>
              <Button
                size="sm"
                className="gap-1 font-bold text-xs bg-primary text-white cursor-pointer"
                onClick={() => docInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" /> Upload Document
              </Button>
              <input type="file" ref={docInputRef} onChange={handleUploadDoc} className="hidden" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {docs.map((doc, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <Paperclip className="h-5 w-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{doc.name}</div>
                      <div className="text-[10px] text-muted-foreground">{doc.type} • {doc.size}</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => toast.info(`Downloading ${doc.name}...`)}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* TAB 6: INTERNAL NOTES */}
        <TabsContent value="notes" className="space-y-0 mt-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] p-5 space-y-4">
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-foreground">Internal Log Notes</h3>
              <div className="flex gap-2">
                <Textarea
                  rows={2}
                  placeholder="Enter internal remark, pricing agreement note or contact log..."
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  className="text-xs resize-none"
                />
                <Button size="sm" className="h-auto font-bold bg-primary text-white" onClick={handleAddNote}>
                  Add Note
                </Button>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {internalNotes.map((note) => (
                <div key={note.id} className="p-3 rounded-lg border bg-muted/30 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                    <span className="font-bold text-foreground">{note.userName} ({note.role})</span>
                    <span>{note.date}</span>
                  </div>
                  <p className="text-foreground/90 font-medium">{note.content}</p>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Drawer: Edit Supplier Info */}
      <AddDrawer
        title="Edit Supplier Vendor Profile"
        description="Update contact details, company address, and tax information."
        open={isEditing}
        onOpenChange={setIsEditing}
        onSave={handleSaveSupplierProfile}
        onCancel={() => setIsEditing(false)}
        submitLabel="Update Supplier Info"
      >
        <Field label="Supplier Company Name" required>
          <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact Person" required>
            <Input value={editContact} onChange={(e) => setEditContact(e.target.value)} />
          </Field>
          <Field label="Phone Number" required>
            <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email Address">
            <Input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
          </Field>
          <Field label="Location City" required>
            <Input value={editCity} onChange={(e) => setEditCity(e.target.value)} />
          </Field>
        </div>
        <Field label="GSTIN Number">
          <Input value={editGst} onChange={(e) => setEditGst(e.target.value)} />
        </Field>
        <Field label="Address">
          <Input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} />
        </Field>
      </AddDrawer>

      {/* PO Detail Sheet */}
      <Sheet open={!!selectedPO} onOpenChange={(open) => !open && setSelectedPO(null)}>
        <SheetContent className="sm:max-w-xl overflow-y-auto">
          {selectedPO && (
            <div className="space-y-5">
              <SheetHeader className="pb-3 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <SheetTitle className="text-base font-bold flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-primary" />
                    {selectedPO.id}
                  </SheetTitle>
                  <StatusBadge tone={deliveryToneMap[selectedPO.deliveryStatus] ?? "muted"}>
                    {selectedPO.deliveryStatus}
                  </StatusBadge>
                </div>
                <SheetDescription className="text-xs text-muted-foreground mt-1">
                  Issued on {selectedPO.orderDate} to {selectedPO.supplierName}
                </SheetDescription>
              </SheetHeader>

              <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg border text-xs">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Warehouse</span>
                  <span className="font-semibold text-foreground">{selectedPO.warehouse}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Expected Date</span>
                  <span className="font-semibold text-foreground">{selectedPO.expectedDate}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Line Items</h4>
                <div className="border rounded-lg overflow-hidden text-xs">
                  <table className="w-full">
                    <thead className="bg-muted/50 font-semibold border-b">
                      <tr>
                        <th className="p-2 text-left">Item Name</th>
                        <th className="p-2 text-center">Qty</th>
                        <th className="p-2 text-right">Cost</th>
                        <th className="p-2 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPO.items?.map((item: any, idx: number) => (
                        <tr key={idx} className="border-b last:border-0">
                          <td className="p-2 font-medium">{item.name}</td>
                          <td className="p-2 text-center">{item.quantity || item.qty}</td>
                          <td className="p-2 text-right">₹{item.cost?.toLocaleString("en-IN")}</td>
                          <td className="p-2 text-right font-bold">₹{item.subtotal?.toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-3 bg-muted/30 rounded-lg border space-y-1 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal:</span>
                  <span>₹{selectedPO.subtotal?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tax Total:</span>
                  <span>₹{selectedPO.taxTotal?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Freight:</span>
                  <span>₹{selectedPO.freight?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-foreground pt-1 border-t">
                  <span>Grand Total:</span>
                  <span>₹{selectedPO.grandTotal?.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
