import { useRouter } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import {
  ActiveFilterChips,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { toast } from "sonner";
import { useCompanyBranding } from "@/features/settings";
import { exportOrderRequestPdf } from "../utils/order-request-pdf";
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
  Minus,
  Trash2,
  FileText,
  Building2,
  Calendar,
  Download,
  ArrowRight,
  ArrowLeft,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  Package,
  Phone,
  User,
  ScanBarcode,
  Barcode,
  X,
  ClipboardList,
  MessageSquare,
  Loader2,
  RefreshCw,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDisplayDate } from "@/lib/date-utils";
import { mastersService } from "@/features/masters/services/masters.service";
import {
  orderRequestService,
  type OrderRequestRecord,
  type OrderRequestLineItem,
  type OrderRequestStatus,
} from "@/features/finance";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
} from "@/components/shared/catalog";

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

/* ─────────────────── Types ─────────────────── */
export type RequestedLineItem = OrderRequestLineItem;
export type OrderRequest = OrderRequestRecord;

interface RawSupplierOption {
  id?: string;
  _id?: string;
  supplierId?: string;
  code?: string;
  name?: string;
  label?: string;
  title?: string;
  city?: string;
  phone?: string;
  contactPhone?: string;
  mobile?: string;
  isActive?: boolean;
}

interface RawCatalogOption {
  id?: string;
  code?: string;
  name?: string;
  label?: string;
  hsn?: string;
  category?: string;
  stock?: number | string;
  isActive?: boolean;
}

export interface SupplierOption {
  id: string;
  name: string;
  city?: string;
  phone?: string;
}

function toDateInputValue(val?: string | null): string {
  if (!val) return new Date().toISOString().split("T")[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  if (/^(\d{2})[-/](\d{2})[-/](\d{4})$/.test(val)) {
    const match = val.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  }
  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split("T")[0];
  }
  return new Date().toISOString().split("T")[0];
}

/* ─────────────────── Component ─────────────────── */
export function RequestOrderPage() {
  const router = useRouter();
  const { branding } = useCompanyBranding();

  // Live Server State
  const [requests, setRequests] = useState<OrderRequestRecord[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [stats, setStats] = useState<{ total: number; pending: number; convertedToPo: number }>({
    total: 0,
    pending: 0,
    convertedToPo: 0,
  });

  const [viewMode, setViewMode] = useState<"list" | "create" | "detail">("list");
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [selectedReq, setSelectedReq] = useState<OrderRequestRecord | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Suppliers from Master / Backend
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);

  // Catalog Products from Master / Backend
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Barcode / Quick-add search state
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [isBarcodeSearchOpen, setIsBarcodeSearchOpen] = useState(false);
  const [quickSearchResults, setQuickSearchResults] = useState<CatalogProductItem[]>([]);
  const [isSearchingQuick, setIsSearchingQuick] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Form State
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");
  const isGuest = selectedSupplierId === "__guest__";
  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId),
    [suppliers, selectedSupplierId]
  );

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split("T")[0]);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [reqNotes, setReqNotes] = useState("");
  const [lineItems, setLineItems] = useState<RequestedLineItem[]>([
    {
      id: "1",
      productId: undefined,
      productName: "",
      sku: "",
      hsn: "",
      qty: 1,
    },
  ]);

  const [sortBy, setSortBy] = useState<"orderDate" | "expectedDeliveryDate" | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);

  // Load order requests from backend API
  const loadRequests = useCallback(async () => {
    try {
      setLoadingRequests(true);
      const [listRes, statsRes] = await Promise.allSettled([
        orderRequestService.list({
          page: currentPage,
          limit: pageSize,
          search: q.trim() || undefined,
          sortBy: sortBy ?? undefined,
          sortOrder: sortOrder ?? undefined,
        }),
        orderRequestService.getOverview(),
      ]);

      if (listRes.status === "fulfilled") {
        setRequests(listRes.value.data);
        setTotalItems(listRes.value.total);
      }
      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value);
      }
    } catch (err: unknown) {
      console.error("Failed to load order requests:", err);
      toast.error("Failed to load order requests from server.");
    } finally {
      setLoadingRequests(false);
    }
  }, [currentPage, pageSize, q, sortBy, sortOrder]);

  useEffect(() => {
    if (viewMode === "list") {
      loadRequests();
    }
  }, [viewMode, loadRequests]);

  // Load registered suppliers & catalog products ONLY when Order Request create form opens
  useEffect(() => {
    if (viewMode !== "create") return;

    let isMounted = true;
    async function loadSuppliers() {
      try {
        setLoadingSuppliers(true);
        const res = await mastersService.getOptions("suppliers");
        if (isMounted) {
          const raw: RawSupplierOption[] = Array.isArray(res)
            ? (res as RawSupplierOption[])
            : res && typeof res === "object" && "data" in res && Array.isArray((res as { data: unknown }).data)
            ? ((res as { data: RawSupplierOption[] }).data)
            : [];
          const mapped: SupplierOption[] = raw
            .filter((s) => s.isActive !== false && Boolean(s.name || s.label))
            .map((s) => ({
              id: String(s.supplierId || s.id || s._id || s.code || ""),
              name: String(s.name || s.label || s.title || "Supplier"),
              city: s.city ? String(s.city) : undefined,
              phone: s.phone || s.contactPhone || s.mobile ? String(s.phone || s.contactPhone || s.mobile) : undefined,
            }))
            .filter((s) => Boolean(s.id && s.name));
          setSuppliers(mapped);
        }
      } catch (err) {
        console.warn("Failed to load suppliers in RequestOrderPage:", err);
      } finally {
        if (isMounted) setLoadingSuppliers(false);
      }
    }

    async function loadCatalog() {
      try {
        setLoadingProducts(true);
        const [prodRes, spareRes] = await Promise.allSettled([
          mastersService.getOptions("products").catch(() => mastersService.list("products", { limit: 100 })),
          mastersService.getOptions("spare-parts").catch(() => mastersService.list("spare-parts", { limit: 100 })),
        ]);
        if (!isMounted) return;

        const combined: CatalogProductItem[] = [];
        const seenIds = new Set<string>();

        if (prodRes.status === "fulfilled") {
          const val = prodRes.value;
          const raw: RawCatalogOption[] = Array.isArray(val)
            ? (val as RawCatalogOption[])
            : val && typeof val === "object" && "data" in val && Array.isArray((val as { data: unknown }).data)
            ? ((val as { data: RawCatalogOption[] }).data)
            : [];
          raw.forEach((p) => {
            const id = String(p.id || p.code || p.name || "");
            if (id && !seenIds.has(id) && p.isActive !== false && (p.name || p.label || p.code)) {
              seenIds.add(id);
              combined.push({
                id,
                name: String(p.name || p.label || p.code || "Product"),
                code: p.code ? String(p.code) : undefined,
                hsn: p.hsn ? String(p.hsn) : undefined,
                category: p.category ? String(p.category) : "Product",
                stock: p.stock !== undefined && !isNaN(Number(p.stock)) ? Number(p.stock) : undefined,
              });
            }
          });
        }

        if (spareRes.status === "fulfilled") {
          const val = spareRes.value;
          const raw: RawCatalogOption[] = Array.isArray(val)
            ? (val as RawCatalogOption[])
            : val && typeof val === "object" && "data" in val && Array.isArray((val as { data: unknown }).data)
            ? ((val as { data: RawCatalogOption[] }).data)
            : [];
          raw.forEach((s) => {
            const id = String(s.id || s.code || s.name || "");
            if (id && !seenIds.has(id) && s.isActive !== false && (s.name || s.label || s.code)) {
              seenIds.add(id);
              combined.push({
                id,
                name: String(s.name || s.label || s.code || "Spare Part"),
                code: s.code ? String(s.code) : undefined,
                hsn: s.hsn ? String(s.hsn) : undefined,
                category: s.category ? String(s.category) : "Spare Part",
                stock: s.stock !== undefined && !isNaN(Number(s.stock)) ? Number(s.stock) : undefined,
              });
            }
          });
        }

        setCatalogProducts(combined);
      } catch (err) {
        console.warn("Failed to load catalog products:", err);
      } finally {
        if (isMounted) setLoadingProducts(false);
      }
    }

    loadSuppliers();
    loadCatalog();

    return () => {
      isMounted = false;
    };
  }, [viewMode]);

  // Debounced search for barcode/quick-add input
  useEffect(() => {
    const q = barcodeQuery.trim();
    if (!q) {
      setQuickSearchResults([]);
      setIsSearchingQuick(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingQuick(true);
      try {
        const results = await mastersService.itemSearch({
          q,
          context: "purchase",
          limit: 10,
        });

        if (Array.isArray(results) && results.length > 0) {
          const mapped: CatalogProductItem[] = results.map((item) => ({
            id: String(item.id || item.code || item.name),
            name: item.name || "Product",
            code: item.code || item.sku || undefined,
            hsn: item.hsn || "8421",
            category: item.category || undefined,
            stock: item.stock !== undefined && item.stock !== null && !isNaN(Number(item.stock)) ? Number(item.stock) : undefined,
          }));
          setQuickSearchResults(mapped);
        } else {
          setQuickSearchResults([]);
        }
      } catch (err) {
        console.warn("[RequestOrderPage] Quick item-search error:", err);
      } finally {
        setIsSearchingQuick(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [barcodeQuery]);

  const filteredQuickProducts = useMemo(() => {
    const q = barcodeQuery.trim().toLowerCase();
    if (!q) return [];

    const localMatches = catalogProducts.filter((p) => {
      const nameMatch = p.name.toLowerCase().includes(q);
      const codeMatch = p.code ? p.code.toLowerCase().includes(q) : false;
      const hsnMatch = p.hsn ? p.hsn.toLowerCase().includes(q) : false;
      return nameMatch || codeMatch || hsnMatch;
    });

    if (quickSearchResults.length === 0) return localMatches.slice(0, 16);

    const seen = new Set<string>();
    const combined: CatalogProductItem[] = [];

    for (const p of quickSearchResults) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    for (const p of localMatches) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined.slice(0, 16);
  }, [barcodeQuery, catalogProducts, quickSearchResults]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsBarcodeSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleQuickAddProduct = (prod: CatalogProductItem) => {
    const existingIdx = lineItems.findIndex(
      (it) => it.productId === prod.id || it.sku === prod.code || it.productName.toLowerCase() === prod.name.toLowerCase()
    );

    if (existingIdx >= 0) {
      setLineItems((prev) => {
        const copy = [...prev];
        copy[existingIdx] = {
          ...copy[existingIdx],
          qty: copy[existingIdx].qty + 1,
        };
        return copy;
      });
      toast.success(`Incremented quantity for "${prod.name}"`);
    } else {
      const isFirstEmpty =
        lineItems.length === 1 && (!lineItems[0].productName || lineItems[0].productName.trim() === "");

      const newItem: RequestedLineItem = {
        id: prod.id,
        productId: prod.id,
        productName: prod.name,
        sku: prod.code || "",
        hsn: prod.hsn || "",
        qty: 1,
      };

      if (isFirstEmpty) {
        setLineItems([newItem]);
      } else {
        setLineItems((prev) => [...prev, newItem]);
      }
      toast.success(`Added "${prod.name}" to requisition`);
    }

    setBarcodeQuery("");
    setIsBarcodeSearchOpen(false);
    barcodeInputRef.current?.focus();
  };

  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filteredQuickProducts.length > 0) {
        handleQuickAddProduct(filteredQuickProducts[0]);
      } else if (barcodeQuery.trim()) {
        const q = barcodeQuery.trim();
        const customItem: RequestedLineItem = {
          id: `custom-${Date.now()}`,
          productName: q,
          sku: `CUSTOM-${q.slice(0, 4).toUpperCase()}`,
          hsn: "",
          qty: 1,
        };
        setLineItems((prev) => [...prev, customItem]);
        toast.success(`Added custom item "${q}"`);
        setBarcodeQuery("");
        setIsBarcodeSearchOpen(false);
      }
    }
  };

  const handleSelectProduct = (index: number, selectedProd: CatalogProductItem) => {
    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        id: selectedProd.id,
        productId: selectedProd.id,
        productName: selectedProd.name,
        sku: selectedProd.code || copy[index].sku || "",
        hsn: selectedProd.hsn || copy[index].hsn || "",
      };
      return copy;
    });
  };

  const handleClearItemProduct = (index: number) => {
    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        productId: undefined,
        productName: "",
        sku: "",
        hsn: "",
      };
      return copy;
    });
  };

  const handleAddItemRow = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `ITM-${Date.now()}`,
        productId: undefined,
        productName: "",
        sku: "",
        hsn: "",
        qty: 1,
      },
    ]);
  };

  const handleUpdateItem = (
    index: number,
    patchOrField: keyof RequestedLineItem | Partial<RequestedLineItem>,
    value?: RequestedLineItem[keyof RequestedLineItem]
  ) => {
    setLineItems((prev) => {
      const copy = [...prev];
      if (typeof patchOrField === "object") {
        copy[index] = { ...copy[index], ...patchOrField };
      } else {
        copy[index] = { ...copy[index], [patchOrField]: value };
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

  // Start Editing existing Order Request (Only allowed when Pending)
  const handleStartEdit = (req: OrderRequestRecord) => {
    if (req.status !== "Pending") {
      toast.error(`Cannot edit order request in "${req.status}" stage.`);
      return;
    }

    setEditingRequestId(req.id);
    setSelectedReq(req);

    const isGuestReq = req.supplierType === "Guest" || !req.supplierId;
    if (isGuestReq) {
      setSelectedSupplierId("__guest__");
      setGuestName(req.supplierName || "");
      setGuestPhone(req.guestPhone || req.supplierPhone || "");
    } else {
      setSelectedSupplierId(req.supplierId || "");
      setGuestName("");
      setGuestPhone("");
    }

    setOrderDate(toDateInputValue(req.orderDate));
    setExpectedDeliveryDate(toDateInputValue(req.expectedDeliveryDate));
    setReqNotes(req.notes || "");

    if (req.items && req.items.length > 0) {
      setLineItems(
        req.items.map((it, idx) => ({
          id: it.id || `item-${idx}-${Date.now()}`,
          itemType: it.itemType || "product",
          productId: it.productId || undefined,
          sparePartId: it.sparePartId || undefined,
          productName: it.productName || "",
          sku: it.sku || "",
          hsn: it.hsn || "",
          qty: Math.max(1, Number(it.qty || 1)),
        }))
      );
    } else {
      setLineItems([
        {
          id: "1",
          productId: undefined,
          productName: "",
          sku: "",
          hsn: "",
          qty: 1,
        },
      ]);
    }

    setViewMode("create");
  };

  // Cancel form back to either detail (if editing) or list (if creating)
  const handleCancelForm = () => {
    if (editingRequestId && selectedReq) {
      setViewMode("detail");
    } else {
      setViewMode("list");
    }
    setEditingRequestId(null);
  };

  // Submit Order Request to Live Backend API (Create or Update)
  const handlePlaceRequestOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSupplierId) {
      toast.error("Please select a Supplier / Vendor or choose 'As a Guest'.");
      return;
    }

    const finalSupplierName = isGuest
      ? guestName.trim()
      : selectedSupplier?.name || (editingRequestId && selectedReq?.supplierName) || "Supplier";

    if (isGuest && !guestName.trim()) {
      toast.error("Please enter Guest Supplier Name");
      return;
    }

    const validItems = lineItems.filter((it) => it.productName.trim().length > 0);
    if (validItems.length === 0) {
      toast.error("Please add at least one product with name.");
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingRequestId) {
        // Live Update on backend
        const updated = await orderRequestService.update(editingRequestId, {
          supplierId: isGuest ? null : selectedSupplierId,
          supplierName: finalSupplierName,
          supplierType: isGuest ? "Guest" : "Registered Supplier",
          supplierPhone: isGuest ? (guestPhone || null) : (selectedSupplier?.phone || selectedReq?.supplierPhone || null),
          guestPhone: isGuest ? (guestPhone || null) : null,
          orderDate,
          expectedDeliveryDate,
          items: validItems,
          notes: reqNotes.trim() || null,
        });

        setSelectedReq(updated);
        setEditingRequestId(null);
        setViewMode("detail");
        toast.success(`Order Request ${updated.requestNo} updated successfully!`);
        loadRequests();
      } else {
        // Live Create on backend
        const created = await orderRequestService.create({
          supplierId: isGuest ? undefined : selectedSupplierId,
          supplierName: finalSupplierName,
          supplierType: isGuest ? "Guest" : "Registered Supplier",
          supplierPhone: isGuest ? (guestPhone || undefined) : selectedSupplier?.phone,
          guestPhone: isGuest ? guestPhone : undefined,
          orderDate,
          expectedDeliveryDate,
          items: validItems,
          notes: reqNotes.trim() || undefined,
        });

        setSelectedReq(created);
        setViewMode("detail");
        toast.success(`Request Order ${created.requestNo} placed successfully!`);
        loadRequests();
      }
    } catch (err: unknown) {
      console.error("Failed to save order request:", err);
      const msg = err instanceof Error ? err.message : "Failed to save order request";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Convert to Purchase Order Action
  const handleConvertToPurchase = async (req: OrderRequestRecord) => {
    try {
      await orderRequestService.convertToPo(req.id);
      localStorage.setItem("converted_order_request", JSON.stringify(req));
      toast.success(`Order ${req.requestNo} marked as Converted! Redirecting to Raise Purchase Order...`);
      router.navigate({ to: "/purchase/new" });
    } catch (err) {
      console.error("Failed to convert order request:", err);
      toast.error("Failed to update status on server.");
    }
  };

  // Delete Request Action
  const handleDeleteRequest = async (id: string, reqNo: string) => {
    if (!window.confirm(`Are you sure you want to delete order request ${reqNo}?`)) {
      return;
    }
    try {
      await orderRequestService.delete(id);
      toast.success(`Order request ${reqNo} deleted`);
      loadRequests();
      if (selectedReq?.id === id) {
        setSelectedReq(null);
        setViewMode("list");
      }
    } catch (err) {
      console.error("Failed to delete order request:", err);
      toast.error("Failed to delete order request from server.");
    }
  };

  // Change Status of Order Request
  const handleStatusChange = async (id: string, newStatus: OrderRequestStatus) => {
    if (!selectedReq || selectedReq.status === newStatus) return;

    try {
      setIsUpdatingStatus(true);
      const updated = await orderRequestService.update(id, { status: newStatus });
      setSelectedReq(updated);
      toast.success(`Order request status changed to "${newStatus}"`);
      loadRequests();
    } catch (err: unknown) {
      console.error("Failed to update order request status:", err);
      toast.error("Failed to update status on server.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    if (!sortBy || !sortOrder) return [];
    return [
      {
        id: "sortOrder",
        label: sortBy === "orderDate" ? "Order Date" : "Expected Delivery",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
          setCurrentPage(1);
        },
      },
    ];
  }, [sortBy, sortOrder]);

  const sortedRequests = useMemo(() => {
    if (!sortBy || !sortOrder) return requests;
    return [...requests].sort((a, b) =>
      compareSortValues(a[sortBy], b[sortBy], sortOrder, "date")
    );
  }, [requests, sortBy, sortOrder]);

  return (
    <AppShell
      title={
        viewMode === "list" ? (
          "Request Order"
        ) : (
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
              onClick={handleCancelForm}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-bold tracking-tight">
              {viewMode === "create"
                ? editingRequestId
                  ? `Edit Order Request (${selectedReq?.requestNo || ""})`
                  : "Order Request"
                : `Order Request Details (${selectedReq?.requestNo || ""})`}
            </span>
          </div>
        )
      }
      actions={
        viewMode === "list" ? (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadRequests}
              disabled={loadingRequests}
              className="gap-1.5 text-xs cursor-pointer h-9"
              title="Refresh order requests from server"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loadingRequests && "animate-spin text-primary")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              size="sm"
              className="font-bold gap-1 cursor-pointer shadow-sm h-9"
              onClick={() => {
                setEditingRequestId(null);
                setSelectedSupplierId("");
                setGuestName("");
                setGuestPhone("");
                setOrderDate(new Date().toISOString().split("T")[0]);
                setExpectedDeliveryDate(
                  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
                );
                setReqNotes("");
                setLineItems([
                  {
                    id: "1",
                    productId: undefined,
                    productName: "",
                    sku: "",
                    hsn: "",
                    qty: 1,
                  },
                ]);
                setViewMode("create");
              }}
            >
              <Plus className="h-4 w-4" />
              Order Request
            </Button>
          </div>
        ) : undefined
      }
    >
      {/* ────────────────── VIEW 1: REQUESTS LIST TABLE ────────────────── */}
      {viewMode === "list" && (
        <div className="space-y-4">
          {/* Operational KPI Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard
              label="Total Requisitions"
              value={String(stats.total)}
              icon={FileText}
              tone="primary"
            />
            <StatCard
              label="Pending Conversion"
              value={String(stats.pending)}
              icon={ClipboardList}
              tone="warning"
              valueClassName="text-amber-600 dark:text-amber-400"
            />
            <StatCard
              label="Converted to PO"
              value={String(stats.convertedToPo)}
              icon={CheckCircle2}
              tone="success"
              valueClassName="text-emerald-600 dark:text-emerald-400"
            />
          </div>

          {/* Search bar */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="relative w-full sm:max-w-xs shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search request #, supplier, or notes…"
                className="h-10 rounded-full border-border/70 pl-9 text-xs"
              />
            </div>
          </div>

          <ActiveFilterChips
            chips={activeFilterChips}
            onClearAll={() => {
              setSortBy(null);
              setSortOrder(null);
              setCurrentPage(1);
            }}
          />

          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">SL.No.</th>
                    <th className="px-4 py-3 font-semibold">Request #</th>
                    <th className="px-4 py-3 font-semibold">Supplier Name</th>
                    <th className="px-4 py-3 font-semibold">
                      <TableSortHeader
                        label="Order Date"
                        sortKey="orderDate"
                        activeSortBy={sortBy}
                        activeSortOrder={sortOrder}
                        onSort={(key, order) => {
                          setSortBy(key as "orderDate" | "expectedDeliveryDate");
                          setSortOrder(order);
                          setCurrentPage(1);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      <TableSortHeader
                        label="Expected Delivery"
                        sortKey="expectedDeliveryDate"
                        activeSortBy={sortBy}
                        activeSortOrder={sortOrder}
                        onSort={(key, order) => {
                          setSortBy(key as "orderDate" | "expectedDeliveryDate");
                          setSortOrder(order);
                          setCurrentPage(1);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3 font-semibold">Products (Qty)</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRequests ? (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-muted-foreground text-xs">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span>Loading order requests from server...</span>
                        </div>
                      </td>
                    </tr>
                  ) : requests.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-muted-foreground text-xs italic">
                        No request orders found. Click "Order Request" to raise a new requisition.
                      </td>
                    </tr>
                  ) : (
                    sortedRequests.map((r, idx) => {
                      const serialNo = String((activePage - 1) * pageSize + idx + 1).padStart(2, "0");
                      const orderDateDisplay = r.orderDate ? formatDisplayDate(r.orderDate) : "—";
                      const deliveryDateDisplay = r.expectedDeliveryDate ? formatDisplayDate(r.expectedDeliveryDate) : "—";
                      const itemCount = r.totalItems || (r.items ? r.items.length : 0);
                      const totalQty =
                        r.totalQuantity ||
                        (r.items ? r.items.reduce((acc, it) => acc + (Number(it.qty) || 1), 0) : 0);
                      return (
                        <tr key={r.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                          <td className="px-4 py-4 font-mono text-xs font-semibold text-primary">{r.requestNo}</td>
                          <td className="px-4 py-4">
                            <div className="font-semibold text-foreground">{r.supplierName}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{r.supplierType}</div>
                          </td>
                          <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">{orderDateDisplay}</td>
                          <td className="px-4 py-4 tabular-nums text-xs font-medium text-foreground">{deliveryDateDisplay}</td>
                          <td className="px-4 py-4 text-xs whitespace-nowrap">
                            <span className="font-bold text-foreground">{itemCount}</span>{" "}
                            <span className="text-muted-foreground">{itemCount === 1 ? "Product" : "Products"}</span>{" "}
                            <span className="font-mono text-muted-foreground font-medium text-[11px]">
                              (Qty: {totalQty})
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge tone={r.status === "Converted to PO" ? "success" : "warning"}>
                              {r.status}
                            </StatusBadge>
                          </td>
                          <td className="px-4 py-4 text-right space-x-1.5 whitespace-nowrap">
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
                    })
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
        <form onSubmit={handlePlaceRequestOrder} className="space-y-5 pb-12">
          {/* ──────────────────────────────────── */}
          {/* SECTION 1: VENDOR & LOGISTICS        */}
          {/* ──────────────────────────────────── */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between px-5 py-3.5 bg-primary/5 text-primary border-b border-border/60">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest">
                    1. VENDOR & LOGISTICS
                  </span>
                </div>
              </div>
              <div className="p-5">
                {!isGuest ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 1. Supplier / Vendor */}
                    <FL label="Supplier / Vendor" required>
                      <Select
                        value={selectedSupplierId || undefined}
                        onValueChange={setSelectedSupplierId}
                        disabled={loadingSuppliers}
                      >
                        <SelectTrigger className="h-10 text-xs bg-background">
                          <SelectValue placeholder={loadingSuppliers ? "Loading suppliers..." : "Select supplier…"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__guest__">
                            <span className="flex items-center gap-2 font-semibold text-primary">
                              <User className="h-3.5 w-3.5" /> As a Guest
                            </span>
                          </SelectItem>
                          {suppliers.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}{s.city ? ` — ${s.city}` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FL>

                    {/* 2. Supplier Contact Phone */}
                    <FL label="Supplier Contact Phone">
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          readOnly
                          placeholder="Auto-filled from vendor master…"
                          value={selectedSupplier?.phone || (selectedSupplierId ? "Not Available" : "")}
                          className="pl-9 h-10 text-xs bg-muted/30 font-medium text-foreground/80 cursor-default"
                        />
                      </div>
                    </FL>

                    {/* 3. Order Date */}
                    <FL label="Order Date" required>
                      <Input
                        type="date"
                        value={orderDate}
                        onChange={(e) => setOrderDate(e.target.value)}
                        className="h-10 text-xs font-medium"
                      />
                    </FL>

                    {/* 4. Expected Delivery Date */}
                    <FL label="Expected Delivery Date" required>
                      <Input
                        type="date"
                        value={expectedDeliveryDate}
                        onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                        className="h-10 text-xs font-medium"
                      />
                    </FL>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* 1. Supplier / Vendor */}
                      <FL label="Supplier / Vendor" required>
                        <Select
                          value={selectedSupplierId || undefined}
                          onValueChange={setSelectedSupplierId}
                          disabled={loadingSuppliers}
                        >
                          <SelectTrigger className="h-10 text-xs bg-background">
                            <SelectValue placeholder="Select supplier…" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__guest__">
                              <span className="flex items-center gap-2 font-semibold text-primary">
                                <User className="h-3.5 w-3.5" /> As a Guest
                              </span>
                            </SelectItem>
                            {suppliers.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.name}{s.city ? ` — ${s.city}` : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FL>

                      {/* 2. Guest Name */}
                      <FL label="Guest Name" required>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Enter name…"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            className="pl-9 h-10 text-xs font-medium"
                          />
                        </div>
                      </FL>

                      {/* 3. Guest Phone */}
                      <FL label="Guest Phone Number" required>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="+91 XXXXX XXXXX"
                            value={guestPhone}
                            onChange={(e) => setGuestPhone(e.target.value)}
                            className="pl-9 h-10 text-xs font-medium"
                          />
                        </div>
                      </FL>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* 4. Order Date */}
                      <FL label="Order Date" required>
                        <Input
                          type="date"
                          value={orderDate}
                          onChange={(e) => setOrderDate(e.target.value)}
                          className="h-10 text-xs font-medium"
                        />
                      </FL>

                      {/* 5. Expected Delivery Date */}
                      <FL label="Expected Delivery Date" required>
                        <Input
                          type="date"
                          value={expectedDeliveryDate}
                          onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                          className="h-10 text-xs font-medium"
                        />
                      </FL>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ──────────────────────────────────── */}
          {/* SECTION 2: PROCUREMENT LINE ITEMS    */}
          {/* ──────────────────────────────────── */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between px-5 py-3.5 bg-emerald-500/5 text-emerald-700 border-b border-border/60">
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest">
                    2. PROCUREMENT LINE ITEMS
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold bg-muted px-2 py-0.5 rounded border border-border/70 text-muted-foreground">
                  {lineItems.length} {lineItems.length === 1 ? "Line Item" : "Line Items"}
                </span>
              </div>

              <div className="p-5 space-y-4">
                {/* Barcode Scanner & Quick-Add Search Bar */}
                <div className="bg-gradient-to-r from-emerald-500/10 via-primary/5 to-transparent border border-emerald-500/30 rounded-xl p-3.5 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                        <ScanBarcode className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          Barcode Scanner & Quick-Add Search
                          <Badge variant="outline" className="text-[10px] font-mono font-medium px-1.5 py-0 bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300">
                            Active Procurement POS Mode
                          </Badge>
                        </span>
                        <p className="text-[10px] text-muted-foreground">
                          Point barcode scanner or type SKU / name & press <kbd className="font-mono bg-muted px-1 rounded text-[9px] border">Enter</kbd> to add directly to PO
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="relative" ref={searchContainerRef}>
                    <div className="relative">
                      <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                      <Input
                        ref={barcodeInputRef}
                        type="text"
                        placeholder="Scan barcode or type SKU / product name (e.g. AP-X7, Purifier) & press Enter..."
                        value={barcodeQuery}
                        onChange={(e) => {
                          setBarcodeQuery(e.target.value);
                          setIsBarcodeSearchOpen(true);
                        }}
                        onFocus={() => setIsBarcodeSearchOpen(true)}
                        onKeyDown={handleBarcodeKeyDown}
                        className="pl-9 pr-28 h-10 text-xs font-medium bg-background shadow-xs border-emerald-500/40 focus-visible:ring-emerald-500"
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {isSearchingQuick && <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 mr-1" />}
                        {barcodeQuery && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer"
                            onClick={() => {
                              setBarcodeQuery("");
                              setIsBarcodeSearchOpen(false);
                              barcodeInputRef.current?.focus();
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground border">
                          ↵ Enter to Add
                        </span>
                      </div>
                    </div>

                    {/* Live Dropdown Suggestions */}
                    {isBarcodeSearchOpen && barcodeQuery.trim().length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                        {filteredQuickProducts.length === 0 ? (
                          <div className="p-4 text-center text-xs text-muted-foreground">
                            No catalog item found matching "{barcodeQuery}". Press Enter to add as custom item or select from combobox below.
                          </div>
                        ) : (
                          <div className="divide-y divide-border/60">
                            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/60 flex justify-between items-center sticky top-0 z-10 backdrop-blur-xs border-b border-border/50">
                              <span>Matching Items ({filteredQuickProducts.length})</span>
                              <span>Click or Press Enter to Add</span>
                            </div>
                            {filteredQuickProducts.map((p) => (
                              <div
                                key={p.id}
                                onClick={() => handleQuickAddProduct(p)}
                                className="px-3.5 py-2.5 hover:bg-muted/70 cursor-pointer flex items-center justify-between gap-3 text-xs transition-colors"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold text-foreground truncate">{p.name}</div>
                                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono mt-0.5 flex-wrap">
                                    {p.code && <span className="bg-muted px-1 rounded">SKU: {p.code}</span>}
                                    {p.hsn && <span>HSN: {p.hsn}</span>}
                                    {p.category && <span className="text-muted-foreground/80">• {p.category}</span>}
                                    {Boolean(p.category && String(p.category).toLowerCase().includes("spare")) ||
                                    (p.fieldStock !== undefined && p.fieldStock > 0) ||
                                    (p.storeStock !== undefined && p.totalStock !== undefined) ? (
                                      <div className="inline-flex items-center gap-1 shrink-0 flex-wrap">
                                        <span
                                          className={`px-1.5 py-0.2 rounded font-sans font-semibold text-[10px] border ${
                                            Number(p.storeStock ?? p.stock ?? 0) > 0
                                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                                              : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                          }`}
                                        >
                                          Store: {p.storeStock ?? p.stock ?? 0}
                                        </span>
                                        <span className="px-1.5 py-0.2 rounded font-sans font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] border border-amber-500/20">
                                          Field: {p.fieldStock ?? 0}
                                        </span>
                                        <span className="px-1.5 py-0.2 rounded font-sans font-bold bg-primary/10 text-primary dark:text-primary text-[10px] border border-primary/20">
                                          Total: {p.totalStock ?? (Number(p.storeStock ?? p.stock ?? 0) + Number(p.fieldStock ?? 0))}
                                        </span>
                                      </div>
                                    ) : (
                                      p.stock !== undefined && (
                                        p.stock <= 0 ? (
                                          <span className="px-1.5 py-0.2 rounded font-sans font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] border border-rose-500/20">
                                            Out of Stock
                                          </span>
                                        ) : (
                                          <span className="px-1.5 py-0.2 rounded font-sans font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] border border-emerald-500/20">
                                            Stock: {p.stock}
                                          </span>
                                        )
                                      )
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Line Items List Header */}
                <div className="hidden md:flex items-center gap-3 px-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span className="w-7 text-center">#</span>
                  <span className="flex-1">Product / Spare Part</span>
                  <span className="w-40 text-center">SKU / Code</span>
                  <span className="w-32 text-center">Quantity</span>
                  <span className="w-8 text-center"></span>
                </div>

                {/* Line Items List (Single Line per Item) */}
                <div className="space-y-2.5">
                  {lineItems.map((row, idx) => {
                    const hasProduct = Boolean(row.productId || row.productName.trim());

                    return (
                      <div
                        key={row.id || idx}
                        className="rounded-xl border border-border/70 bg-card p-2.5 sm:p-3 shadow-xs hover:border-primary/30 transition-colors"
                      >
                        <div className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-3">
                          {/* 1. Serial Number */}
                          <div className="flex items-center justify-between md:justify-center md:w-7 shrink-0">
                            <span className="text-[11px] font-black text-muted-foreground/80 font-mono">
                              #{idx + 1}
                            </span>
                            {/* Mobile Delete Button */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveLineItem(idx)}
                              className="md:hidden h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                              title="Remove line item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>

                          {/* 2. Product Picker Combobox */}
                          <div className="flex-1 min-w-0">
                            <ProductSelectCombobox
                              value={row.productId}
                              valueName={row.productName}
                              products={catalogProducts}
                              loading={loadingProducts}
                              context="purchase"
                              placeholder="Search or pick product / spare part from master catalog..."
                              allowClear={true}
                              showPrice={false}
                              showCode={true}
                              showCategory={true}
                              className="w-full text-xs font-semibold bg-background shadow-2xs h-10"
                              onClear={() => handleClearItemProduct(idx)}
                              onSelect={(selectedProd) => handleSelectProduct(idx, selectedProd)}
                            />
                          </div>

                          {/* 3. SKU / Code */}
                          <div className="w-full md:w-40 shrink-0">
                            <div className="relative">
                              <span className="md:hidden text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                                SKU / Code
                              </span>
                              <Input
                                type="text"
                                placeholder="SKU Code"
                                disabled={!hasProduct}
                                value={row.sku || ""}
                                onChange={(e) => handleUpdateItem(idx, "sku", e.target.value)}
                                className="h-10 font-mono text-center text-xs uppercase bg-muted/30 shadow-2xs disabled:opacity-50"
                              />
                            </div>
                          </div>

                          {/* 4. Quantity Stepper */}
                          <div className="w-full md:w-32 shrink-0">
                            <span className="md:hidden text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                              Quantity
                            </span>
                            <div className="flex items-center rounded-md border border-input shadow-2xs bg-background h-10">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={!hasProduct || row.qty <= 1}
                                onClick={() => handleUpdateItem(idx, "qty", Math.max(1, row.qty - 1))}
                                className="h-9 w-8 rounded-none border-r text-muted-foreground hover:bg-muted cursor-pointer shrink-0 disabled:opacity-40"
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <Input
                                type="number"
                                min={1}
                                disabled={!hasProduct}
                                value={row.qty}
                                onChange={(e) =>
                                  handleUpdateItem(idx, "qty", Math.max(1, parseInt(e.target.value) || 1))
                                }
                                className="h-9 border-0 text-center font-bold text-xs shadow-none focus-visible:ring-0 disabled:opacity-50"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={!hasProduct}
                                onClick={() => handleUpdateItem(idx, "qty", row.qty + 1)}
                                className="h-9 w-8 rounded-none border-l text-muted-foreground hover:bg-muted cursor-pointer shrink-0 disabled:opacity-40"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          {/* 5. Desktop Delete Button */}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveLineItem(idx)}
                            className="hidden md:flex h-9 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer transition-colors"
                            title="Remove line item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add Item Button */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddItemRow}
                  className="w-full h-10 border-dashed border-2 gap-2 text-xs font-bold hover:bg-muted/60 cursor-pointer shadow-2xs"
                >
                  <Plus className="h-4 w-4" />
                  Add Another Procurement Item
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* ──────────────────────────────────── */}
          {/* SECTION 3: Remarks & Procurement Notes */}
          {/* ──────────────────────────────────── */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between px-5 py-3.5 bg-amber-500/5 text-amber-700 border-b border-border/60">
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-widest">
                    3. Remarks & Procurement Notes
                  </span>
                </div>
              </div>
              <div className="p-5 space-y-4">
                <Textarea
                  placeholder="Enter specific dispatch, procurement notes or delivery instructions…"
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  rows={3}
                  className="text-xs resize-none"
                />

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelForm}
                    className="h-10 px-4 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-10 px-6 text-xs font-bold cursor-pointer shadow-sm gap-2"
                  >
                    {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{editingRequestId ? "Save Changes" : "Place the Request Order"}</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* ────────────────── VIEW 3: INVOICE DETAIL & CONVERT VIEW ────────────────── */}
      {viewMode === "detail" && selectedReq && (
        <div className="space-y-5 pb-12 max-w-4xl mx-auto px-2 sm:px-4 py-3">
          {/* Top Actions: Edit, Download, Delete, Convert as a Purchase */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded-xl border border-border/70 shadow-[var(--shadow-elegant)]">
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg font-black text-primary">{selectedReq.requestNo}</span>

              {/* Status Change Dropdown */}
              <div className="flex items-center gap-1.5">
                <Select
                  value={selectedReq.status}
                  onValueChange={(val) => handleStatusChange(selectedReq.id, val as OrderRequestStatus)}
                  disabled={isUpdatingStatus}
                >
                  <SelectTrigger className="h-9 w-[160px] text-xs font-semibold bg-background border-border/80 shadow-2xs gap-2 cursor-pointer">
                    {isUpdatingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />}
                    <SelectValue placeholder="Change status..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">
                      <span className="flex items-center gap-2 font-medium text-amber-600 dark:text-amber-400">
                        <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" /> Pending
                      </span>
                    </SelectItem>
                    <SelectItem value="Converted to PO">
                      <span className="flex items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" /> Converted to PO
                      </span>
                    </SelectItem>
                    <SelectItem value="Cancelled">
                      <span className="flex items-center gap-2 font-medium text-rose-600 dark:text-rose-400">
                        <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" /> Cancelled
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedReq.status === "Pending" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs font-bold gap-1 cursor-pointer hover:bg-muted"
                  onClick={() => handleStartEdit(selectedReq)}
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs font-bold gap-1 cursor-pointer"
                onClick={() => {
                  try {
                    const companyAddress = [branding.addressLine1, branding.addressLine2]
                      .filter(Boolean)
                      .join(", ");
                    exportOrderRequestPdf({
                      ...selectedReq,
                      company: {
                        name: branding.companyName,
                        phone: branding.companyPhone,
                        email: branding.companyEmail,
                        address: companyAddress || undefined,
                        gstin: branding.gstin || undefined,
                      },
                    });
                    toast.success("Order Request Invoice PDF downloaded.");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to generate PDF");
                  }
                }}
              >
                <Download className="h-3.5 w-3.5" /> Download PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs font-bold gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30 cursor-pointer"
                onClick={() => handleDeleteRequest(selectedReq.id, selectedReq.requestNo)}
                title="Delete this order request"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
              {selectedReq.status === "Pending" && (
                <Button
                  size="sm"
                  className="h-9 text-xs font-bold gap-1 cursor-pointer shadow-sm"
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
            <div className="flex flex-wrap justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-xl font-black text-foreground">ORDER REQUEST INVOICE</h2>
                <p className="text-xs text-muted-foreground">Procurement Requisition Form</p>
                {(branding.companyName || branding.companyPhone || branding.companyEmail) && (
                  <div className="mt-2.5 text-xs space-y-0.5">
                    {branding.companyName && (
                      <div className="font-bold text-foreground">{branding.companyName}</div>
                    )}
                    <div className="text-muted-foreground">
                      {[
                        branding.companyPhone ? `Phone: ${branding.companyPhone}` : null,
                        branding.companyEmail || null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-foreground">Request #: {selectedReq.requestNo}</div>
                <div className="text-xs text-muted-foreground">Created: {selectedReq.createdDate}</div>
                <div className="mt-1 flex justify-end">
                  <StatusBadge
                    tone={
                      selectedReq.status === "Converted to PO"
                        ? "success"
                        : selectedReq.status === "Cancelled"
                        ? "destructive"
                        : "warning"
                    }
                  >
                    {selectedReq.status}
                  </StatusBadge>
                </div>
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
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                    <th className="p-3">#</th>
                    <th className="p-3">Product Name</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3 text-right font-bold">Quantity Required</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedReq.items.map((it, idx) => (
                    <tr key={idx} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="p-3 text-muted-foreground font-mono text-xs">{idx + 1}</td>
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
