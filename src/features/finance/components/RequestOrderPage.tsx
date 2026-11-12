import { useRouter } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/data-primitives";
import { toast } from "sonner";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Plus,
  Trash2,
  FileText,
  Building2,
  Calendar,
  Share2,
  Download,
  ArrowRight,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDisplayDate } from "@/lib/date-utils";



/* ─────────────────── Types & Mock Data ─────────────────── */
export interface RequestedLineItem {
  id: string;
  productName: string;
  sku: string;
  qty: number;
}

export interface OrderRequest {
  id: string;
  requestNo: string;
  supplierName: string;
  supplierType: "Registered Supplier" | "Guest";
  guestPhone?: string;
  orderDate: string;
  expectedDeliveryDate: string;
  items: RequestedLineItem[];
  notes?: string;
  status: "Pending" | "Converted to PO";
  createdDate: string;
}

const initialSuppliers = [
  { id: "SPL-001", name: "Kent RO Systems Ltd.", city: "Noida" },
  { id: "SPL-002", name: "Luminous Power Technologies", city: "Gurugram" },
  { id: "SPL-003", name: "Daikin Airconditioning India", city: "Neemrana" },
  { id: "SPL-004", name: "Hikvision Security India", city: "Mumbai" },
  { id: "SPL-005", name: "Blue Star Ltd.", city: "Pune" },
];

const catalogProducts = [
  { id: "ITM-001", name: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75" },
  { id: "ITM-002", name: "Solar Inverter 3kVA SineWave", sku: "PR-INV-3K" },
  { id: "ITM-003", name: "Copper Tubing Coil 1/4\" (15m)", sku: "SP-COP-14" },
  { id: "ITM-004", name: "Daikin Compressor 1.5TR R32", sku: "SP-COMP-15" },
  { id: "ITM-005", name: "IP Bullet Camera 4MP PoE", sku: "PR-CAM-4M" },
  { id: "ITM-006", name: "SMPS Power Adapter 12V 5A", sku: "SP-PS-125" },
  { id: "ITM-007", name: "Sediment Filter Cartridge 10\"", sku: "SP-FLT-10" },
  { id: "ITM-008", name: "High Pressure Switch (HPS)", sku: "SP-SW-HPS" },
];

const initialRequests: OrderRequest[] = [
  {
    id: "REQ-9001",
    requestNo: "REQ-9001",
    supplierName: "Kent RO Systems Ltd.",
    supplierType: "Registered Supplier",
    orderDate: "2026-07-28",
    expectedDeliveryDate: "2026-08-05",
    items: [
      { id: "ITM-001", productName: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", qty: 25 },
      { id: "ITM-007", productName: "Sediment Filter Cartridge 10\"", sku: "SP-FLT-10", qty: 50 },
    ],
    notes: "Urgent restocking for North zone AMC requirements",
    status: "Pending",
    createdDate: "2026-07-28",
  },
  {
    id: "REQ-9002",
    requestNo: "REQ-9002",
    supplierName: "Daikin Airconditioning India",
    supplierType: "Registered Supplier",
    orderDate: "2026-07-29",
    expectedDeliveryDate: "2026-08-08",
    items: [
      { id: "ITM-004", productName: "Daikin Compressor 1.5TR R32", sku: "SP-COMP-15", qty: 5 },
      { id: "ITM-003", productName: "Copper Tubing Coil 1/4\" (15m)", sku: "SP-COP-14", qty: 10 },
    ],
    notes: "Compressor replacements for hotel AMC contract",
    status: "Converted to PO",
    createdDate: "2026-07-29",
  },
];

/* ─────────────────── Component ─────────────────── */
export function RequestOrderPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<OrderRequest[]>(() => {
    if (typeof window === "undefined") return initialRequests;
    const saved = localStorage.getItem("order_requests_list");
    return saved ? JSON.parse(saved) : initialRequests;
  });

  const [viewMode, setViewMode] = useState<"list" | "create" | "detail">("list");
  const [q, setQ] = useState("");
  const [selectedReq, setSelectedReq] = useState<OrderRequest | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form State
  const [vendorType, setVendorType] = useState<"Registered Supplier" | "Guest">("Registered Supplier");
  const [selectedSupplierId, setSelectedSupplierId] = useState("SPL-001");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split("T")[0]);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [reqNotes, setReqNotes] = useState("");
  const [lineItems, setLineItems] = useState<RequestedLineItem[]>([
    { id: "ITM-001", productName: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", qty: 10 },
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [q]);

  // Handle adding product line item
  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      { id: "ITM-001", productName: "AquaPure RO Membrane 75GPD", sku: "SP-MEM-75", qty: 1 },
    ]);
  };

  const handleUpdateItem = (index: number, field: keyof RequestedLineItem, value: any) => {
    setLineItems((prev) => {
      const copy = [...prev];
      if (field === "productName") {
        const found = catalogProducts.find((p) => p.name === value);
        copy[index] = {
          ...copy[index],
          productName: value,
          id: found ? found.id : copy[index].id,
          sku: found ? found.sku : copy[index].sku,
        };
      } else {
        copy[index] = { ...copy[index], [field]: value };
      }
      return copy;
    });
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length === 1) {
      toast.error("At least one product line item is required.");
      return;
    }
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Order Request
  const handlePlaceRequestOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSupplierName =
      vendorType === "Registered Supplier"
        ? initialSuppliers.find((s) => s.id === selectedSupplierId)?.name || "Supplier"
        : guestName.trim();

    if (vendorType === "Guest" && !guestName.trim()) {
      toast.error("Please enter Guest Supplier Name");
      return;
    }

    if (lineItems.length === 0) {
      toast.error("Please add at least one product.");
      return;
    }

    const newReqId = `REQ-${9000 + requests.length + 1}`;
    const newReq: OrderRequest = {
      id: newReqId,
      requestNo: newReqId,
      supplierName: finalSupplierName,
      supplierType: vendorType,
      guestPhone: vendorType === "Guest" ? guestPhone : undefined,
      orderDate,
      expectedDeliveryDate,
      items: lineItems,
      notes: reqNotes,
      status: "Pending",
      createdDate: new Date().toISOString().split("T")[0],
    };

    const updated = [newReq, ...requests];
    setRequests(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("order_requests_list", JSON.stringify(updated));
    }

    setSelectedReq(newReq);
    setViewMode("detail");
    toast.success(`Request Order ${newReqId} placed successfully!`);
  };

  // Convert to Purchase Order Action
  const handleConvertToPurchase = (req: OrderRequest) => {
    // Store request products in localStorage for auto-population in /purchase/new
    localStorage.setItem("converted_order_request", JSON.stringify(req));

    // Update status to Converted to PO
    const updated = requests.map((r) =>
      r.id === req.id ? { ...r, status: "Converted to PO" as const } : r
    );
    setRequests(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("order_requests_list", JSON.stringify(updated));
    }

    toast.success(`Redirecting to Raise Purchase Order with ${req.items.length} items...`);
    router.navigate({ to: "/purchase/new" });
  };

  // Filtered Requests List
  const filteredRequests = useMemo(() => {
    return requests.filter(
      (r) =>
        !q ||
        r.requestNo.toLowerCase().includes(q.toLowerCase()) ||
        r.supplierName.toLowerCase().includes(q.toLowerCase()) ||
        r.items.some((i) => i.productName.toLowerCase().includes(q.toLowerCase()))
    );
  }, [requests, q]);

  const totalItems = filteredRequests.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRequests = filteredRequests.slice(startIndex, endIndex);

  return (
    <AppShell
      title="Request Order"
      subtitle="Raise purchase order requests & convert them directly into formal Purchase Orders"
      actions={
        viewMode === "list" ? (
          <Button
            size="sm"
            className="font-bold gap-1 cursor-pointer bg-[#1a2744] text-white hover:bg-[#1a2744]/90 shadow-sm"
            onClick={() => setViewMode("create")}
          >
            <Plus className="h-4 w-4" />
            Order Request
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="font-bold gap-1 cursor-pointer"
            onClick={() => setViewMode("list")}
          >
            Back to Requests List
          </Button>
        )
      }
    >
      {/* ────────────────── VIEW 1: REQUESTS LIST TABLE ────────────────── */}
      {viewMode === "list" && (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)]">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search request #, supplier, or product name…"
                className="h-10 rounded-full border-border/70 pl-9 text-xs"
              />
            </div>
          </div>

          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">SL.No.</th>
                    <th className="px-4 py-3 font-semibold">Request #</th>
                    <th className="px-4 py-3 font-semibold">Supplier Name</th>
                    <th className="px-4 py-3 font-semibold">Order Date</th>
                    <th className="px-4 py-3 font-semibold">Expected Delivery</th>
                    <th className="px-4 py-3 font-semibold">Products (Qty)</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRequests.map((r, idx) => {
                    const serialNo = String((activePage - 1) * pageSize + idx + 1).padStart(2, "0");
                    const orderDateDisplay = r.orderDate ? formatDisplayDate(r.orderDate) : "—";
                    const deliveryDateDisplay = r.expectedDeliveryDate ? formatDisplayDate(r.expectedDeliveryDate) : "—";
                    return (
                      <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                        <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">{r.requestNo}</td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-foreground">{r.supplierName}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{r.supplierType}</div>
                        </td>
                        <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">{orderDateDisplay}</td>
                        <td className="px-4 py-4 tabular-nums text-xs font-medium text-foreground">{deliveryDateDisplay}</td>
                        <td className="px-4 py-4">
                          <div className="text-xs space-y-0.5">
                            {r.items.map((it, itemIdx) => (
                              <div key={itemIdx} className="font-medium text-foreground">
                                • {it.productName} <span className="font-semibold text-primary">(Qty: {it.qty})</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge tone={r.status === "Converted to PO" ? "success" : "warning"}>
                            {r.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-4 text-right space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
                            onClick={() => {
                              setSelectedReq(r);
                              setViewMode("detail");
                            }}
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                  {paginatedRequests.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-muted-foreground text-xs italic">
                        No request orders found matching current query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    setPageSize(Number(val));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-7 w-[70px] bg-background border-border text-xs">
                    <SelectValue placeholder={String(pageSize)} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                  </SelectContent>
                </Select>
                <span>entries</span>
              </div>

              <span>
                Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
              </span>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={activePage === 1}
                  className="h-8 px-2 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Button
                    key={p}
                    variant={p === activePage ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setCurrentPage(p)}
                    className={cn(
                      "h-8 w-8 p-0 cursor-pointer",
                      p === activePage && "bg-primary text-primary-foreground font-bold"
                    )}
                  >
                    {p}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={activePage === totalPages}
                  className="h-8 px-2 cursor-pointer"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ────────────────── VIEW 2: CREATE NEW REQUEST ORDER FORM ────────────────── */}
      {viewMode === "create" && (
        <form onSubmit={handlePlaceRequestOrder} className="space-y-5 max-w-4xl mx-auto">
          {/* Supplier & Delivery Info Card */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-5 space-y-4">
              <div className="text-sm font-bold text-foreground border-b pb-2 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                1. Supplier & Order Delivery Details
              </div>

              {/* Vendor Type Selection */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">Supplier Mode</label>
                  <Select value={vendorType} onValueChange={(val: any) => setVendorType(val)}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Registered Supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Registered Supplier">Registered Supplier</SelectItem>
                      <SelectItem value="Guest">Guest / Non-Registered Supplier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {vendorType === "Registered Supplier" ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">
                      Select Supplier <span className="text-destructive">*</span>
                    </label>
                    <Select value={selectedSupplierId} onValueChange={setSelectedSupplierId}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Select Supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        {initialSuppliers.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} ({s.city})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">
                      Guest Supplier Name <span className="text-destructive">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Metro Supplies Traders"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                )}
              </div>

              {vendorType === "Guest" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">Guest Phone / Contact</label>
                  <Input
                    placeholder="+91 98450 00000"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              )}

              {/* Delivery Order Date & Expected Delivery Date */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">
                    Delivery Order Date <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">
                    Expected Delivery Date <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Product Line Items (Quantity Visible Only - No Price or GST) */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  2. Select Products & Quantities
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddLineItem}
                  className="h-8 text-xs font-bold gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Product
                </Button>
              </div>

              {/* Table of requested items */}
              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-muted/50 border-b text-muted-foreground font-semibold text-left">
                      <th className="p-3">#</th>
                      <th className="p-3">Product Name</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3 w-32">Quantity</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, idx) => (
                      <tr key={idx} className="border-b last:border-0">
                        <td className="p-3 text-muted-foreground font-bold">{idx + 1}</td>
                        <td className="p-3">
                          <Select
                            value={item.productName}
                            onValueChange={(val) => handleUpdateItem(idx, "productName", val)}
                          >
                            <SelectTrigger className="h-8 text-xs bg-background">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {catalogProducts.map((p) => (
                                <SelectItem key={p.id} value={p.name}>
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="p-3 font-mono text-muted-foreground">{item.sku}</td>
                        <td className="p-3">
                          <Input
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={(e) =>
                              handleUpdateItem(idx, "qty", Math.max(1, parseInt(e.target.value) || 1))
                            }
                            className="h-8 text-xs text-center font-bold"
                          />
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveLineItem(idx)}
                            className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Special Notes / Instructions */}
              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-semibold text-foreground/70">Request Order Notes</label>
                <Textarea
                  placeholder="Enter specific dispatch or delivery instructions..."
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  rows={3}
                  className="text-xs resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setViewMode("list")}
                  className="h-9 px-4 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 px-6 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm"
                >
                  Place the Request Order
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* ────────────────── VIEW 3: INVOICE DETAIL & CONVERT VIEW ────────────────── */}
      {viewMode === "detail" && selectedReq && (
        <div className="space-y-5 max-w-4xl mx-auto">
          {/* Top Actions: Share, Download, Convert as a Purchase */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded-xl border shadow-[var(--shadow-elegant)]">
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-black text-primary">{selectedReq.requestNo}</span>
              <StatusBadge tone={selectedReq.status === "Converted to PO" ? "success" : "warning"}>
                {selectedReq.status}
              </StatusBadge>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs font-bold gap-1 cursor-pointer"
                onClick={() => toast.success("Share link copied to clipboard!")}
              >
                <Share2 className="h-3.5 w-3.5" /> Share
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs font-bold gap-1 cursor-pointer"
                onClick={() => toast.success("Request Order Invoice PDF downloaded!")}
              >
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
              {selectedReq.status === "Pending" && (
                <Button
                  size="sm"
                  className="h-9 text-xs font-bold gap-1 bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                  onClick={() => handleConvertToPurchase(selectedReq)}
                >
                  Convert as a Purchase <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>

          {/* Invoice Document Layout */}
          <Card className="border-border/70 shadow-lg p-6 space-y-6 bg-card">
            {/* Invoice Header */}
            <div className="flex justify-between border-b pb-4">
              <div>
                <h2 className="text-xl font-black text-foreground">ORDER REQUEST INVOICE</h2>
                <p className="text-xs text-muted-foreground">Procurement Requisition Form</p>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-foreground">Request #: {selectedReq.requestNo}</div>
                <div className="text-xs text-muted-foreground">Created: {selectedReq.createdDate}</div>
              </div>
            </div>

            {/* Supplier & Delivery Info Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-muted/20 p-4 rounded-lg border">
              <div>
                <div className="font-bold text-muted-foreground uppercase text-[10px] tracking-wide">Supplier Info</div>
                <div className="font-bold text-foreground text-sm mt-1">{selectedReq.supplierName}</div>
                <div className="text-muted-foreground">{selectedReq.supplierType}</div>
                {selectedReq.guestPhone && <div className="text-muted-foreground">Contact: {selectedReq.guestPhone}</div>}
              </div>
              <div className="text-right">
                <div className="font-bold text-muted-foreground uppercase text-[10px] tracking-wide">Delivery Schedule</div>
                <div className="mt-1"><span className="text-muted-foreground">Delivery Order Date: </span><span className="font-bold text-foreground">{selectedReq.orderDate}</span></div>
                <div><span className="text-muted-foreground">Expected Delivery: </span><span className="font-bold text-primary">{selectedReq.expectedDeliveryDate}</span></div>
              </div>
            </div>

            {/* Selection Products Table (Qty visible) */}
            <div>
              <div className="text-xs font-bold text-foreground mb-2 uppercase tracking-wide">List of Selected Products</div>
              <table className="w-full text-xs border rounded-lg">
                <thead>
                  <tr className="bg-muted/50 border-b text-left text-muted-foreground font-semibold">
                    <th className="p-3">#</th>
                    <th className="p-3">Product Name</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3 text-right font-bold">Quantity Required</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedReq.items.map((it, idx) => (
                    <tr key={idx} className="border-b last:border-0">
                      <td className="p-3 text-muted-foreground font-bold">{idx + 1}</td>
                      <td className="p-3 font-semibold text-foreground">{it.productName}</td>
                      <td className="p-3 font-mono text-muted-foreground">{it.sku}</td>
                      <td className="p-3 text-right font-bold text-foreground text-sm">{it.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedReq.notes && (
              <div className="text-xs bg-muted/30 p-3 rounded-lg border">
                <span className="font-bold text-foreground">Special Instructions: </span>
                <span className="text-muted-foreground">{selectedReq.notes}</span>
              </div>
            )}
          </Card>
        </div>
      )}
    </AppShell>
  );
}
