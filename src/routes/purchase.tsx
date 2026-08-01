import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  ShoppingBag,
  Truck,
  TrendingUp,
  CheckCircle2,
  Plus,
  Trash2,
  Search,
  Mail,
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  Eye,
  FileText,
  Warehouse,
  Coins,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  LayoutGrid,
  ArrowLeft,
  History,
  Paperclip,
  MessageSquare,
  PlusCircle,
  DownloadCloud,
  Printer,
  Edit3,
  AlertTriangle,
  User,
  Globe,
  BarChart3,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { checkAccess, hasPermission, PermissionKey } from "@/lib/permissions";

export const Route = createFileRoute("/purchase")({
  head: () => ({
    meta: [
      { title: "Purchase Orders & Procurement — Service360" },
      { name: "description", content: "Procure inventory items, manage wholesale vendors, and issue purchase orders statefully." }
    ],
  }),
  component: PurchasePage,
});

// Mock database lists
const initialSuppliers = [
  { id: "SPL-001", name: "Kent RO Systems Ltd.", contact: "Anil Kumar", phone: "9876543210", email: "contact@kent.co.in", city: "Noida", activeOrders: 1 },
  { id: "SPL-002", name: "Luminous Power Technologies", contact: "Rajesh Shah", phone: "9876543211", email: "supply@luminous.com", city: "Gurugram", activeOrders: 1 },
  { id: "SPL-003", name: "Daikin Airconditioning India", contact: "Monica Sen", phone: "9876543212", email: "parts@daikin.in", city: "Neemrana", activeOrders: 0 },
  { id: "SPL-004", name: "Hikvision Security India", contact: "Vikram Dev", phone: "9876543213", email: "b2b@hikvision.in", city: "Mumbai", activeOrders: 0 },
  { id: "SPL-005", name: "Blue Star Ltd.", contact: "Sanjay Dutt", phone: "9876543214", email: "procurement@bluestar.in", city: "Pune", activeOrders: 1 }
];

const availableItems = [
  { id: "ITM-001", name: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", type: "Spare Part", cost: 650, tax: 18 },
  { id: "ITM-002", name: "Solar Inverter 3kVA SineWave", sku: "PR-INV-3K", type: "Product", cost: 24500, tax: 12 },
  { id: "ITM-003", name: "Copper Tubing Coil 1/4\" (15m)", sku: "SP-COP-14", type: "Spare Part", cost: 1800, tax: 18 },
  { id: "ITM-004", name: "Daikin Compressor 1.5TR R32", sku: "SP-COMP-15", type: "Spare Part", cost: 8200, tax: 18 },
  { id: "ITM-005", name: "Cat6 LAN Network Cable 305m", sku: "SP-CAT6-305", type: "Spare Part", cost: 6400, tax: 18 },
  { id: "ITM-006", name: "Hikvision CCTV Dome Camera 4MP", sku: "PR-CCTV-4M", type: "Product", cost: 1950, tax: 18 },
  { id: "ITM-007", name: "Lead Acid Tubular Battery 150Ah", sku: "PR-BAT-150", type: "Product", cost: 9800, tax: 12 }
];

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
    deliveryStatus: "Received", // Draft, Placed, Received, Cancelled
    paymentStatus: "Paid", // Unpaid, Partially Paid, Paid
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
    notes: "Initial advance payment of 40% cleared. Logistics tracking ID: LUM-TRACK-7819."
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
    notes: "Awaiting final review from internal procurement head before raising order dispatch request."
  }
];

type POItemInput = {
  itemId: string;
  name: string;
  sku: string;
  cost: number;
  quantity: number;
  tax: number;
  subtotal: number;
};

function StatBlock({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: any;
  tone: "primary" | "success" | "info" | "warning" | "destructive";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning-foreground",
    destructive: "bg-destructive/10 text-destructive",
  };
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PurchasePage() {
  const router = useRouter();

  // Sync stateful suppliers & POs
  const [suppliers, setSuppliers] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialSuppliers;
    const saved = localStorage.getItem("service360_suppliers");
    return saved ? JSON.parse(saved) : initialSuppliers;
  });

  const [purchaseOrders, setPurchaseOrders] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialPurchaseOrders;
    const saved = localStorage.getItem("service360_purchase_orders");
    return saved ? JSON.parse(saved) : initialPurchaseOrders;
  });

  useEffect(() => {
    localStorage.setItem("service360_suppliers", JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem("service360_purchase_orders", JSON.stringify(purchaseOrders));
  }, [purchaseOrders]);

  // Tab & search states
  const [activeTab, setActiveTab] = useState("pos");
  const [searchQuery, setSearchQuery] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedSupplierProfileId, setSelectedSupplierProfileId] = useState<string | null>(null);
  const [poView, setPoView] = useState<"table" | "card">("table");
  const [supplierView, setSupplierView] = useState<"card" | "table">("card");

  // Pagination state for PO table
  const [poPage, setPoPage] = useState(1);
  const [poPageSize, setPoPageSize] = useState(10);

  // Add / Edit Drawers states
  const [isAddingPO, setIsAddingPO] = useState(false);
  const [isEditingPO, setIsEditingPO] = useState(false);
  const [editingPOId, setEditingPOId] = useState<string | null>(null);

  // Form states
  const [formSupplierId, setFormSupplierId] = useState("");
  const [formWarehouse, setFormWarehouse] = useState("Bengaluru Main Warehouse");
  const [formOrderDate, setFormOrderDate] = useState("");
  const [formExpectedDate, setFormExpectedDate] = useState("");
  const [formFreight, setFormFreight] = useState(0);
  const [formNotes, setFormNotes] = useState("");
  const [formItems, setFormItems] = useState<POItemInput[]>([
    { itemId: "", name: "", sku: "", cost: 0, quantity: 1, tax: 18, subtotal: 0 }
  ]);

  // View PO Drawer states
  const [selectedPO, setSelectedPO] = useState<any | null>(null);
  const [isViewingPO, setIsViewingPO] = useState(false);

  // Reset Form
  const resetForm = () => {
    setFormSupplierId("");
    setFormWarehouse("Bengaluru Main Warehouse");
    setFormOrderDate(new Date().toISOString().split("T")[0]);
    setFormExpectedDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]);
    setFormFreight(0);
    setFormNotes("");
    setFormItems([{ itemId: "", name: "", sku: "", cost: 0, quantity: 1, tax: 18, subtotal: 0 }]);
  };

  // KPI Calculations
  const kpis = useMemo(() => {
    const totalCount = purchaseOrders.length;
    const pendingDelivery = purchaseOrders.filter(o => o.deliveryStatus === "Placed").length;
    const totalSpent = purchaseOrders
      .filter(o => o.deliveryStatus === "Received")
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const unpaidAmount = purchaseOrders
      .filter(o => o.paymentStatus !== "Paid" && o.deliveryStatus !== "Cancelled")
      .reduce((sum, o) => {
        if (o.paymentStatus === "Unpaid") return sum + o.grandTotal;
        if (o.paymentStatus === "Partially Paid") return sum + (o.grandTotal * 0.5); // Mock 50% paid
        return sum;
      }, 0);

    return { totalCount, pendingDelivery, totalSpent, unpaidAmount };
  }, [purchaseOrders]);

  // Handle Item Row Changes
  const handleItemChange = (index: number, field: keyof POItemInput, value: any) => {
    const updated = [...formItems];
    const row = { ...updated[index] };

    if (field === "itemId") {
      const match = availableItems.find(item => item.id === value);
      if (match) {
        row.itemId = match.id;
        row.name = match.name;
        row.sku = match.sku;
        row.cost = match.cost;
        row.tax = match.tax;
      }
    } else {
      (row as any)[field] = value;
    }

    // Recalculate row subtotal
    row.subtotal = row.cost * row.quantity;
    updated[index] = row;
    setFormItems(updated);
  };

  const handleAddItemRow = () => {
    setFormItems([...formItems, { itemId: "", name: "", sku: "", cost: 0, quantity: 1, tax: 18, subtotal: 0 }]);
  };

  const handleRemoveItemRow = (index: number) => {
    if (formItems.length === 1) {
      toast.warning("A Purchase Order must contain at least one item.");
      return;
    }
    setFormItems(formItems.filter((_, i) => i !== index));
  };

  // Compute Active Form Totals
  const formTotals = useMemo(() => {
    const subtotal = formItems.reduce((sum, item) => sum + item.subtotal, 0);
    const taxTotal = formItems.reduce((sum, item) => sum + (item.subtotal * (item.tax / 100)), 0);
    const grandTotal = subtotal + taxTotal + Number(formFreight || 0);
    return { subtotal, taxTotal, grandTotal };
  }, [formItems, formFreight]);

  // Add PO Save Trigger
  const handleSaveAddPO = () => {
    if (!formSupplierId) {
      toast.error("Please select a supplier.");
      return;
    }
    const invalidItem = formItems.find(item => !item.itemId || item.quantity <= 0 || item.cost <= 0);
    if (invalidItem) {
      toast.error("Please configure all item details, quantity, and unit cost.");
      return;
    }

    const supplierMatch = suppliers.find(s => s.id === formSupplierId);
    const newPO = {
      id: `PO-${new Date().getFullYear()}-${String(purchaseOrders.length + 1).padStart(3, "0")}`,
      supplierId: formSupplierId,
      supplierName: supplierMatch ? supplierMatch.name : "Unknown Supplier",
      orderDate: formOrderDate,
      expectedDate: formExpectedDate,
      warehouse: formWarehouse,
      items: formItems,
      subtotal: formTotals.subtotal,
      taxTotal: formTotals.taxTotal,
      freight: Number(formFreight),
      grandTotal: formTotals.grandTotal,
      deliveryStatus: "Placed", // Auto set as Placed
      paymentStatus: "Unpaid",
      notes: formNotes
    };

    setPurchaseOrders([newPO, ...purchaseOrders]);
    
    // Update supplier active orders count
    setSuppliers(suppliers.map(s => {
      if (s.id === formSupplierId) {
        return { ...s, activeOrders: s.activeOrders + 1 };
      }
      return s;
    }));

    setIsAddingPO(false);
    toast.success(`Purchase Order ${newPO.id} raised successfully!`);
    resetForm();
  };

  // Open Edit PO
  const handleOpenEdit = (po: any) => {
    if (!checkAccess("edit_stock", "modify purchase orders")) return;
    if (po.deliveryStatus !== "Draft") {
      toast.error("Only POs in 'Draft' status can be modified.");
      return;
    }
    setEditingPOId(po.id);
    setFormSupplierId(po.supplierId);
    setFormWarehouse(po.warehouse);
    setFormOrderDate(po.orderDate);
    setFormExpectedDate(po.expectedDate);
    setFormFreight(po.freight);
    setFormNotes(po.notes || "");
    setFormItems(po.items);
    setIsEditingPO(true);
  };

  // Save Edit PO
  const handleSaveEditPO = () => {
    if (!editingPOId) return;
    const invalidItem = formItems.find(item => !item.itemId || item.quantity <= 0 || item.cost <= 0);
    if (invalidItem) {
      toast.error("Please configure all item details, quantity, and cost.");
      return;
    }

    const supplierMatch = suppliers.find(s => s.id === formSupplierId);
    setPurchaseOrders(purchaseOrders.map(o => {
      if (o.id === editingPOId) {
        return {
          ...o,
          supplierId: formSupplierId,
          supplierName: supplierMatch ? supplierMatch.name : o.supplierName,
          orderDate: formOrderDate,
          expectedDate: formExpectedDate,
          warehouse: formWarehouse,
          items: formItems,
          subtotal: formTotals.subtotal,
          taxTotal: formTotals.taxTotal,
          freight: Number(formFreight),
          grandTotal: formTotals.grandTotal,
          notes: formNotes
        };
      }
      return o;
    }));

    setIsEditingPO(false);
    setEditingPOId(null);
    toast.success(`Purchase Order ${editingPOId} updated.`);
    resetForm();
  };

  // Mark items as Received
  const handleReceivePO = (po: any) => {
    if (!checkAccess("edit_stock", "receive inventory goods")) return;
    
    setPurchaseOrders(purchaseOrders.map(o => {
      if (o.id === po.id) {
        return { ...o, deliveryStatus: "Received", paymentStatus: "Paid" };
      }
      return o;
    }));

    // Update active orders count for vendor
    setSuppliers(suppliers.map(s => {
      if (s.id === po.supplierId) {
        return { ...s, activeOrders: Math.max(0, s.activeOrders - 1) };
      }
      return s;
    }));

    toast.success(`Consignment for ${po.id} marked as Received! Stock levels allocated to ${po.warehouse}.`);
    
    if (selectedPO?.id === po.id) {
      setSelectedPO({ ...selectedPO, deliveryStatus: "Received", paymentStatus: "Paid" });
    }
  };

  // Cancel PO
  const handleCancelPO = (po: any) => {
    if (!checkAccess("edit_stock", "cancel orders")) return;

    setPurchaseOrders(purchaseOrders.map(o => {
      if (o.id === po.id) {
        return { ...o, deliveryStatus: "Cancelled" };
      }
      return o;
    }));

    setSuppliers(suppliers.map(s => {
      if (s.id === po.supplierId) {
        return { ...s, activeOrders: Math.max(0, s.activeOrders - 1) };
      }
      return s;
    }));

    toast.info(`Purchase Order ${po.id} has been cancelled.`);
  };

  // Delete PO
  const handleDeletePO = (id: string) => {
    if (!checkAccess("edit_stock", "delete records")) return;
    
    const target = purchaseOrders.find(o => o.id === id);
    if (target && target.deliveryStatus === "Placed") {
      setSuppliers(suppliers.map(s => {
        if (s.id === target.supplierId) {
          return { ...s, activeOrders: Math.max(0, s.activeOrders - 1) };
        }
        return s;
      }));
    }

    setPurchaseOrders(purchaseOrders.filter(o => o.id !== id));
    toast.success(`Purchase Order ${id} deleted.`);
  };

  // Filter Logic
  const filteredPOs = useMemo(() => {
    return purchaseOrders.filter(o => {
      const matchQuery = 
        o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.supplierName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.warehouse.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchSupplier = supplierFilter === "all" || o.supplierId === supplierFilter;
      const matchStatus = statusFilter === "all" || o.deliveryStatus === statusFilter;

      return matchQuery && matchSupplier && matchStatus;
    });
  }, [purchaseOrders, searchQuery, supplierFilter, statusFilter]);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.contact.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [suppliers, searchQuery]);

  // Pagination calculations for PO table
  const poTotalItems = filteredPOs.length;
  const poTotalPages = Math.ceil(poTotalItems / poPageSize) || 1;
  const poActivePage = Math.min(poPage, poTotalPages);
  const poStartIndex = (poActivePage - 1) * poPageSize;
  const poEndIndex = Math.min(poStartIndex + poPageSize, poTotalItems);
  const poPaginated = filteredPOs.slice(poStartIndex, poEndIndex);

  // Delivery and payment status tone maps
  const deliveryToneMap: Record<string, StatusTone> = {
    Draft: "info",
    Placed: "warning",
    Received: "success",
    Cancelled: "destructive",
  };
  const paymentToneMap: Record<string, StatusTone> = {
    Unpaid: "destructive",
    "Partially Paid": "warning",
    Paid: "success",
  };

  if (selectedSupplierProfileId) {
    return (
      <SupplierProfileView
        supplierId={selectedSupplierProfileId}
        onBack={() => setSelectedSupplierProfileId(null)}
        purchaseOrders={purchaseOrders}
        suppliers={suppliers}
        setSuppliers={setSuppliers}
        router={router}
      />
    );
  }

  return (
    <AppShell
      title="Purchase & Procurement"
      subtitle="Manage item procurements, PO invoice status, and stock loading allocations."
      actions={
        <Button
          size="sm"
          className="cursor-pointer"
          onClick={() => {
            if (checkAccess("edit_stock", "raise purchase orders")) {
              router.navigate({ to: "/purchase/new" });
            }
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Raise Purchase Order
        </Button>
      }
    >
      {/* KPI Cards — matching expenses StatBlock style exactly */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock
          label="Active Orders"
          value={String(kpis.pendingDelivery)}
          hint="Purchase orders in transit"
          icon={Truck}
          tone="warning"
        />
        <StatBlock
          label="Procurement Volume"
          value={`₹${(kpis.totalSpent / 100000).toFixed(1)}L`}
          hint="Total value of received stock"
          icon={ShoppingBag}
          tone="success"
        />
        <StatBlock
          label="Total Orders Raised"
          value={String(kpis.totalCount)}
          hint="Cumulative procurement entries"
          icon={TrendingUp}
          tone="primary"
        />
        <StatBlock
          label="Accounts Payable"
          value={`₹${(kpis.unpaidAmount / 100000).toFixed(1)}L`}
          hint="Due supplier invoice balances"
          icon={Coins}
          tone="destructive"
        />
      </div>

      {/* Primary Workspace Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
        <TabsList className="w-full sm:w-auto bg-muted/30 border border-border/60">
          <TabsTrigger value="pos" className="gap-2 text-xs font-semibold px-4">
            <FileText className="h-4 w-4" />
            Purchase Orders
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="gap-2 text-xs font-semibold px-4">
            <Warehouse className="h-4 w-4" />
            Suppliers Directory
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Purchase Orders Listing */}
        <TabsContent value="pos" className="space-y-0">
          {/* Filter section — matching expenses exactly */}
          <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPoPage(1);
                  }}
                  placeholder="Search PO#, supplier or warehouse..."
                  className="h-10 rounded-full border-border/70 pl-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select value={supplierFilter} onValueChange={(v) => { setSupplierFilter(v); setPoPage(1); }}>
                  <SelectTrigger className="h-10 w-full rounded-md sm:w-48 bg-background border-border">
                    <SelectValue placeholder="All Suppliers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Suppliers</SelectItem>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPoPage(1); }}>
                  <SelectTrigger className="h-10 w-full rounded-md sm:w-40 bg-background border-border">
                    <SelectValue placeholder="Delivery Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                    <SelectItem value="Placed">Placed</SelectItem>
                    <SelectItem value="Received">Received</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  onClick={() => window.print()}
                  className="h-10 text-xs border-border/70 cursor-pointer flex items-center gap-1.5 px-4 bg-background"
                >
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Export</span>
                </Button>

                <div className="flex items-center gap-1 border rounded-lg p-0.5 bg-muted shrink-0 shadow-sm">
                  <Button
                    variant={poView === "table" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 rounded-md"
                    onClick={() => setPoView("table")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={poView === "card" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 rounded-md"
                    onClick={() => setPoView("card")}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
          {/* Table card — matching expenses Card + HTML table style exactly */}
          <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            {poView === "table" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">PO Number</th>
                      <th className="px-4 py-3">Supplier / Vendor</th>
                      <th className="px-4 py-3">Order Date</th>
                      <th className="px-4 py-3">Destination Hub</th>
                      <th className="px-4 py-3 text-right">Total Cost</th>
                      <th className="px-4 py-3">Delivery</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {poPaginated.map((o) => (
                      <tr key={o.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 font-mono text-primary font-bold">
                          <button
                            onClick={() => { setSelectedPO(o); setIsViewingPO(true); }}
                            className="hover:underline"
                          >
                            {o.id}
                          </button>
                        </td>
                        <td className="px-4 py-4 font-semibold text-foreground/80">{o.supplierName}</td>
                        <td className="px-4 py-4 text-muted-foreground">{o.orderDate}</td>
                        <td className="px-4 py-4 text-slate-600 font-medium">{o.warehouse}</td>
                        <td className="px-4 py-4 font-extrabold text-slate-900 text-right">
                          ₹{o.grandTotal.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge tone={deliveryToneMap[o.deliveryStatus] ?? "muted"}>
                            {o.deliveryStatus}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge tone={paymentToneMap[o.paymentStatus] ?? "muted"}>
                            {o.paymentStatus}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => { setSelectedPO(o); setIsViewingPO(true); }}
                            className="flex items-center gap-1 cursor-pointer ml-auto"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {poPaginated.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-12 text-center text-muted-foreground italic">
                          No matching purchase orders found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 bg-muted/10 border-b">
                {poPaginated.map((o) => (
                  <Card 
                    key={o.id} 
                    className="overflow-hidden border border-border/60 hover:border-primary/30 transition shadow-sm hover:shadow-md cursor-pointer bg-card flex flex-col justify-between"
                    onClick={() => { setSelectedPO(o); setIsViewingPO(true); }}
                  >
                    <CardHeader className="bg-muted/40 p-4 border-b border-border/50">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-sm font-mono font-bold text-primary">{o.id}</CardTitle>
                          <CardDescription className="text-xs font-semibold text-muted-foreground mt-0.5">{o.supplierName}</CardDescription>
                        </div>
                        <div className="flex flex-col gap-1 items-end shrink-0">
                          <StatusBadge tone={deliveryToneMap[o.deliveryStatus] ?? "muted"}>{o.deliveryStatus}</StatusBadge>
                          <StatusBadge tone={paymentToneMap[o.paymentStatus] ?? "muted"}>{o.paymentStatus}</StatusBadge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Order Date</span>
                          <span className="font-semibold text-foreground/80">{o.orderDate}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Destination</span>
                          <span className="font-semibold text-foreground/80 truncate block">{o.warehouse}</span>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground font-semibold">Total Cost:</span>
                        <span className="text-base font-extrabold text-foreground">₹{o.grandTotal.toLocaleString("en-IN")}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {poPaginated.length === 0 && (
                  <div className="col-span-full py-12 text-center text-muted-foreground italic bg-card rounded-lg border">
                    No matching purchase orders found.
                  </div>
                )}
              </div>
            )}

            {/* Pagination footer — matching expenses exactly */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <Select
                  value={String(poPageSize)}
                  onValueChange={(val) => {
                    setPoPageSize(Number(val));
                    setPoPage(1);
                  }}
                >
                  <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                    <SelectValue placeholder={String(poPageSize)} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                <span>entries</span>
              </div>

              <span>
                Showing {poTotalItems === 0 ? 0 : poStartIndex + 1} to {poEndIndex} of {poTotalItems} entries
              </span>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPoPage((p) => Math.max(1, p - 1))}
                  disabled={poActivePage === 1}
                  className="h-8 px-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>

                {Array.from({ length: poTotalPages }, (_, i) => i + 1).map((p) => (
                  <Button
                    key={p}
                    variant={p === poActivePage ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setPoPage(p)}
                    className={cn(
                      "h-8 w-8 p-0",
                      p === poActivePage && "bg-primary text-primary-foreground",
                    )}
                  >
                    {p}
                  </Button>
                ))}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPoPage((p) => Math.min(poTotalPages, p + 1))}
                  disabled={poActivePage === poTotalPages}
                  className="h-8 px-2"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 2: Suppliers Directory */}
        <TabsContent value="suppliers" className="space-y-0">
          {/* Supplier search — same filter card style */}
          <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search vendor name, contact person or city..."
                  className="h-10 rounded-full border-border/70 pl-9"
                />
              </div>

              <div className="flex items-center gap-1 border rounded-lg p-0.5 bg-muted shrink-0 shadow-sm self-end sm:self-auto">
                <Button
                  variant={supplierView === "table" ? "secondary" : "ghost"}
                  size="icon"
                  className="h-8 w-8 rounded-md"
                  onClick={() => setSupplierView("table")}
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={supplierView === "card" ? "secondary" : "ghost"}
                  size="icon"
                  className="h-8 w-8 rounded-md"
                  onClick={() => setSupplierView("card")}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {supplierView === "table" ? (
            <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">Supplier Name</th>
                      <th className="px-4 py-3">Contact Person</th>
                      <th className="px-4 py-3">Location City</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 text-center">Active Orders</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSuppliers.map((sup) => (
                      <tr 
                        key={sup.id} 
                        className="border-b last:border-0 align-middle hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() => setSelectedSupplierProfileId(sup.id)}
                      >
                        <td className="px-4 py-3 font-semibold text-foreground/80 flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {sup.name.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-foreground/90">{sup.name}</div>
                            <div className="text-[10px] text-muted-foreground tracking-wider font-mono uppercase">{sup.id}</div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{sup.contact}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            {sup.city}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">+91 {sup.phone}</td>
                        <td className="px-4 py-3 text-muted-foreground truncate max-w-[150px]">{sup.email}</td>
                        <td className="px-4 py-3 text-center">
                          {sup.activeOrders > 0 ? (
                            <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border border-amber-500/20 font-bold text-[10px] py-0.5">
                              {sup.activeOrders} Active
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSupplierProfileId(sup.id);
                            }}
                            className="flex items-center gap-1 cursor-pointer ml-auto"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Profile
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {filteredSuppliers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-muted-foreground italic">
                          No suppliers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredSuppliers.map((sup) => (
                <Card 
                  key={sup.id} 
                  className="overflow-hidden border border-border/60 hover:border-primary/30 transition shadow-sm hover:shadow-md cursor-pointer bg-card"
                  onClick={() => setSelectedSupplierProfileId(sup.id)}
                >
                  <CardHeader className="bg-muted/40 p-4 border-b border-border/50">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                            {sup.name.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-sm font-bold text-foreground/90">{sup.name}</CardTitle>
                          <CardDescription className="text-[10px] font-semibold tracking-wider text-primary uppercase mt-0.5">{sup.id}</CardDescription>
                        </div>
                      </div>
                      {sup.activeOrders > 0 && (
                        <Badge variant="secondary" className="text-[9px] bg-amber-500/10 text-amber-600 border border-amber-500/20 font-bold px-2 py-0.5">
                          {sup.activeOrders} Pending PO
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Contact Person</span>
                        <span className="font-semibold text-foreground/80">{sup.contact}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Location City</span>
                        <span className="font-semibold text-foreground/80 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                          {sup.city}
                        </span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-border/50 space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5" />
                        <span>+91 {sup.phone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5" />
                        <span className="truncate">{sup.email}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Sheet 1: Create Purchase Order Drawer */}
      <AddDrawer
        title="Raise Purchase Order"
        description="Raise a wholesale stock procurement request. Placed orders will wait for transit delivery confirmation."
        open={isAddingPO}
        onOpenChange={setIsAddingPO}
        onSave={handleSaveAddPO}
        onCancel={() => setIsAddingPO(false)}
        submitLabel="Place Purchase Order"
      >
        <div className="grid grid-cols-2 gap-4">
          <Field label="Supplier / Vendor" required>
            <Select value={formSupplierId} onValueChange={setFormSupplierId}>
              <SelectTrigger className="h-10 text-xs bg-background">
                <SelectValue placeholder="Choose Supplier" />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.city})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Destination Warehouse" required>
            <Select value={formWarehouse} onValueChange={setFormWarehouse}>
              <SelectTrigger className="h-10 text-xs bg-background">
                <SelectValue placeholder="Select Destination" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Bengaluru Main Warehouse">Bengaluru Main Warehouse</SelectItem>
                <SelectItem value="Hyderabad Regional Hub">Hyderabad Regional Hub</SelectItem>
                <SelectItem value="Chennai Regional Warehouse">Chennai Regional Warehouse</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-2">
          <Field label="Order Date" required>
            <Input 
              type="date" 
              value={formOrderDate} 
              onChange={e => setFormOrderDate(e.target.value)} 
            />
          </Field>
          <Field label="Expected Delivery Date" required>
            <Input 
              type="date" 
              value={formExpectedDate} 
              onChange={e => setFormExpectedDate(e.target.value)} 
            />
          </Field>
        </div>

        {/* Dynamic Procurement Line Items */}
        <div className="space-y-3 mt-4">
          <div className="flex items-center justify-between border-b pb-2 border-border/80">
            <h3 className="text-xs font-bold text-foreground/80 uppercase tracking-wider">Procurement Line Items</h3>
            <Button 
              type="button" 
              variant="outline" 
              size="sm" 
              className="h-7 text-xs font-semibold bg-background"
              onClick={handleAddItemRow}
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Item
            </Button>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {formItems.map((item, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row items-end gap-3 p-3 bg-muted/40 rounded-lg border border-border/40 relative">
                <div className="flex-1 min-w-[200px]">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Item Name {idx + 1}</span>
                  <Select 
                    value={item.itemId} 
                    onValueChange={(val) => handleItemChange(idx, "itemId", val)}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue placeholder="Select Catalog Item" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableItems.map(avail => (
                        <SelectItem key={avail.id} value={avail.id}>
                          {avail.name} ({avail.sku})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-[110px]">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Unit Cost (₹)</span>
                  <Input 
                    type="number" 
                    className="h-9 text-xs"
                    value={item.cost}
                    onChange={e => handleItemChange(idx, "cost", Number(e.target.value))}
                  />
                </div>

                <div className="w-[80px]">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Qty</span>
                  <Input 
                    type="number" 
                    className="h-9 text-xs text-center"
                    value={item.quantity}
                    onChange={e => handleItemChange(idx, "quantity", Number(e.target.value))}
                  />
                </div>

                <div className="w-[90px]">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Tax (GST %)</span>
                  <Select 
                    value={String(item.tax)} 
                    onValueChange={(val) => handleItemChange(idx, "tax", Number(val))}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="12">12% GST</SelectItem>
                      <SelectItem value="18">18% GST</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-[100px] text-right font-semibold text-xs py-2 bg-muted/20 px-2 rounded border border-border/20 self-stretch flex items-center justify-end">
                  ₹{item.subtotal.toLocaleString("en-IN")}
                </div>

                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 text-destructive hover:bg-destructive/10 shrink-0 self-end"
                  onClick={() => handleRemoveItemRow(idx)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Billing Financial Summaries */}
        <div className="bg-muted/40 p-4 rounded-lg border border-border/80 grid grid-cols-2 gap-4 mt-4 text-xs font-semibold">
          <div className="space-y-3">
            <Field label="Procurement Freight / Shipping (₹)">
              <Input 
                type="number" 
                value={formFreight || ""} 
                onChange={e => setFormFreight(Number(e.target.value))} 
                placeholder="e.g. 1500"
              />
            </Field>
            <Field label="Procurement terms / PO notes">
              <Input 
                value={formNotes} 
                onChange={e => setFormNotes(e.target.value)} 
                placeholder="Write specific conditions, shipping terms..."
              />
            </Field>
          </div>

          <div className="flex flex-col justify-end space-y-2 text-right border-l pl-4 border-border/60">
            <div className="flex justify-between text-muted-foreground">
              <span>Items Total:</span>
              <span>₹{formTotals.subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Estimated Tax (GST):</span>
              <span>₹{formTotals.taxTotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Freight Fees:</span>
              <span>₹{(formFreight || 0).toLocaleString("en-IN")}</span>
            </div>
            <div className="border-t pt-2 mt-2 flex justify-between font-bold text-sm text-foreground">
              <span>Grand Total Cost:</span>
              <span>₹{formTotals.grandTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </AddDrawer>

      {/* Sheet 2: View Purchase Order Details */}
      <Sheet open={isViewingPO} onOpenChange={setIsViewingPO}>
        <SheetContent className="sm:max-w-2xl overflow-y-auto">
          {selectedPO && (
            <div className="space-y-6">
              <SheetHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <SheetTitle className="text-lg font-bold flex items-center gap-2">
                      <ShoppingBag className="h-5 w-5 text-primary" />
                      {selectedPO.id}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                      Issued to {selectedPO.supplierName} on {selectedPO.orderDate}
                    </SheetDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge tone={deliveryToneMap[selectedPO.deliveryStatus] ?? "muted"}>
                      {selectedPO.deliveryStatus}
                    </StatusBadge>
                  </div>
                </div>
              </SheetHeader>

              {/* Status details card */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/40 rounded-lg border border-border/60 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">Supplier Vendor</span>
                  <span className="font-semibold text-foreground/80">{selectedPO.supplierName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">Destination Facility</span>
                  <span className="font-semibold text-foreground/80 flex items-center gap-1">
                    <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                    {selectedPO.warehouse}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">Order Date</span>
                  <span className="font-semibold text-foreground/80 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    {selectedPO.orderDate}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider mb-0.5">Expected Delivery</span>
                  <span className="font-semibold text-foreground/80 flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                    {selectedPO.expectedDate}
                  </span>
                </div>
              </div>

              {/* Purchase items list */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-foreground/80 uppercase tracking-wider pb-1.5 border-b border-border/40">Procured Line Items</h3>
                <div className="overflow-hidden border border-border/60 rounded-lg bg-background">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border/50 text-[10px] font-bold text-muted-foreground uppercase">
                        <th className="p-3">Item Description</th>
                        <th className="p-3 text-center">SKU Code</th>
                        <th className="p-3 text-right">Cost Price (₹)</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-center">Tax %</th>
                        <th className="p-3 text-right">Subtotal (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {selectedPO.items.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-muted/10">
                          <td className="p-3 font-semibold text-foreground/80">{item.name}</td>
                          <td className="p-3 text-center text-muted-foreground font-mono">{item.sku}</td>
                          <td className="p-3 text-right">₹{item.cost.toLocaleString("en-IN")}</td>
                          <td className="p-3 text-center font-semibold">{item.quantity}</td>
                          <td className="p-3 text-center text-muted-foreground">{item.tax}%</td>
                          <td className="p-3 text-right font-bold">₹{item.subtotal.toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial summary splits */}
              <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4 border-t border-border/50 text-xs">
                <div className="max-w-xs space-y-1.5">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Notes & Internal Terms</span>
                  <p className="text-muted-foreground leading-relaxed italic bg-muted/30 p-2.5 rounded border border-border/30">
                    {selectedPO.notes || "No custom conditions added to this Purchase Order record."}
                  </p>
                </div>
                <div className="w-[240px] space-y-2 text-right">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal:</span>
                    <span>₹{selectedPO.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tax (GST):</span>
                    <span>₹{selectedPO.taxTotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Freight Fees:</span>
                    <span>₹{selectedPO.freight.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="border-t border-border/60 pt-2 flex justify-between font-bold text-sm text-foreground">
                    <span>Grand Total:</span>
                    <span>₹{selectedPO.grandTotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              {/* Actions row in Sheet details */}
              {selectedPO.deliveryStatus === "Placed" && (
                <div className="pt-6 border-t border-border/50 flex items-center justify-end gap-2">
                  <Button 
                    variant="outline" 
                    className="h-9 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      handleCancelPO(selectedPO);
                      setIsViewingPO(false);
                    }}
                  >
                    Cancel Purchase Order
                  </Button>
                  <Button 
                    className="h-9 text-xs font-semibold gap-1.5"
                    onClick={() => {
                      handleReceivePO(selectedPO);
                      setIsViewingPO(false);
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Receive Items & Load Stock
                  </Button>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

/* ════════════════ SUPPLIER PROFILE VIEW ════════════════ */
function SupplierProfileView({
  supplierId,
  onBack,
  purchaseOrders,
  suppliers,
  setSuppliers,
  router,
}: {
  supplierId: string;
  onBack: () => void;
  purchaseOrders: any[];
  suppliers: any[];
  setSuppliers: (sups: any[]) => void;
  router: any;
}) {
  const [profileTab, setProfileTab] = useState("overview");

  // Dynamic calculations
  const supplier = useMemo(() => suppliers.find((s) => s.id === supplierId), [suppliers, supplierId]);
  const supplierPOs = useMemo(() => purchaseOrders.filter((o) => o.supplierId === supplierId), [purchaseOrders, supplierId]);

  // Edit Supplier Drawer state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(supplier?.name || "");
  const [editContact, setEditContact] = useState(supplier?.contact || "");
  const [editPhone, setEditPhone] = useState(supplier?.phone || "");
  const [editEmail, setEditEmail] = useState(supplier?.email || "");
  const [editCity, setEditCity] = useState(supplier?.city || "");
  const [editGst, setEditGst] = useState(supplier?.gst || "29AAAAA0000A1Z5");
  const [editAddress, setEditAddress] = useState(supplier?.address || "Industrial Area Phase 2, Bengaluru");

  // Document attachments state
  const [docs, setDocs] = useState<any[]>(() => {
    const saved = localStorage.getItem(`supplier_docs_${supplierId}`);
    return saved ? JSON.parse(saved) : [
      { name: "GST_Certificate.pdf", type: "GST Certificate", date: "2025-01-10", size: "1.2 MB" },
      { name: "PAN_Card.pdf", type: "PAN Card", date: "2025-01-11", size: "640 KB" },
      { name: "Supplier_Agreement_2026.pdf", type: "Supplier Agreement", date: "2026-01-02", size: "4.8 MB" }
    ];
  });

  useEffect(() => {
    localStorage.setItem(`supplier_docs_${supplierId}`, JSON.stringify(docs));
  }, [docs, supplierId]);

  // Internal Notes state
  const [internalNotes, setInternalNotes] = useState<any[]>(() => {
    const saved = localStorage.getItem(`supplier_notes_${supplierId}`);
    return saved ? JSON.parse(saved) : [
      { id: "n1", userName: "Anand Krishnan", role: "Administrator", date: "2026-07-20 11:30 AM", content: "Kent RO offers 5% additional discount on order sizes exceeding ₹1 Lakh." }
    ];
  });

  const [newNote, setNewNote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    const note = {
      id: `note-${Date.now()}`,
      userName: "Anand Krishnan",
      role: "Administrator",
      date: new Date().toLocaleString(),
      content: newNote
    };
    const updated = [...internalNotes, note];
    setInternalNotes(updated);
    localStorage.setItem(`supplier_notes_${supplierId}`, JSON.stringify(updated));
    setNewNote("");
    toast.success("Internal note added.");
  };

  const handleDeleteNote = (id: string) => {
    const updated = internalNotes.filter(n => n.id !== id);
    setInternalNotes(updated);
    localStorage.setItem(`supplier_notes_${supplierId}`, JSON.stringify(updated));
    toast.success("Note deleted.");
  };

  const handleStartEditNote = (note: any) => {
    setEditingNoteId(note.id);
    setEditingNoteContent(note.content);
  };

  const handleSaveEditNote = () => {
    const updated = internalNotes.map(n => n.id === editingNoteId ? { ...n, content: editingNoteContent } : n);
    setInternalNotes(updated);
    localStorage.setItem(`supplier_notes_${supplierId}`, JSON.stringify(updated));
    setEditingNoteId(null);
    toast.success("Note updated.");
  };

  // Document uploader helper
  const docInputRef = useRef<HTMLInputElement>(null);
  const handleUploadDoc = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newDoc = {
        name: file.name,
        type: file.name.endsWith(".pdf") ? "Agreement/Invoice" : "Attachment",
        date: new Date().toISOString().split("T")[0],
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`
      };
      setDocs([...docs, newDoc]);
      toast.success(`Uploaded document ${file.name}`);
    }
  };

  const handleSaveSupplier = () => {
    const updatedSups = suppliers.map((s) => {
      if (s.id === supplierId) {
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
    setSuppliers(updatedSups);
    setIsEditing(false);
    toast.success("Supplier profile updated successfully.");
  };

  // Calculations for KPI Cards
  const totalCount = supplierPOs.length;
  const totalValue = supplierPOs.reduce((sum, o) => sum + o.grandTotal, 0);
  const totalPaid = supplierPOs.reduce((sum, o) => {
    const paid = o.totalPaid || (o.paymentStatus === 'Paid' ? o.grandTotal : o.paymentStatus === 'Partially Paid' ? o.grandTotal * 0.5 : 0);
    return sum + paid;
  }, 0);
  const dueAmount = Math.max(0, totalValue - totalPaid);
  const pendingBills = supplierPOs.filter(o => o.paymentStatus !== "Paid").length;
  const lastPurchaseDate = totalCount > 0 ? supplierPOs.sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())[0].orderDate : 'N/A';

  // Products Purchased aggregation
  const purchasedProducts = useMemo(() => {
    const map: Record<string, { name: string; lastDate: string; lastPrice: number; totalQty: number; totalPrice: number }> = {};
    supplierPOs.forEach(po => {
      if (po.items) {
        po.items.forEach((item: any) => {
          const key = item.name || "Unknown Product";
          const qty = item.qty || item.quantity || 1;
          const cost = item.cost || 0;
          if (!map[key]) {
            map[key] = {
              name: key,
              lastDate: po.orderDate,
              lastPrice: cost,
              totalQty: qty,
              totalPrice: cost * qty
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
    return Object.values(map).map(p => ({
      ...p,
      avgPrice: Math.round(p.totalPrice / p.totalQty)
    }));
  }, [supplierPOs]);

  // Payment History
  const paymentHistory = useMemo(() => {
    const history: any[] = [];
    supplierPOs.forEach(po => {
      if (po.payments && po.payments.length > 0) {
        po.payments.forEach((p: any, idx: number) => {
          history.push({
            date: po.orderDate,
            mode: p.method,
            ref: `${po.id}-PAY-${idx + 1}`,
            amount: p.amount,
            status: "Cleared"
          });
        });
      } else {
        const paidAmt = po.totalPaid || (po.paymentStatus === 'Paid' ? po.grandTotal : po.paymentStatus === 'Partially Paid' ? po.grandTotal * 0.5 : 0);
        if (paidAmt > 0) {
          history.push({
            date: po.orderDate,
            mode: "System Record",
            ref: `${po.id}-PAY`,
            amount: paidAmt,
            status: "Cleared"
          });
        }
      }
    });
    return history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [supplierPOs]);

  // Ledger calculation
  const ledgerRows = useMemo(() => {
    const rows: any[] = [];
    supplierPOs.forEach(po => {
      rows.push({
        date: po.orderDate,
        ref: po.id,
        type: "Purchase Invoice",
        debit: 0,
        credit: po.grandTotal,
        remarks: `Goods procured from ${po.supplierName}`
      });
      
      if (po.payments && po.payments.length > 0) {
        po.payments.forEach((p: any, idx: number) => {
          rows.push({
            date: po.orderDate,
            ref: `${po.id}-PAY-${idx + 1}`,
            type: "Payment Made",
            debit: p.amount,
            credit: 0,
            remarks: `Paid via ${p.method}`
          });
        });
      } else {
        const paidAmt = po.totalPaid || (po.paymentStatus === 'Paid' ? po.grandTotal : po.paymentStatus === 'Partially Paid' ? po.grandTotal * 0.5 : 0);
        if (paidAmt > 0) {
          rows.push({
            date: po.orderDate,
            ref: `${po.id}-PAY`,
            type: "Payment Made",
            debit: paidAmt,
            credit: 0,
            remarks: `Paid (Status: ${po.paymentStatus})`
          });
        }
      }
    });
    rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let balance = 0;
    return rows.map(r => {
      balance += (r.credit - r.debit);
      return { ...r, balance };
    });
  }, [supplierPOs]);

  // Timeline events
  const timelineEvents = useMemo(() => {
    const events: { date: string; title: string; desc: string; type: string }[] = [];
    events.push({
      date: "2025-01-10 09:30 AM",
      title: "Supplier Registered",
      desc: "Vendor account was created by Admin.",
      type: "create"
    });
    events.push({
      date: "2025-01-11 11:15 AM",
      title: "Onboarding Documents Verified",
      desc: "GST Certificate and PAN Card were uploaded and verified.",
      type: "doc"
    });
    supplierPOs.forEach(po => {
      events.push({
        date: `${po.orderDate} 10:00 AM`,
        title: "Purchase Order Issued",
        desc: `Created purchase order ${po.id} for ₹${po.grandTotal.toLocaleString("en-IN")}.`,
        type: "po"
      });
      if (po.deliveryStatus === "Received") {
        events.push({
          date: `${po.orderDate} 04:00 PM`,
          title: "Consignment Received",
          desc: `Received and loaded inventory for order ${po.id}.`,
          type: "received"
        });
      }
      const paidAmt = po.totalPaid || (po.paymentStatus === 'Paid' ? po.grandTotal : po.paymentStatus === 'Partially Paid' ? po.grandTotal * 0.5 : 0);
      if (paidAmt > 0) {
        events.push({
          date: `${po.orderDate} 02:30 PM`,
          title: "Payment Disbursed",
          desc: `Disbursed payment of ₹${paidAmt.toLocaleString("en-IN")} for order ${po.id}.`,
          type: "pay"
        });
      }
    });
    return events.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [supplierPOs]);

  if (!supplier) return null;

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={onBack}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">Supplier Profile</span>
        </div>
      }
      subtitle={`${supplier.name} • Vendor Portal Dashboard`}
    >
      <div className="space-y-5 pb-20">
        
        {/* SECTION 1: Supplier Header */}
        <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row justify-between items-start gap-6">
              
              {/* Left detail area */}
              <div className="flex flex-col md:flex-row gap-5 items-start">
                <Avatar className="h-16 w-16 md:h-20 md:w-20 border shadow-sm">
                  <AvatarFallback className="bg-primary/10 text-primary font-black text-2xl">
                    {supplier.name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl md:text-2xl font-black text-foreground">{supplier.name}</h2>
                    <Badge variant="outline" className="bg-success/5 border-success/30 text-success font-bold text-xs uppercase">
                      Active Partner
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-2 gap-x-6 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground/75" />
                      <span>Code: <span className="font-semibold text-foreground font-mono">{supplier.id}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground/75" />
                      <span>Contact: <span className="font-semibold text-foreground">{supplier.contact}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground/75" />
                      <span>Phone: <span className="font-semibold text-foreground">+91 {supplier.phone}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground/75" />
                      <span>Email: <span className="font-semibold text-foreground truncate">{supplier.email}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-muted-foreground/75 shrink-0" />
                      <span>GST: <span className="font-semibold text-foreground uppercase font-mono">{editGst}</span></span>
                    </div>
                    <div className="flex items-center gap-2 col-span-1 md:col-span-2">
                      <MapPin className="h-4 w-4 text-muted-foreground/75 shrink-0" />
                      <span>Address: <span className="font-semibold text-foreground">{editAddress}</span></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2 w-full lg:w-auto shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0">
                <Button variant="outline" className="gap-1.5 cursor-pointer text-xs h-9 border-border/70 bg-background" onClick={() => setIsEditing(true)}>
                  <Edit3 className="h-3.5 w-3.5 text-muted-foreground" />
                  Edit Supplier
                </Button>
                <Button className="gap-1.5 cursor-pointer text-xs h-9 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white" onClick={() => router.navigate({ to: "/purchase/new" })}>
                  <PlusCircle className="h-3.5 w-3.5 text-white" />
                  Create PO
                </Button>
                <Button variant="outline" className="gap-1.5 cursor-pointer text-xs h-9 border-border/70 bg-background" onClick={() => {
                  toast.success("Excel ledger download generated successfully.");
                }}>
                  <DownloadCloud className="h-3.5 w-3.5 text-muted-foreground" />
                  Download Ledger
                </Button>
                <Button variant="outline" className="gap-1.5 cursor-pointer text-xs h-9 border-border/70 bg-background" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5 text-muted-foreground" />
                  Print Profile
                </Button>
              </div>

            </div>
          </CardContent>
        </Card>

        {/* SECTION 2: Summary KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <StatBlock
            label="Total POs"
            value={String(totalCount)}
            hint="Total orders issued"
            icon={FileText}
            tone="info"
          />
          <StatBlock
            label="Total Value"
            value={`₹${totalValue.toLocaleString("en-IN")}`}
            hint="Cumulative volume value"
            icon={Coins}
            tone="primary"
          />
          <StatBlock
            label="Total Paid"
            value={`₹${totalPaid.toLocaleString("en-IN")}`}
            hint="Cleared transaction sums"
            icon={CheckCircle2}
            tone="success"
          />
          <StatBlock
            label="Outstanding Due"
            value={`₹${dueAmount.toLocaleString("en-IN")}`}
            hint="Due payable balances"
            icon={AlertTriangle}
            tone="destructive"
          />
          <StatBlock
            label="Pending Bills"
            value={String(pendingBills)}
            hint="Unpaid bills count"
            icon={AlertCircle}
            tone="warning"
          />
          <StatBlock
            label="Last Purchase"
            value={lastPurchaseDate}
            hint="Latest PO dispatch date"
            icon={Calendar}
            tone="primary"
          />
        </div>

        {/* Dynamic tabs for profile views */}
        <Tabs value={profileTab} onValueChange={setProfileTab} className="w-full">
          <TabsList className="bg-muted/30 border border-border/60 w-full lg:w-auto flex flex-wrap h-auto p-1 overflow-x-auto justify-start">
            {[
              { id: "overview", label: "Overview & Notes" },
              { id: "po-history", label: "Purchase History" },
              { id: "ledger", label: "Supplier Ledger" },
              { id: "products", label: "Products Purchased" },
              { id: "payments", label: "Payment History" },
              { id: "docs", label: "Documents" },
            ].map(tab => (
              <TabsTrigger key={tab.id} value={tab.id} className="text-xs font-semibold px-4 py-2">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* TAB: OVERVIEW & NOTES */}
          <TabsContent value="overview" className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-5">
            
            {/* Timeline (left, 2 cols) */}
            <div className="lg:col-span-2 space-y-5">
              
              {/* Internal Notes thread */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
                <div className="flex items-center gap-2 px-5 py-3.5 border-b border-border/60 bg-amber-500/5 text-amber-700">
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest">Internal Collaboration Notes</span>
                </div>
                <CardContent className="p-5 space-y-4">
                  <div className="space-y-3">
                    {internalNotes.map(n => (
                      <div key={n.id} className="p-3.5 rounded-lg border border-border/50 bg-muted/20 relative group text-xs">
                        <div className="flex items-center justify-between gap-3 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-foreground/80">{n.userName}</span>
                            <span className="text-[10px] text-muted-foreground">({n.role})</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">{n.date}</span>
                        </div>
                        
                        {editingNoteId === n.id ? (
                          <div className="space-y-2 mt-2">
                            <Textarea
                              value={editingNoteContent}
                              onChange={(e) => setEditingNoteContent(e.target.value)}
                              rows={2}
                              className="text-xs"
                            />
                            <div className="flex gap-2 justify-end">
                              <Button size="sm" variant="outline" className="h-7 text-[10px] cursor-pointer" onClick={() => setEditingNoteId(null)}>Cancel</Button>
                              <Button size="sm" className="h-7 text-[10px] cursor-pointer bg-[#1a2744] text-white" onClick={handleSaveEditNote}>Save</Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-muted-foreground leading-relaxed pr-10">{n.content}</p>
                        )}

                        {editingNoteId !== n.id && (
                          <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6 cursor-pointer text-muted-foreground hover:text-foreground" onClick={() => handleStartEditNote(n)}>
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 cursor-pointer text-destructive hover:bg-destructive/10" onClick={() => handleDeleteNote(n.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex gap-3">
                    <Input
                      placeholder="Add an internal note or collaboration alert..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="h-9 text-xs"
                      onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
                    />
                    <Button className="h-9 text-xs font-semibold bg-[#1a2744] text-white cursor-pointer" onClick={handleAddNote}>
                      Add Note
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Activity Timeline */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
                <div className="flex items-center gap-2 px-5 py-3.5 border-b border-border/60 bg-muted/40 text-muted-foreground">
                  <History className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest text-foreground">Supplier Activity Timeline</span>
                </div>
                <CardContent className="p-6">
                  <div className="space-y-6 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/60">
                    {timelineEvents.map((evt, idx) => (
                      <div key={idx} className="flex gap-4 relative">
                        <div className="h-8.5 w-8.5 rounded-full border bg-background flex items-center justify-center shrink-0 z-10 text-primary">
                          {evt.type === "po" ? <FileText className="h-3.5 w-3.5" /> :
                           evt.type === "pay" ? <Coins className="h-3.5 w-3.5 text-success" /> :
                           evt.type === "received" ? <Warehouse className="h-3.5 w-3.5 text-blue-600" /> :
                           evt.type === "doc" ? <Paperclip className="h-3.5 w-3.5 text-amber-600" /> :
                           <User className="h-3.5 w-3.5 text-muted-foreground" />}
                        </div>
                        <div className="space-y-1 py-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">{evt.title}</span>
                            <span className="text-[10px] text-muted-foreground">{evt.date}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{evt.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

            </div>

            {/* Performance + Trend (right, 1 col) */}
            <div className="space-y-5">
              
              {/* Alert Card */}
              {dueAmount > 0 && (
                <Card className="border-destructive/30 shadow-sm bg-destructive/5 text-destructive">
                  <CardContent className="p-4 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
                      <AlertTriangle className="h-4.5 w-4.5" />
                      <span>Outstanding Balances Due</span>
                    </div>
                    <p className="opacity-90 leading-relaxed">
                      This vendor has ₹{dueAmount.toLocaleString("en-IN")} pending payment balances due. Please clear outstanding amounts to maintain good supply metrics.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Performance Scorecard */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card text-xs">
                <div className="flex items-center gap-2 px-5 py-3.5 border-b border-border/60 bg-emerald-500/5 text-emerald-700">
                  <TrendingUp className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest">Supplier Performance Summary</span>
                </div>
                <CardContent className="p-5 space-y-4">
                  {[
                    { name: "Delivery Lead Time", score: "96%", desc: "Avg. 2.4 days against 3.0 target" },
                    { name: "Material Quality Score", score: "99.2%", desc: "0 defects reported in last 12 months" },
                    { name: "Order Fulfillment Rate", score: "94.8%", desc: "Based on total requested vs delivered line sizes" },
                  ].map((perf, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between items-center font-bold">
                        <span className="text-foreground/80">{perf.name}</span>
                        <span className="text-primary">{perf.score}</span>
                      </div>
                      <div className="w-full bg-muted/65 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full" style={{ width: perf.score }} />
                      </div>
                      <p className="text-[10px] text-muted-foreground">{perf.desc}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Monthly Stats Chart (Div visualization) */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card text-xs">
                <div className="flex items-center gap-2 px-5 py-3.5 border-b border-border/60 bg-muted/30">
                  <BarChart3 className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest text-foreground">Monthly Procurement Trend</span>
                </div>
                <CardContent className="p-5 space-y-3">
                  <div className="h-32 flex items-end gap-3 justify-between pt-4 border-b border-l px-2 pb-1 relative">
                    <div className="absolute left-1 top-2 text-[8px] text-muted-foreground">₹2.0L</div>
                    <div className="absolute left-1 top-16 text-[8px] text-muted-foreground">₹1.0L</div>
                    {[
                      { month: "Jan", val: 120000, h: "h-20" },
                      { month: "Feb", val: 80000, h: "h-12" },
                      { month: "Mar", val: 180000, h: "h-28" },
                      { month: "Apr", val: 50000, h: "h-8" },
                      { month: "May", val: 140000, h: "h-24" },
                      { month: "Jun", val: 95000, h: "h-16" },
                    ].map((bar, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                        <div className={cn("w-full bg-primary/80 group-hover:bg-primary transition-all rounded-t-sm", bar.h)} />
                        <span className="text-[9px] text-muted-foreground font-semibold uppercase">{bar.month}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">Procurement volume in last 6 calendar months.</p>
                </CardContent>
              </Card>

            </div>

          </TabsContent>

          {/* TAB: PURCHASE HISTORY */}
          <TabsContent value="po-history" className="mt-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">PO Number</th>
                      <th className="px-4 py-3">Purchase Date</th>
                      <th className="px-4 py-3">Warehouse</th>
                      <th className="px-4 py-3 text-right">Total Amount</th>
                      <th className="px-4 py-3 text-right">Paid Amount</th>
                      <th className="px-4 py-3 text-right">Due Amount</th>
                      <th className="px-4 py-3">Payment Status</th>
                      <th className="px-4 py-3">Delivery Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierPOs.map(o => {
                      const paid = o.totalPaid || (o.paymentStatus === 'Paid' ? o.grandTotal : o.paymentStatus === 'Partially Paid' ? o.grandTotal * 0.5 : 0);
                      const due = o.duePayment || Math.max(0, o.grandTotal - paid);
                      return (
                        <tr key={o.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-4 font-mono font-bold text-primary">{o.id}</td>
                          <td className="px-4 py-4 text-muted-foreground">{o.orderDate}</td>
                          <td className="px-4 py-4 text-muted-foreground">{o.warehouse}</td>
                          <td className="px-4 py-4 text-right font-semibold">₹{o.grandTotal.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-4 text-right text-success font-semibold">₹{paid.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-4 text-right text-destructive font-semibold">₹{due.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-4">
                            <StatusBadge tone={o.paymentStatus === "Paid" ? "success" : o.paymentStatus === "Partially Paid" ? "warning" : "destructive"}>
                              {o.paymentStatus}
                            </StatusBadge>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge tone={o.deliveryStatus === "Received" ? "success" : o.deliveryStatus === "Placed" ? "warning" : o.deliveryStatus === "Draft" ? "info" : "muted"}>
                              {o.deliveryStatus}
                            </StatusBadge>
                          </td>
                        </tr>
                      );
                    })}
                    {supplierPOs.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-12 text-center text-muted-foreground italic">
                          No purchase orders recorded for this supplier.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* TAB: SUPPLIER LEDGER */}
          <TabsContent value="ledger" className="mt-4 space-y-4">
            
            {/* Filters toolbar for ledger */}
            <div className="rounded-xl border bg-card p-3 shadow-sm border-border/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground font-semibold">From Date:</span>
                  <Input type="date" className="h-8 text-xs py-1" defaultValue="2025-01-01" />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground font-semibold">To Date:</span>
                  <Input type="date" className="h-8 text-xs py-1" defaultValue="2026-12-31" />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="text-xs h-8 cursor-pointer gap-1.5" onClick={() => toast.success("Ledger PDF generated.")}>
                  <Printer className="h-3.5 w-3.5 text-muted-foreground" />
                  Export PDF
                </Button>
                <Button size="sm" variant="outline" className="text-xs h-8 cursor-pointer gap-1.5" onClick={() => toast.success("Ledger Excel CSV generated.")}>
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  Export Excel
                </Button>
              </div>
            </div>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 font-mono">Reference Number</th>
                      <th className="px-4 py-3">Transaction Type</th>
                      <th className="px-4 py-3 text-right">Debit (Payments)</th>
                      <th className="px-4 py-3 text-right">Credit (Purchases)</th>
                      <th className="px-4 py-3 text-right">Running Balance</th>
                      <th className="px-4 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerRows.map((r, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 text-muted-foreground">{r.date}</td>
                        <td className="px-4 py-4 font-mono font-semibold text-foreground/80">{r.ref}</td>
                        <td className="px-4 py-4 font-medium text-foreground">{r.type}</td>
                        <td className="px-4 py-4 text-right text-success font-semibold">
                          {r.debit > 0 ? `₹${r.debit.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="px-4 py-4 text-right text-foreground font-semibold">
                          {r.credit > 0 ? `₹${r.credit.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="px-4 py-4 text-right font-extrabold text-primary">
                          ₹{r.balance.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-4 text-muted-foreground text-xs">{r.remarks}</td>
                      </tr>
                    ))}
                    {ledgerRows.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-muted-foreground italic">
                          No ledger transaction ledger rows.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* TAB: PRODUCTS PURCHASED */}
          <TabsContent value="products" className="mt-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">Product / Item Name</th>
                      <th className="px-4 py-3">Last Purchase Date</th>
                      <th className="px-4 py-3 text-right">Last Purchase Price</th>
                      <th className="px-4 py-3 text-center">Total Quantity Procured</th>
                      <th className="px-4 py-3 text-right">Average Purchase Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchasedProducts.map((p, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 font-semibold text-foreground">{p.name}</td>
                        <td className="px-4 py-4 text-muted-foreground">{p.lastDate}</td>
                        <td className="px-4 py-4 text-right font-semibold">₹{p.lastPrice.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-4 text-center font-bold text-primary">{p.totalQty}</td>
                        <td className="px-4 py-4 text-right font-semibold">₹{p.avgPrice.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                    {purchasedProducts.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-muted-foreground italic">
                          No products purchased from this supplier.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* TAB: PAYMENT HISTORY */}
          <TabsContent value="payments" className="mt-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">Payment Date</th>
                      <th className="px-4 py-3">Payment Mode</th>
                      <th className="px-4 py-3 font-mono">Reference Number</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentHistory.map((pay, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 text-muted-foreground">{pay.date}</td>
                        <td className="px-4 py-4 font-medium text-foreground">{pay.mode}</td>
                        <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{pay.ref}</td>
                        <td className="px-4 py-4 text-right text-success font-bold font-mono">₹{pay.amount.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-4">
                          <StatusBadge tone="success">
                            {pay.status}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                    {paymentHistory.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-muted-foreground italic">
                          No payments made to this supplier.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* TAB: DOCUMENTS */}
          <TabsContent value="docs" className="mt-4 space-y-4">
            
            {/* Document upload block */}
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Attached Files & Verification Documents</h3>
              <input type="file" ref={docInputRef} className="hidden" onChange={handleUploadDoc} />
              <Button size="sm" className="gap-1.5 cursor-pointer bg-[#1a2744] text-white" onClick={() => docInputRef.current?.click()}>
                <Upload className="h-3.5 w-3.5 text-white" />
                Upload New Document
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {docs.map((doc, idx) => (
                <Card key={idx} className="border border-border/60 p-4 hover:border-primary/30 transition bg-card flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-primary/10 text-primary rounded flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs truncate text-foreground/90">{doc.name}</h4>
                        <span className="text-[10px] font-semibold text-primary/80 tracking-wide block uppercase mt-0.5">{doc.type}</span>
                      </div>
                    </div>
                    <div className="text-[10px] text-muted-foreground pt-1 border-t flex justify-between">
                      <span>Uploaded: {doc.date}</span>
                      <span>Size: {doc.size}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button variant="outline" size="sm" className="w-full text-xs h-7 cursor-pointer border-border/70 bg-background" onClick={() => {
                      toast.info(`Opening doc download link: ${doc.name}`);
                    }}>
                      View / Download
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10 shrink-0" onClick={() => {
                      setDocs(docs.filter((_, i) => i !== idx));
                      toast.success(`Removed document ${doc.name}`);
                    }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>

          </TabsContent>
        </Tabs>

      </div>

      {/* Edit Supplier Profile Drawer */}
      <AddDrawer
        title="Edit Supplier Profile"
        description="Update partner procurement name, email address, physical location, phone contacts or tax GST records."
        open={isEditing}
        onOpenChange={setIsEditing}
        onSave={handleSaveSupplier}
        onCancel={() => setIsEditing(false)}
        submitLabel="Save Changes"
      >
        <div className="space-y-4 text-xs">
          <Field label="Supplier / Vendor Name" required>
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Contact Person" required>
              <Input value={editContact} onChange={(e) => setEditContact(e.target.value)} />
            </Field>
            <Field label="Phone Contact" required>
              <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Email Address" required>
              <Input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
            </Field>
            <Field label="City / Region" required>
              <Input value={editCity} onChange={(e) => setEditCity(e.target.value)} />
            </Field>
          </div>
          <Field label="GSTIN Tax Number" required>
            <Input value={editGst} onChange={(e) => setEditGst(e.target.value)} className="uppercase font-mono" />
          </Field>
          <Field label="Detailed Billing/Shipping Address">
            <Textarea value={editAddress} onChange={(e) => setEditAddress(e.target.value)} rows={3} />
          </Field>
        </div>
      </AddDrawer>

    </AppShell>
  );
}
