import { useRouter, useParams, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { Field, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { mediaService } from "@/features/media/media.service";
import {
  isMediaUuid,
  removeMediaAttachmentSafe,
  uploadSingleMediaDocument,
} from "@/features/media/components/DispatchAttachmentCard";
import type { MediaAsset } from "@/features/media/media.types";
import {
  ChevronLeft,
  User,
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  CreditCard,
  BookOpen,
  Paperclip,
  ExternalLink,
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
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SupplierRecord } from "@/types/supplier.types";
import { formatDisplayDate, formatDisplayDateTime, formatDateISO, toSafeDate } from "@/lib/date-utils";
import { suppliersService } from "../services/suppliers.service";
import { purchaseService } from "@/features/finance/services/purchase.service";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import { SupplierFormDrawer } from "./SupplierFormDrawer";

export interface PurchaseOrderItem {
  id?: string;
  name: string;
  sku?: string;
  cost: number;
  quantity?: number;
  qty?: number;
  tax?: number;
  subtotal: number;
}

export interface PurchaseOrderRecord {
  id: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDate?: string;
  warehouse?: string;
  items?: PurchaseOrderItem[];
  subtotal?: number;
  taxTotal?: number;
  freight?: number;
  grandTotal: number;
  deliveryStatus: string;
  paymentStatus: string;
  totalPaid?: number;
  notes?: string;
}

export interface SupplierDocumentItem {
  name: string;
  type: string;
  date: string;
  size: string;
}

export interface SupplierInternalNote {
  id: string;
  userName: string;
  role: string;
  date: string;
  content: string;
}

export interface SupplierPaymentRecord {
  date: string;
  mode: string;
  ref: string;
  amount: number;
  status: string;
}

export interface SupplierLedgerRow {
  date: string;
  ref: string;
  type: string;
  debit: number;
  credit: number;
  runningBalance: number;
  remarks: string;
}

export interface PurchasedProductItem {
  name: string;
  lastDate: string;
  lastPrice: number;
  totalQty: number;
  totalPrice: number;
  avgPrice: number;
}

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
  icon: React.ComponentType<{ className?: string }>;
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

export function SupplierDetailPage() {
  const params = useParams({ strict: false }) as Record<string, string | undefined>;
  const id = params?.id || "";
  const router = useRouter();

  // Load live supplier by ID
  const [supplier, setSupplier] = useState<SupplierRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSupplier = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await suppliersService.getByIdAsync(id);
      setSupplier(res);
    } catch (err: unknown) {
      console.warn("[SupplierDetailPage] Failed to fetch supplier from API, checking local storage:", err);
      const local = suppliersService.getById(id);
      if (local) {
        setSupplier(local);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchSupplier();
  }, [fetchSupplier]);

  // Purchase Orders - fetched live from backend API
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const mapDto = (po: Awaited<ReturnType<typeof purchaseService.list>>["data"][number]): PurchaseOrderRecord => ({
      id: po.code || po.orderNo || po.id,
      supplierId: po.supplierId || "",
      supplierName: po.supplierName || "",
      orderDate: formatDisplayDate(po.orderDate),
      expectedDate: po.expectedDeliveryDate ? formatDisplayDate(po.expectedDeliveryDate) : undefined,
      items: (po.items || []).map((it) => ({
        id: it.productId || it.sparePartId || it.itemId,
        name: it.itemName || it.productName || it.name || "Item",
        sku: it.sku,
        cost: Number(it.unitCost ?? it.cost ?? 0),
        quantity: Number(it.quantity ?? it.qty ?? 1),
        qty: Number(it.qty ?? it.quantity ?? 1),
        tax: Number(it.gstRate ?? it.tax ?? 0),
        subtotal: Number(it.taxableAmount ?? it.subtotal ?? 0),
      })),
      subtotal: po.subtotal,
      taxTotal: po.taxAmount,
      freight: po.otherCharges,
      grandTotal: po.grandTotal,
      deliveryStatus: po.deliveryStatus,
      paymentStatus: po.paymentStatus,
      totalPaid: po.totalPaid ?? po.amountPaid ?? 0,
      notes: po.notes || undefined,
    });

    (async () => {
      try {
        const res = await purchaseService.list({
          ...(isMediaUuid(id) ? { supplierId: id } : {}),
          limit: 100,
        });
        let rows = Array.isArray(res?.data) ? res.data : [];
        if (rows.length === 0 && supplier?.name) {
          const byName = await purchaseService.list({ search: supplier.name, limit: 100 });
          rows = Array.isArray(byName?.data) ? byName.data : [];
        }
        if (!cancelled) {
          setPurchaseOrders(rows.map(mapDto));
        }
      } catch {
        if (!cancelled) setPurchaseOrders([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, supplier?.name]);

  // Filter POs for this supplier
  const supplierPOs = useMemo(() => {
    if (!supplier) return [];
    const targetName = supplier.name.trim().toLowerCase();
    return purchaseOrders.filter(
      (po) =>
        po.supplierId === id ||
        (po.supplierId && supplier.id && po.supplierId === supplier.id) ||
        po.supplierName.trim().toLowerCase() === targetName
    );
  }, [purchaseOrders, id, supplier]);

  // Edit Supplier Drawer state
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);

  // Selected PO Sheet View
  const [selectedPO, setSelectedPO] = useState<PurchaseOrderRecord | null>(null);

  // Documents (live via /api/media?entityType=supplier_document)
  const [docs, setDocs] = useState<MediaAsset[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    if (!id || !isMediaUuid(id)) {
      setDocs([]);
      return;
    }
    let cancelled = false;
    setLoadingDocs(true);
    mediaService
      .list("supplier_document", id)
      .then((list) => {
        if (!cancelled) setDocs(list);
      })
      .catch(() => {
        if (!cancelled) setDocs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDocs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const docInputRef = useRef<HTMLInputElement>(null);
  const handleUploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id || !isMediaUuid(id)) return;
    setUploadingDoc(true);
    try {
      const category = file.type === "application/pdf" ? "Agreement / Certificate" : "Attachment";
      const uploaded = await uploadSingleMediaDocument("supplier_document", file, {
        entityId: id,
        category,
      });
      if (uploaded.mediaId) {
        const nextIds = [...docs.map((d) => d.mediaId), uploaded.mediaId];
        const attached = await mediaService.attach("supplier_document", id, nextIds);
        setDocs(attached);
      }
      toast.success(`Uploaded document ${uploaded.name}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload document.");
    } finally {
      setUploadingDoc(false);
      e.target.value = "";
    }
  };

  const handleDeleteDoc = async (mediaId: string) => {
    try {
      await removeMediaAttachmentSafe(mediaId);
      setDocs((prev) => prev.filter((d) => d.mediaId !== mediaId));
      toast.info("Document removed.");
    } catch {
      toast.error("Failed to remove document.");
    }
  };

  // Internal Notes
  const [internalNotes, setInternalNotes] = useState<SupplierInternalNote[]>(() => {
    if (typeof window === "undefined" || !id) return [];
    const key = getOrgScopedStorageKey(`supplier_notes_${id}`);
    const saved = key ? localStorage.getItem(key) : null;
    return saved ? JSON.parse(saved) : [];
  });
  const [newNoteContent, setNewNoteContent] = useState("");

  const handleAddNote = () => {
    if (!newNoteContent.trim()) return;
    const note: SupplierInternalNote = {
      id: `note-${Date.now()}`,
      userName: "Administrator",
      role: "Operations",
      date: formatDisplayDateTime(new Date()),
      content: newNoteContent.trim(),
    };
    const updated = [...internalNotes, note];
    setInternalNotes(updated);
    if (typeof window !== "undefined") {
      const key = getOrgScopedStorageKey(`supplier_notes_${id}`);
      if (key) localStorage.setItem(key, JSON.stringify(updated));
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
  const purchasedProducts = useMemo<PurchasedProductItem[]>(() => {
    const map: Record<string, { name: string; lastDate: string; lastPrice: number; totalQty: number; totalPrice: number }> = {};
    supplierPOs.forEach((po) => {
      if (po.items) {
        po.items.forEach((item: PurchaseOrderItem) => {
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
            const poTime = toSafeDate(po.orderDate)?.getTime() ?? 0;
            const entryTime = toSafeDate(entry.lastDate)?.getTime() ?? 0;
            if (poTime > entryTime) {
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
  const paymentHistory = useMemo<SupplierPaymentRecord[]>(() => {
    const history: SupplierPaymentRecord[] = [];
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
    return history.sort((a, b) => (toSafeDate(b.date)?.getTime() ?? 0) - (toSafeDate(a.date)?.getTime() ?? 0));
  }, [supplierPOs]);

  // Ledger calculation
  const ledgerRows = useMemo<SupplierLedgerRow[]>(() => {
    const rows: SupplierLedgerRow[] = [];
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
        remarks: `Inventory stock consignment from ${supplier?.name || "supplier"}`,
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
          remarks: `Payment cleared to ${supplier?.name || "supplier"}`,
        });
      }
    });
    return rows.sort((a, b) => (toSafeDate(a.date)?.getTime() ?? 0) - (toSafeDate(b.date)?.getTime() ?? 0));
  }, [supplierPOs, supplier?.name]);

  const deliveryToneMap: Record<string, StatusTone> = {
    Draft: "info",
    Placed: "warning",
    Received: "success",
    Cancelled: "destructive",
  };

  if (loading && !supplier) {
    return (
      <AppShell>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/suppliers"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to suppliers
          </Link>
        </div>
        <div className="flex flex-col items-center justify-center p-16 text-center border rounded-xl bg-card">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
          <p className="text-sm font-medium text-muted-foreground">Loading supplier details from live API...</p>
        </div>
      </AppShell>
    );
  }

  if (!supplier) {
    return (
      <AppShell>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/suppliers"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to suppliers
          </Link>
        </div>
        <div className="flex flex-col items-center justify-center p-16 text-center border rounded-xl bg-card">
          <Building2 className="h-10 w-10 text-muted-foreground/50 mb-3" />
          <h3 className="text-base font-semibold">Supplier Not Found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            The requested supplier record could not be found or has been removed.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => router.navigate({ to: "/suppliers" })}
          >
            Back to Supplier Directory
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {/* Top back navigation matching Customer Profile */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <BackButton fallbackTo="/suppliers" variant="link" label="Back to suppliers" />
      </div>

      {/* Profile header card matching Customer Profile */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar className="h-16 w-16 shrink-0 ring-2 ring-border/50">
                <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                  {supplier.name
                    .split(" ")
                    .map((w: string) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || supplier.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-bold sm:text-2xl text-foreground">{supplier.name}</h2>
                  <Badge variant="outline" className="font-mono text-xs px-2 py-0.5 bg-muted/50 border-border/80 text-foreground font-semibold">
                    {supplier.code || supplier.id}
                  </Badge>
                  <StatusBadge tone={supplier.isActive ? "success" : "muted"}>
                    {supplier.isActive ? "Active" : "Inactive"}
                  </StatusBadge>
                  {supplier.isDefault && (
                    <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30 font-semibold px-2 py-0.5">
                      Default Supplier
                    </Badge>
                  )}
                </div>

                {/* Master Badges: Type, GSTIN */}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  {supplier.supplierType && (
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold border text-xs"
                      style={
                        supplier.color
                          ? {
                              backgroundColor: `${supplier.color}15`,
                              color: supplier.color,
                              borderColor: `${supplier.color}35`,
                            }
                          : { backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#2563eb", borderColor: "rgba(59, 130, 246, 0.2)" }
                      }
                    >
                      {supplier.supplierType}
                    </span>
                  )}
                  {supplier.gstin && supplier.gstin !== "—" && (
                    <Badge variant="outline" className="text-xs bg-muted/40 font-mono font-medium">
                      GSTIN: {supplier.gstin}
                    </Badge>
                  )}
                </div>

                {/* Quick Contact & Details Bar */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                    <span className="text-foreground/90 font-medium">{supplier.contactPerson || supplier.contact || "—"}</span>
                  </span>
                  {supplier.phone && (
                    <a
                      href={`tel:${supplier.phone}`}
                      className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                      <span className="font-medium">+91 {supplier.phone}</span>
                    </a>
                  )}
                  {supplier.email && supplier.email !== "—" && (
                    <a
                      href={`mailto:${supplier.email}`}
                      className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                      <span>{supplier.email}</span>
                    </a>
                  )}
                  {(supplier.address || supplier.city) && (
                    <span className="inline-flex items-center gap-1 text-foreground/90 font-medium">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{supplier.address || supplier.city}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs"
                onClick={() => setIsEditDrawerOpen(true)}
              >
                <Edit3 className="mr-1.5 h-4 w-4" />
                Edit Profile
              </Button>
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
        <TabsList className="w-full shrink-0">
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
                      <td className="px-4 py-3 text-muted-foreground">{formatDisplayDate(po.orderDate)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDisplayDate(po.expectedDate)}</td>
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
                      <td className="px-4 py-3 text-muted-foreground">{formatDisplayDate(p.lastDate)}</td>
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
                      <td className="px-4 py-3 text-muted-foreground">{formatDisplayDate(p.date)}</td>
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
                      <td className="px-4 py-3 text-muted-foreground">{formatDisplayDate(r.date)}</td>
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
                disabled={uploadingDoc}
                onClick={() => docInputRef.current?.click()}
              >
                {uploadingDoc ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploadingDoc ? "Uploading…" : "Upload Document"}
              </Button>
              <input
                type="file"
                ref={docInputRef}
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => void handleUploadDoc(e)}
                className="hidden"
              />
            </div>

            {loadingDocs ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading supplier documents…</span>
              </div>
            ) : docs.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {docs.map((doc) => {
                  const displayName = doc.originalName || "Document";
                  const sizeLabel = doc.sizeBytes
                    ? doc.sizeBytes > 1024 * 1024
                      ? `${(doc.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                      : `${Math.round(doc.sizeBytes / 1024)} KB`
                    : "Uploaded";
                  return (
                    <div key={doc.mediaId} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Paperclip className="h-5 w-5 text-primary shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">{displayName}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {doc.category || "Attachment"} • {sizeLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-primary cursor-pointer" title="View Document">
                          <a href={doc.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-primary cursor-pointer" title="Download Document">
                          <a href={doc.url} download={displayName}>
                            <Download className="h-4 w-4" />
                          </a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                          onClick={() => void handleDeleteDoc(doc.mediaId)}
                          title="Delete Document"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground text-xs italic">
                No compliance or contract documents uploaded for this supplier yet.
              </div>
            )}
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

            {internalNotes.length > 0 ? (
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
            ) : (
              <div className="p-6 text-center text-muted-foreground text-xs italic">
                No internal notes recorded yet.
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Drawer: Edit Supplier Info using unified SupplierFormDrawer & Master Suppliers PUT API */}
      <SupplierFormDrawer
        open={isEditDrawerOpen}
        onOpenChange={setIsEditDrawerOpen}
        initialData={supplier}
        onSuccess={(updated) => {
          setSupplier(updated);
          fetchSupplier();
        }}
      />

      {/* PO Detail Sheet */}
      <Sheet open={!!selectedPO} onOpenChange={(open) => !open && setSelectedPO(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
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
                  Issued on {formatDisplayDate(selectedPO.orderDate)} to {selectedPO.supplierName}
                </SheetDescription>
              </SheetHeader>

              <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg border text-xs">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Warehouse</span>
                  <span className="font-semibold text-foreground">{selectedPO.warehouse}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Expected Date</span>
                  <span className="font-semibold text-foreground">{formatDisplayDate(selectedPO.expectedDate)}</span>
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
                      {selectedPO.items?.map((item: PurchaseOrderItem, idx: number) => (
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

