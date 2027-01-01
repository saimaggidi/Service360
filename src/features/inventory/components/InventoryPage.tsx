import { AppShell } from "@/components/app-shell";
import { hasPermission } from "@/lib/permissions";
import { useRouterState } from "@tanstack/react-router";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import {
  DataTable,
  StatCard,
  StatusBadge,
  AddDrawer,
  Field,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  ActiveFilterChips,
  type ActiveFilterChipItem,
  CatalogFormDrawer,
  CatalogViewDrawer,
  ProductThumb,
  MetaTile,
  formatMoney,
  formatCatalogCode,
  stockTone,
  PaginationBar,
  type Column,
  type StatusTone,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useState, useMemo, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { useMasterOptions } from "@/features/masters";
import { useMasters } from "@/features/masters/hooks/useMasters";
import type { MasterRow } from "@/features/masters/services/masters.service";
import { parseColorData } from "@/types/masters.types";
import { formatDisplayDate } from "@/lib/date-utils";
import { mediaService, toMediaAssets, type MediaAsset } from "@/features/media";
import { 
  Package, 
  AlertTriangle, 
  IndianRupee, 
  Layers, 
  Plus, 
  Wrench,
  List,
  LayoutGrid,
  Search,
  Loader2,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  Star,
  ArrowLeftRight,
  RotateCw,
  Image as ImageIcon,
  MoreVertical,
  Upload,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ProductBulkUploadDialog,
  downloadProductBulkTemplate,
  downloadProductMasterReference,
} from "./ProductBulkUploadDialog";
import {
  SparePartBulkUploadDialog,
  downloadSpareBulkTemplate,
  downloadSpareMasterReference,
} from "./SparePartBulkUploadDialog";
import { useInventorySettings } from "@/features/inventory/hooks/useInventorySettings";
import { inventorySettingsService, type BatchSummaryDto } from "@/features/inventory/services/inventory-settings.service";
import {
  ServicePricingBulkUploadDialog,
  downloadServicePricingBulkTemplate,
} from "./ServicePricingBulkUploadDialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { exchangeService } from "@/features/exchange/services/exchange.service";
import type { ExchangeTransaction, ExchangeStatus } from "@/types/exchange.types";

import type {
  CatalogProductItem,
  CatalogSpareItem,
  CatalogPricingItem,
  CatalogItem,
  CatalogFormData,
} from "@/types/inventory.types";

export type {
  CatalogProductItem,
  CatalogSpareItem,
  CatalogPricingItem,
  CatalogItem,
  CatalogFormData,
};






export function InventoryPage() {
  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const initialTabParam =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tab") : null;
  const [activeTab, setActiveTab] = useState(() => {
    if (initialTabParam === "spares" || initialTabParam === "spare") return "spare";
    if (initialTabParam === "pricing" || initialTabParam === "exchange") return initialTabParam;
    return "products";
  });

  // 1. Products Master Hook (GET, POST, PUT, DELETE, Audit) without redundant count API calls
  const {
    rows: productRows,
    loading: productsLoading,
    createMaster: createProduct,
    updateMaster: updateProduct,
    deleteMaster: deleteProduct,
    refresh: refreshProducts,
    getAuditHistory: getProductAudit,
  } = useMasters("products", {
    fetchCounts: false,
    limit: 100,
  });

  // 2. Spare Parts Master Hook (GET, POST, PUT, DELETE, Audit) without redundant count API calls
  const {
    rows: spareRows,
    loading: sparesLoading,
    createMaster: createSpare,
    updateMaster: updateSpare,
    deleteMaster: deleteSpare,
    refresh: refreshSpares,
    getAuditHistory: getSpareAudit,
  } = useMasters("spare-parts", {
    fetchCounts: false,
    limit: 100,
  });

  // 3. Service Pricing Master Hook (service-types) without redundant count API calls
  const {
    rows: pricingRows,
    loading: pricingLoading,
    createMaster: createPricing,
    updateMaster: updatePricing,
    deleteMaster: deletePricing,
    refresh: refreshPricing,
    getAuditHistory: getPricingAudit,
  } = useMasters("service-types", {
    fetchCounts: false,
    limit: 100,
  });

  // Exchange Inventory States
  const [exchangeItems, setExchangeItems] = useState<ExchangeTransaction[]>([]);
  const [exchangeLoading, setExchangeLoading] = useState(false);
  const [exchangeLoaded, setExchangeLoaded] = useState(false);
  const [exchangeStatusFilter, setExchangeStatusFilter] = useState("All");
  const [exchangeSearchQuery, setExchangeSearchQuery] = useState("");
  const [selectedExchangeItem, setSelectedExchangeItem] = useState<ExchangeTransaction | null>(null);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [editStatus, setEditStatus] = useState<ExchangeStatus>("Received");
  const [editNotes, setEditNotes] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [viewExchangeImage, setViewExchangeImage] = useState<{ url: string; title: string } | null>(null);

  const loadExchangeItems = async () => {
    setExchangeLoading(true);
    try {
      const res = await exchangeService.list();
      setExchangeItems(res.data || []);
      setExchangeLoaded(true);
    } catch (err: unknown) {
      console.warn("Could not load exchange items:", err);
    } finally {
      setExchangeLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "exchange" && !exchangeLoaded && !exchangeLoading) {
      loadExchangeItems();
    }
  }, [activeTab, exchangeLoaded, exchangeLoading]);

  const filteredExchangeItems = useMemo(() => {
    return exchangeItems.filter((item) => {
      if (exchangeStatusFilter !== "All" && item.status !== exchangeStatusFilter) {
        return false;
      }
      if (exchangeSearchQuery.trim()) {
        const q = exchangeSearchQuery.toLowerCase();
        const nameMatch = (item.exchangeProductName || "").toLowerCase().includes(q);
        const invMatch = (item.invoiceNumber || "").toLowerCase().includes(q);
        const custMatch = (item.customerName || "").toLowerCase().includes(q);
        const brandMatch = (item.brand || "").toLowerCase().includes(q);
        return nameMatch || invMatch || custMatch || brandMatch;
      }
      return true;
    });
  }, [exchangeItems, exchangeStatusFilter, exchangeSearchQuery]);

  const [exchangePage, setExchangePage] = useState(1);
  const [exchangePageSize, setExchangePageSize] = useState(25);

  useEffect(() => {
    setExchangePage(1);
  }, [filteredExchangeItems.length, exchangeSearchQuery, exchangeStatusFilter]);

  const paginatedExchangeItems = useMemo(() => {
    const totalPages = Math.ceil(filteredExchangeItems.length / exchangePageSize) || 1;
    const activePage = Math.min(exchangePage, totalPages);
    const start = (activePage - 1) * exchangePageSize;
    return filteredExchangeItems.slice(start, start + exchangePageSize);
  }, [filteredExchangeItems, exchangePage, exchangePageSize]);

  const handleOpenStatusDialog = (item: ExchangeTransaction) => {
    setSelectedExchangeItem(item);
    setEditStatus((item.status as ExchangeStatus) || "Received");
    setEditNotes(item.notes || "");
    setIsStatusDialogOpen(true);
  };

  const handleSaveStatus = async () => {
    if (!selectedExchangeItem) return;
    const targetId = selectedExchangeItem.id || selectedExchangeItem.exchangeTransactionId;
    if (!targetId) return;
    setStatusUpdating(true);
    try {
      const updated = await exchangeService.update(targetId, {
        status: editStatus,
        notes: editNotes.trim() || undefined,
      });
      setExchangeItems((prev) =>
        prev.map((it) =>
          (it.id === targetId || it.exchangeTransactionId === targetId)
            ? { ...it, status: updated.status, notes: updated.notes }
            : it
        )
      );
      toast.success(`Exchange product status updated to "${editStatus}".`);
      setIsStatusDialogOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update status: ${msg}`);
    } finally {
      setStatusUpdating(false);
    }
  };

  const isTabLoading =
    activeTab === "products"
      ? productsLoading
      : activeTab === "spare"
        ? sparesLoading
        : activeTab === "exchange"
          ? exchangeLoading
          : pricingLoading;

  // Master Options for dropdowns & UoM resolution
  const { categories, brands, units } = useMasterOptions([
    "product-categories",
    "brands",
    "units",
  ]);

  const products = useMemo(() => {
    if (!productRows || productRows.length === 0) return [];
    return productRows.map((r) => {
      const m = r.meta || {};
      const stock = Number(m.stock || 0);
      const reorder = Number(m.reorder || m.reorderLevel || 0);
      const status = stock <= 0
        ? "Out of Stock"
        : reorder > 0 && stock <= reorder
        ? "Low Stock"
        : "In Stock";
      const code = formatCatalogCode("product", r.code || m.code, r.id);
      const { id: colorId, code: colorCode, name: colorName, hex: colorHex } = parseColorData(r.color || m.color, m);

      return {
        id: r.id,
        code,
        name: r.name,
        brand: m.brand || m.brandName || "—",
        brandId: m.brandId || "",
        category: m.category || m.categoryName || "—",
        categoryId: m.categoryId || "",
        sku: m.sku || (r.code && !r.code.startsWith("PRD-") && !r.code.match(/^[0-9a-f]{8}/i) ? r.code : "") || "—",
        mrp: Number(m.mrp || 0),
        price: Number(m.price || m.sellPrice || 0),
        cost: Number(m.cost || 0),
        tax: m.tax || "—",
        taxId: m.taxId || "",
        taxRate: Number(m.taxRate || 0),
        uom: m.uom && m.uom !== "—" ? m.uom : m.unit && m.unit !== "—" ? m.unit : (units?.find((u) => u.id === m.unitId)?.name || "PCS"),
        unitId: m.unitId || "",
        hsn: m.hsn || "",
        warranty: m.warranty || "",
        warrantyId: m.warrantyId || "",
        warrantyMonths: Number(m.warrantyMonths || 0),
        installationRequired: m.installationRequired !== false,
        serviceRequired: m.serviceRequired !== false,
        warrantyType: m.warrantyType && m.warrantyType !== "—" ? m.warrantyType : "",
        warrantyTypeId: m.warrantyTypeId || "",
        stock,
        reorder,
        allowNegative: Boolean(m.negativeStockAllowed ?? m.allowNegative),
        negativeStockAllowed: Boolean(m.negativeStockAllowed ?? m.allowNegative),
        barcode: m.barcode || "",
        barcodeOption: m.barcodeOption || "auto",
        status,
        image: (typeof m.image === "string" ? m.image : "") || r.images?.[0] || "",
        media: toMediaAssets(m.media),
        specs: m.specs || [],
        spares: m.spares || m.spareParts || [],
        description: r.description || m.description || "",
        referralCommissionEnabled: Boolean(m.referralCommissionEnabled),
        referralRewardType: m.referralRewardType || "Fixed Amount",
        referralRewardValue: Number(m.referralRewardValue || 0),
        color: colorName || colorHex || "—",
        colorName: colorName || "—",
        colorHex: colorHex || (colorName.startsWith("#") ? colorName : ""),
        colorId: colorId || "",
        colorCode: colorCode || "",
        isDefault: Boolean(r.isDefault),
        createdAt: r.createdAt || "",
        updatedAt: r.updatedAt || "",
      };
    });
  }, [productRows, units]);

  const spareParts = useMemo(() => {
    if (!spareRows || spareRows.length === 0) return [];
    return spareRows.map((r) => {
      const m = r.meta || {};
      const storeStock = Number(m.storeStock !== undefined ? m.storeStock : (m.stock || 0));
      const fieldStock = Number(m.fieldStock || 0);
      const totalStock = Number(m.totalStock !== undefined ? m.totalStock : (storeStock + fieldStock));
      const stock = storeStock;
      const reorder = Number(m.reorder || m.reorderLevel || 0);
      const status = stock <= 0
        ? "Out of Stock"
        : reorder > 0 && stock <= reorder
        ? "Low Stock"
        : "In Stock";
      const code = formatCatalogCode("spare", r.code || m.code, r.id);

      const { id: colorId, code: colorCode, name: colorName, hex: colorHex } = parseColorData(r.color || m.color, m);

      return {
        id: r.id,
        code,
        name: r.name,
        parentProduct: m.parentProduct || m.productName || m.compatibleProduct || "—",
        productId: m.productId || "",
        sku: m.sku || (r.code && !r.code.startsWith("SPR-") && !r.code.match(/^[0-9a-f]{8}/i) ? r.code : "") || "—",
        price: Number(m.price || m.sellPrice || m.sell || 0),
        cost: Number(m.cost || 0),
        mrp: Number(m.mrp || 0),
        stock,
        storeStock,
        fieldStock,
        totalStock,
        reorder,
        allowNegative: Boolean(m.negativeStockAllowed ?? m.allowNegative),
        negativeStockAllowed: Boolean(m.negativeStockAllowed ?? m.allowNegative),
        barcode: m.barcode || "",
        barcodeOption: m.barcodeOption || "auto",
        uom: m.uom && m.uom !== "—" ? m.uom : m.unit && m.unit !== "—" ? m.unit : (units?.find((u) => u.id === m.unitId)?.name || "PCS"),
        unitId: m.unitId || "",
        tax: m.tax || "—",
        taxId: m.taxId || "",
        taxRate: Number(m.taxRate || 0),
        hsn: m.hsn || "",
        category: m.category || m.categoryName || "—",
        categoryId: m.categoryId || "",
        brand: m.brand || m.brandName || "—",
        brandId: m.brandId || "",
        image: m.image || r.images?.[0] || "",
        description: r.description || m.description || "",
        specs: m.specs || [],
        renewalMonths: m.renewalMonths || "",
        renewalType: m.renewalType || "",
        status,
        color: colorName || colorHex || "—",
        colorName: colorName || "—",
        colorHex: colorHex || (colorName.startsWith("#") ? colorName : ""),
        colorId: colorId || "",
        colorCode: colorCode || "",
        isDefault: Boolean(r.isDefault),
        createdAt: r.createdAt || "",
        updatedAt: r.updatedAt || "",
      };
    });
  }, [spareRows, units]);

  const pricingList = useMemo(() => {
    if (!pricingRows || pricingRows.length === 0) return [];
    return pricingRows.map((r) => {
      const m = r.meta || {};
      const code = formatCatalogCode("pricing", r.code || m.code, r.id);
      const effectivePrice = Number(m.price || m.labor || 0);
      return {
        id: r.id,
        code,
        name: r.name,
        category: m.category || "General",
        labor: effectivePrice,
        price: effectivePrice,
        visit: Number(m.visit || 0),
        gst: Number(m.gst || m.taxRate || 18),
        color: r.color || m.color || "#3B82F6",
        description: r.description || m.description || "",
        status: r.status || "Active",
        order: Number(r.order || 10),
        displayOrder: Number(r.order || 10),
        isDefault: Boolean(r.isDefault),
        createdAt: r.createdAt || "",
        updatedAt: r.updatedAt || "",
      };
    });
  }, [pricingRows]);

  const categoryOptions = useMemo(() => {
    const list = categories && categories.length > 0 ? categories.map((c) => c.name) : [];
    const set = new Set<string>(list);
    products.forEach((p) => {
      if (p.category && p.category !== "—") set.add(p.category);
    });
    spareParts.forEach((s) => {
      if (s.category && s.category !== "—") set.add(s.category);
    });
    return Array.from(set).filter(Boolean);
  }, [categories, products, spareParts]);

  const brandOptions = useMemo(() => {
    const list = brands && brands.length > 0 ? brands.map((b) => b.name) : [];
    const set = new Set<string>(list);
    products.forEach((p) => {
      if (p.brand && p.brand !== "—") set.add(p.brand);
    });
    spareParts.forEach((s) => {
      if (s.brand && s.brand !== "—") set.add(s.brand);
    });
    return Array.from(set).filter(Boolean);
  }, [brands, products, spareParts]);

  // Unified Form Sheet states (matching Masters UI)
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState<"product" | "spare" | "pricing">("product");
  const [formItem, setFormItem] = useState<CatalogItem | null>(null);

  // Unified View Sheet states (matching Masters UI)
  const [viewOpen, setViewOpen] = useState(false);
  const [viewType, setViewType] = useState<"product" | "spare" | "pricing">("product");
  const [viewItem, setViewItem] = useState<CatalogItem | null>(null);

  const [productView, setProductView] = useState<"table" | "card">("table");
  const [productBulkUploadOpen, setProductBulkUploadOpen] = useState(false);
  const [spareBulkUploadOpen, setSpareBulkUploadOpen] = useState(false);
  const [pricingBulkUploadOpen, setPricingBulkUploadOpen] = useState(false);
  const { isBatchMode } = useInventorySettings();
  const [batchSummary, setBatchSummary] = useState<BatchSummaryDto | null>(null);

  useEffect(() => {
    if (!isBatchMode) {
      setBatchSummary(null);
      return;
    }
    let active = true;
    inventorySettingsService
      .getBatchSummary()
      .then((s) => {
        if (active) setBatchSummary(s);
      })
      .catch(() => {
        if (active) setBatchSummary(null);
      });
    return () => {
      active = false;
    };
  }, [isBatchMode]);
  const [spareView, setSpareView] = useState<"table" | "card">("table");
  const [pricingView, setPricingView] = useState<"table" | "card">("table");
  
  const initialSearchParam =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("search") ?? "" : "";
  const [productQuery, setProductQuery] = useState(() =>
    initialTabParam === "spare" || initialTabParam === "spares" ? "" : initialSearchParam,
  );
  const [spareQuery, setSpareQuery] = useState(() =>
    initialTabParam === "spare" || initialTabParam === "spares" ? initialSearchParam : "",
  );

  useEffect(() => {
    const params = new URLSearchParams(routerSearchStr);
    const tabParam = params.get("tab");
    const searchParam = params.get("search");
    if (tabParam === "spares" || tabParam === "spare") {
      setActiveTab("spare");
      if (searchParam !== null) setSpareQuery(searchParam);
    } else if (tabParam === "products") {
      setActiveTab("products");
      if (searchParam !== null) setProductQuery(searchParam);
    } else if (tabParam === "pricing" || tabParam === "exchange") {
      setActiveTab(tabParam);
    } else if (searchParam !== null) {
      setProductQuery(searchParam);
    }
  }, [routerSearchStr]);
  const [serviceQuery, setServiceQuery] = useState("");
  
  // Search Filters
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBrand, setSelectedBrand] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const activeFilterCount =
    (selectedCategory !== "All" ? 1 : 0) +
    (selectedBrand !== "All" ? 1 : 0) +
    (selectedStatus !== "All" ? 1 : 0);

  const handleResetFilters = () => {
    setSelectedCategory("All");
    setSelectedBrand("All");
    setSelectedStatus("All");
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (selectedCategory !== "All") {
      chips.push({
        id: "selectedCategory",
        label: "Category",
        value: selectedCategory,
        onRemove: () => setSelectedCategory("All"),
      });
    }
    if (selectedBrand !== "All") {
      chips.push({
        id: "selectedBrand",
        label: "Brand",
        value: selectedBrand,
        onRemove: () => setSelectedBrand("All"),
      });
    }
    if (selectedStatus !== "All") {
      chips.push({
        id: "selectedStatus",
        label: "Status",
        value: selectedStatus,
        onRemove: () => setSelectedStatus("All"),
      });
    }
    return chips;
  }, [selectedCategory, selectedBrand, selectedStatus]);

  const filteredProducts = useMemo(() => {
    let result = products;
    if (productQuery.trim()) {
      const q = productQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      );
    }
    if (selectedCategory !== "All") {
      result = result.filter((p) => p.category === selectedCategory);
    }
    if (selectedBrand !== "All") {
      result = result.filter((p) => p.brand === selectedBrand);
    }
    if (selectedStatus !== "All") {
      result = result.filter((p) => p.status === selectedStatus);
    }
    return result;
  }, [products, productQuery, selectedCategory, selectedBrand, selectedStatus]);

  const filteredSpares = useMemo(() => {
    let result = spareParts;
    if (spareQuery.trim()) {
      const q = spareQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.sku.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.parentProduct.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.brand.toLowerCase().includes(q)
      );
    }
    if (selectedCategory !== "All") {
      result = result.filter((s) => s.category === selectedCategory);
    }
    if (selectedBrand !== "All") {
      result = result.filter((s) => s.brand === selectedBrand);
    }
    if (selectedStatus !== "All") {
      result = result.filter((s) => s.status === selectedStatus);
    }
    return result;
  }, [spareParts, spareQuery, selectedCategory, selectedBrand, selectedStatus]);

  const [sparePage, setSparePage] = useState(1);
  const [sparePageSize, setSparePageSize] = useState(25);

  useEffect(() => {
    setSparePage(1);
  }, [filteredSpares.length]);

  const totalSparePages = Math.ceil(filteredSpares.length / sparePageSize) || 1;
  const spareActivePage = Math.min(sparePage, totalSparePages);
  const spareStartIndex = (spareActivePage - 1) * sparePageSize;
  const spareEndIndex = Math.min(spareStartIndex + sparePageSize, filteredSpares.length);
  const paginatedSpares = useMemo(() => {
    return filteredSpares.slice(spareStartIndex, spareEndIndex);
  }, [filteredSpares, spareStartIndex, spareEndIndex]);

  const filteredServices = useMemo(() => {
    let result = pricingList;
    if (serviceQuery.trim()) {
      const q = serviceQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      );
    }
    return result;
  }, [pricingList, serviceQuery]);

  // Spare parts columns matching Masters view
  const spareColumns: Column<CatalogSpareItem>[] = useMemo(
    () => [
      {
        key: "code",
        header: "Code",
        cell: (r) => <span className="font-mono text-xs font-semibold text-foreground">{r.code}</span>,
      },
      {
        key: "name",
        header: "Spare Part",
        cell: (r) => (
          <div className="flex items-center gap-2.5">
            <ProductThumb color={r.color} name={r.name} image={r.image} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-medium truncate text-foreground group-hover:text-primary transition-colors">{r.name}</span>
                {r.isDefault && <Badge variant="secondary" className="h-4 px-1 text-[9px] font-bold">DEFAULT</Badge>}
              </div>
              {(r.sku && r.sku !== "—") || (r.brand && r.brand !== "—") ? (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  {r.sku && r.sku !== "—" && <span className="font-mono">{r.sku}</span>}
                  {r.sku && r.sku !== "—" && r.brand && r.brand !== "—" && <span>·</span>}
                  {r.brand && r.brand !== "—" && <span className="font-medium">{r.brand}</span>}
                </div>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "category",
        header: "Category",
        cell: (r) => <span className="font-medium text-foreground">{r.category || "—"}</span>,
      },
      {
        key: "stock",
        header: "Stock (Store / Field)",
        align: "right",
        sortable: true,
        cell: (r) => (
          <div className="text-right tabular-nums space-y-0.5">
            <div>
              <span
                className={cn(
                  "font-semibold text-xs",
                  Number(r.stock) === 0 || r.status === "Out of Stock"
                    ? "text-destructive"
                    : Number(r.stock) <= Number(r.reorder) || r.status === "Low Stock"
                    ? "text-warning"
                    : "text-foreground"
                )}
                title={`Store Stock: ${r.stock} ${r.uom || ""}`}
              >
                {r.stock ?? "—"} {r.uom && r.uom !== "—" ? r.uom : ""} (Store)
              </span>
            </div>
            {Number(r.fieldStock) > 0 ? (
              <div className="flex items-center justify-end gap-1 text-[10px]">
                <span className="text-primary font-medium" title="Stock held across field agents' trunks">
                  +{r.fieldStock} in Field
                </span>
                <span className="text-muted-foreground">
                  ({(r.totalStock ?? (r.stock + (r.fieldStock || 0)))} Total)
                </span>
              </div>
            ) : null}
          </div>
        ),
      },
      {
        key: "price",
        header: "MRP / Sell",
        align: "right",
        cell: (r) => (
          <div className="text-right tabular-nums text-sm">
            <div>
              {r.price > 0 ? `₹${Number(r.price).toLocaleString("en-IN")}` : "—"}
            </div>
            {r.mrp > 0 && r.mrp > r.price ? (
              <div className="text-xs text-muted-foreground line-through">
                ₹{Number(r.mrp).toLocaleString("en-IN")}
              </div>
            ) : null}
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        cell: (r) => <StatusBadge tone={stockTone(r.status)}>{r.status}</StatusBadge>,
      },
    ],
    []
  );

  /**
   * Links uploaded images to the saved product (order = display order, first
   * is primary). Skipped when nothing changed. A failure here keeps the
   * product saved and tells the user the images were not linked.
   */
  const syncProductMedia = async (
    productId: string | undefined,
    next: MediaAsset[],
    previous: MediaAsset[]
  ) => {
    const nextIds = next.map((m) => m.mediaId);
    const prevIds = previous.map((m) => m.mediaId);
    const unchanged = nextIds.length === prevIds.length && nextIds.every((id, i) => id === prevIds[i]);
    if (unchanged) return;
    if (!productId) {
      if (nextIds.length > 0) {
        toast.error("Product images could not be saved because the product was not saved to the server.");
      }
      return;
    }
    try {
      await mediaService.attach("product", productId, nextIds);
      refreshProducts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      refreshProducts();
      toast.error(`Product saved, but images could not be updated: ${msg}`);
    }
  };

  // Save handler for all types (Add and Edit via live API)
  const handleSaveItem = async (type: "product" | "spare" | "pricing", updated: CatalogFormData) => {
    if (type === "product") {
      let newStatus = "In Stock";
      const stockVal = Number(updated.stock || 0);
      const reorderVal = Number(updated.reorder || updated.reorderLevel || 0);

      if (stockVal <= 0) {
        newStatus = "Out of Stock";
      } else if (reorderVal > 0 && stockVal <= reorderVal) {
        newStatus = "Low Stock";
      }

      const rowPayload: Partial<MasterRow> = {
        name: updated.name,
        code: updated.sku || updated.code || updated.id || "",
        description: updated.description || "",
        status: updated.status === "Inactive" ? "Inactive" : "Active",
        color: updated.colorHex || updated.color || "",
        meta: {
          ...updated,
          status: newStatus,
          color: updated.color || "",
          colorName: updated.colorName || updated.color || "",
          colorHex: updated.colorHex || "",
          colorId: updated.colorId || "",
          colorCode: updated.colorCode || "",
          sku: updated.sku || "",
          brandId: updated.brandId || "",
          brand: updated.brand || "",
          categoryId: updated.categoryId || "",
          category: updated.category || "",
          mrp: Number(updated.mrp || 0),
          price: Number(updated.price || 0),
          sellPrice: Number(updated.price || 0),
          cost:
            !hasPermission("inventory:view_cost") && formItem?.id
              ? Number("cost" in formItem ? formItem.cost : 0)
              : Number(updated.cost || 0),
          taxId: updated.taxId || "",
          tax: updated.tax || "",
          taxRate: Number(updated.taxRate || 0),
          unitId: updated.unitId || "",
          uom: updated.uom || "",
          hsn: updated.hsn || "",
          warranty: updated.warranty || "",
          warrantyId: updated.warrantyId || "",
          warrantyMonths: Number(updated.warrantyMonths || 0),
          installationRequired: updated.installationRequired !== false,
          serviceRequired: updated.serviceRequired !== false,
          warrantyTypeId: updated.warrantyTypeId || "",
          warrantyType: updated.warrantyType || "",
          stock: stockVal,
          reorderLevel: reorderVal,
          reorder: reorderVal,
          allowNegative: Boolean(updated.allowNegative ?? updated.negativeStockAllowed),
          negativeStockAllowed: Boolean(updated.allowNegative ?? updated.negativeStockAllowed),
          barcode: updated.barcode || "",
          barcodeOption: updated.barcodeOption || "auto",
          specs: updated.specs || [],
          spares: updated.spares || [],
          image: updated.media?.[0]?.url || "",
          images: (updated.media || []).map((m) => m.url),
          referralCommissionEnabled: Boolean(updated.referralCommissionEnabled),
          referralRewardType: updated.referralRewardType || "",
          referralRewardValue: Number(updated.referralRewardValue || 0),
        },
      };

      const savedRow = formItem?.id
        ? await updateProduct(formItem.id, rowPayload)
        : await createProduct(rowPayload);

      await syncProductMedia(
        savedRow?.id,
        updated.media || [],
        (formItem as { media?: MediaAsset[] } | null)?.media || []
      );
    } else if (type === "spare") {
      let newStatus = "In Stock";
      const stockVal = Number(updated.stock || 0);
      const reorderVal = Number(updated.reorder || updated.reorderLevel || 0);

      if (stockVal <= 0) {
        newStatus = "Out of Stock";
      } else if (reorderVal > 0 && stockVal <= reorderVal) {
        newStatus = "Low Stock";
      }

      const rowPayload: Partial<MasterRow> = {
        name: updated.name,
        code: updated.sku || updated.code || updated.id || "",
        description: updated.description || "",
        status: updated.status === "Inactive" ? "Inactive" : "Active",
        color: updated.colorHex || updated.color || "",
        meta: {
          ...updated,
          status: newStatus,
          color: updated.color || "",
          colorName: updated.colorName || updated.color || "",
          colorHex: updated.colorHex || "",
          colorId: updated.colorId || "",
          colorCode: updated.colorCode || "",
          sku: updated.sku || "",
          brandId: updated.brandId || "",
          brand: updated.brand || "",
          categoryId: updated.categoryId || "",
          category: updated.category || "",
          categoryName: updated.category || "",
          parentProduct: updated.parentProduct || "",
          productName: updated.parentProduct || "",
          productId: updated.productId || "",
          mrp: Number(updated.mrp || 0),
          price: Number(updated.price || 0),
          sellPrice: Number(updated.price || 0),
          cost:
            !hasPermission("inventory:view_cost") && formItem?.id
              ? Number("cost" in formItem ? formItem.cost : 0)
              : Number(updated.cost || 0),
          taxId: updated.taxId || "",
          tax: updated.tax || "",
          taxRate: Number(updated.taxRate || 0),
          unitId: updated.unitId || "",
          uom: updated.uom || "",
          hsn: updated.hsn || "",
          stock: stockVal,
          reorderLevel: reorderVal,
          reorder: reorderVal,
          allowNegative: Boolean(updated.allowNegative ?? updated.negativeStockAllowed),
          negativeStockAllowed: Boolean(updated.allowNegative ?? updated.negativeStockAllowed),
          barcode: updated.barcode || "",
          barcodeOption: updated.barcodeOption || "auto",
          specs: updated.specs || [],
          image: updated.image || "",
          renewalMonths: Number(updated.renewalMonths || 0),
          renewalType: updated.renewalType || "",
        },
      };

      if (formItem?.id) {
        await updateSpare(formItem.id, rowPayload);
      } else {
        await createSpare(rowPayload);
      }
    } else if (type === "pricing") {
      const displayOrder = Number(updated.order || updated.displayOrder || 10);
      const effectivePrice = Number(updated.price || updated.labor || 0);

      const rowPayload: Partial<MasterRow> = {
        name: updated.name,
        code: updated.code || updated.id || "",
        description: updated.description || "",
        order: displayOrder,
        status: updated.status === "Inactive" ? "Inactive" : "Active",
        color: updated.color || "#3B82F6",
        meta: {
          ...updated,
          order: displayOrder,
          displayOrder,
          category: updated.category || "General",
          labor: effectivePrice,
          visit: Number(updated.visit || 0),
          gst: Number(updated.gst || 18),
          price: effectivePrice,
        },
      };

      if (formItem?.id) {
        await updatePricing(formItem.id, rowPayload);
      } else {
        await createPricing(rowPayload);
      }
    }

    if (viewItem && updated.id && viewItem.id === updated.id) {
      setViewItem({ ...viewItem, ...updated } as CatalogItem);
    }
    setFormOpen(false);
    setFormItem(null);
  };

  // Duplicate handler via live API
  const handleDuplicateItem = async (type: "product" | "spare" | "pricing", item: CatalogItem) => {
    if (type === "product") {
      const prod = item as CatalogProductItem;
      const duplicatedName = `${prod.name} (Copy)`;
      const duplicatedSku = prod.sku && prod.sku !== "—" ? `${prod.sku}-copy` : "";
      await createProduct({
        name: duplicatedName,
        code: duplicatedSku,
        description: prod.description || "",
        status: prod.status === "Inactive" ? "Inactive" : "Active",
        color: prod.colorHex || prod.color || "",
        meta: {
          ...prod,
          name: duplicatedName,
          sku: duplicatedSku,
          color: prod.color || "",
          colorName: prod.colorName || prod.color || "",
          colorHex: prod.colorHex || "",
          colorId: prod.colorId || "",
          colorCode: prod.colorCode || "",
        },
      });
    } else if (type === "spare") {
      const spare = item as CatalogSpareItem;
      const duplicatedName = `${spare.name} (Copy)`;
      const duplicatedSku = spare.sku && spare.sku !== "—" ? `${spare.sku}-copy` : "";
      await createSpare({
        name: duplicatedName,
        code: duplicatedSku,
        description: spare.description || "",
        status: spare.status === "Inactive" ? "Inactive" : "Active",
        color: spare.colorHex || spare.color || "",
        meta: {
          ...spare,
          name: duplicatedName,
          sku: duplicatedSku,
          color: spare.color || "",
          colorName: spare.colorName || spare.color || "",
          colorHex: spare.colorHex || "",
          colorId: spare.colorId || "",
          colorCode: spare.colorCode || "",
        },
      });
    } else if (type === "pricing") {
      const pricing = item as CatalogPricingItem;
      const duplicatedName = `${pricing.name} (Copy)`;
      await createPricing({
        name: duplicatedName,
        description: pricing.description || "",
        status: pricing.status === "Inactive" ? "Inactive" : "Active",
        color: pricing.color || "#3B82F6",
        meta: {
          ...pricing,
          name: duplicatedName,
          labor: pricing.labor,
          visit: pricing.visit,
          gst: pricing.gst,
          price: Number(pricing.labor) || 0,
        },
      });
    }
  };

  const [overview, setOverview] = useState<{
    totalSkus: number;
    inventoryValue: number;
    lowStockCount: number;
    inStockCount: number;
  } | null>(null);

  const fetchOverview = useCallback(async () => {
    type InventoryOverviewPayload = {
      totalSkus: number;
      inventoryValue: number;
      lowStockCount: number;
      inStockCount: number;
    };
    try {
      const res = await apiClient.get<InventoryOverviewPayload | { data?: InventoryOverviewPayload | null }>(
        "/api/inventory/overview"
      );
      const data = unwrapApiData(res);
      setOverview({
        totalSkus: Number(data?.totalSkus ?? 0),
        inventoryValue: Number(data?.inventoryValue ?? 0),
        lowStockCount: Number(data?.lowStockCount ?? 0),
        inStockCount: Number(data?.inStockCount ?? 0),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[InventoryPage] Failed to load inventory overview:", msg);
    }
  }, []);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview, products.length, spareParts.length]);

  const totalSkus = (overview ? overview.totalSkus : products.length + spareParts.length).toLocaleString();
  const totalInventoryValue = useMemo(() => {
    const total =
      overview !== null
        ? overview.inventoryValue
        : products.reduce((sum, p) => sum + Number(p.cost || p.price || 0) * Number(p.stock || 0), 0) +
          spareParts.reduce((sum, s) => sum + Number(s.cost || s.price || 0) * Number(s.stock || 0), 0);
    if (total >= 10000000) return `₹${(total / 10000000).toFixed(1)} Cr`;
    if (total >= 100000) return `₹${(total / 100000).toFixed(1)} L`;
    return `₹${total.toLocaleString("en-IN")}`;
  }, [overview, products, spareParts]);

  const lowStockCount = useMemo(() => {
    if (overview !== null) return String(overview.lowStockCount);
    const prodLow = products.filter(p => p.status === "Low Stock").length;
    const spareLow = spareParts.filter(s => s.status === "Low Stock").length;
    return (prodLow + spareLow).toString();
  }, [overview, products, spareParts]);

  const inStockCount = useMemo(() => {
    if (overview !== null) return String(overview.inStockCount);
    const prodIn = products.filter(p => p.status === "In Stock").length;
    const spareIn = spareParts.filter(s => s.status === "In Stock").length;
    return (prodIn + spareIn).toString();
  }, [overview, products, spareParts]);

  return (
    <AppShell
      title="Inventory"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void fetchOverview();
              if (activeTab === "products") refreshProducts();
              else if (activeTab === "spare") refreshSpares();
              else if (activeTab === "pricing") refreshPricing();
            }}
            disabled={isTabLoading}
            className="h-8 gap-1.5"
            title="Refresh live data"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isTabLoading && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          {activeTab === "products" && hasPermission("inventory:create") && (
            <Button size="sm" onClick={() => { setFormType("product"); setFormItem(null); setFormOpen(true); }} className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              New Products
            </Button>
          )}
          {activeTab === "spare" && hasPermission("inventory:create") && (
            <Button size="sm" onClick={() => { setFormType("spare"); setFormItem(null); setFormOpen(true); }} className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              New Spare Parts
            </Button>
          )}
          {activeTab === "pricing" && hasPermission("inventory:create") && (
            <Button size="sm" onClick={() => { setFormType("pricing"); setFormItem(null); setFormOpen(true); }} className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Add New Service Pricing
            </Button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total SKUs"
          value={totalSkus}
          hint="Products + parts"
          icon={Package}
          tone="primary"
        />
        <StatCard
          label="Inventory Value"
          value={hasPermission("inventory:view_cost") ? totalInventoryValue : "Restricted"}
          hint={hasPermission("inventory:view_cost") ? "At cost" : "Requires cost price access"}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          label="Low Stock"
          value={lowStockCount}
          hint="Reorder needed"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard label="In Stock" value={inStockCount} hint="Available items" icon={Layers} tone="info" />
      </div>

      {isBatchMode && batchSummary && (batchSummary.expiringSoonBatches > 0 || batchSummary.expiredBatches > 0) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              Batch Expiry Alerts: <strong>{batchSummary.expiredBatches}</strong> expired batch(es) ({batchSummary.expiredQty} qty)
              {" · "}
              <strong>{batchSummary.expiringSoonBatches}</strong> expiring within {batchSummary.expiryAlertDays} days ({batchSummary.expiringSoonQty} qty).
            </span>
          </div>
          <a href="/masters?tab=batch-mgmt" className="font-bold underline hover:opacity-80">
            Manage Batches
          </a>
        </div>
      )}

      <div className="mt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full shrink-0">
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="spare">Spare Parts</TabsTrigger>
            <TabsTrigger value="pricing">Service & Pricing</TabsTrigger>
            <TabsTrigger value="exchange">Exchange Products</TabsTrigger>
          </TabsList>
          
          <TabsContent value="products" className="mt-3 space-y-3">
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-xs shrink-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search products by name, SKU..."
                    className="h-10 rounded-full border-border/70 pl-9 text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <FilterToggleButton
                    isOpen={showFilters}
                    onToggle={() => setShowFilters(!showFilters)}
                    activeCount={activeFilterCount}
                  />

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-3 flex items-center gap-1.5 cursor-pointer font-bold shrink-0 bg-background hover:bg-accent"
                        title="More Actions"
                      >
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs">More</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52 bg-card border-border shadow-md">
                      <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
                        Product Actions
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {hasPermission("inventory:create") && (
                        <DropdownMenuItem
                          onClick={() => setProductBulkUploadOpen(true)}
                          className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                        >
                          <Upload className="h-4 w-4 text-primary" />
                          <span>Bulk Upload</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={downloadProductBulkTemplate}
                        className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                        <span>Download Template</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => void downloadProductMasterReference()}
                        className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                      >
                        <Download className="h-4 w-4 text-muted-foreground" />
                        <span>Download Master Values</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <div className="flex items-center gap-0.5 rounded-lg border bg-muted/45 p-0.5 shrink-0">
                    <Button
                      variant={productView === "table" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 cursor-pointer p-0"
                      onClick={() => setProductView("table")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={productView === "card" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 cursor-pointer p-0"
                      onClick={() => setProductView("card")}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <FilterExpandablePanel
                isOpen={showFilters}
                activeCount={activeFilterCount}
                cols={3}
                onReset={handleResetFilters}
              >
                <FilterField label="Category">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="h-9 w-full bg-background text-xs">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Categories</SelectItem>
                      {categoryOptions.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label="Brand">
                  <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                    <SelectTrigger className="h-9 w-full bg-background text-xs">
                      <SelectValue placeholder="Brand" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Brands</SelectItem>
                      {brandOptions.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label="Stock Status">
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="h-9 w-full bg-background text-xs">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Statuses</SelectItem>
                      <SelectItem value="In Stock">In Stock</SelectItem>
                      <SelectItem value="Low Stock">Low Stock</SelectItem>
                      <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
              </FilterExpandablePanel>
            </div>

            <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

            {productView === "table" ? (
              <DataTable
                rows={filteredProducts}
                onRowClick={(p) => { setViewType("product"); setViewItem(p); setViewOpen(true); }}
                onView={(p) => { setViewType("product"); setViewItem(p); setViewOpen(true); }}
                onEdit={hasPermission("inventory:edit") ? (p) => { setFormType("product"); setFormItem(p); setFormOpen(true); } : undefined}
                onDuplicate={hasPermission("inventory:create") ? (p) => handleDuplicateItem("product", p) : undefined}
                onDelete={hasPermission("inventory:edit") ? (p) => deleteProduct(p.id, p.name) : undefined}
                hideCheckbox={true}
                showSlNo={true}
                empty={
                  productsLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs">Loading products...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Package className="h-8 w-8 text-muted-foreground/40" />
                      <span className="text-xs font-medium">No products found</span>
                    </div>
                  )
                }
                columns={[
                  {
                    key: "code",
                    header: "Code",
                    cell: (r) => <span className="font-mono text-xs font-semibold text-foreground">{r.code}</span>,
                  },
                  {
                    key: "name",
                    header: "Product",
                    cell: (r) => (
                      <div className="flex items-center gap-3">
                        <ProductThumb color={r.color} name={r.name} image={r.image} className="h-10 w-10" />
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-foreground group-hover:text-primary transition-colors">
                            <span>{r.name}</span>
                            {r.isDefault && <Badge variant="secondary" className="h-4 px-1 text-[9px] font-bold">DEFAULT</Badge>}
                          </div>
                          {(r.sku && r.sku !== "—") || (r.brand && r.brand !== "—") ? (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              {r.sku && r.sku !== "—" && <span className="font-mono">{r.sku}</span>}
                              {r.sku && r.sku !== "—" && r.brand && r.brand !== "—" && <span>·</span>}
                              {r.brand && r.brand !== "—" && <span className="font-medium">{r.brand}</span>}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "category",
                    header: "Category",
                    cell: (r) => <span className="font-medium text-foreground">{r.category || "—"}</span>,
                  },
                  {
                    key: "stock",
                    header: "Stock",
                    align: "right",
                    sortable: true,
                    cell: (r) => (
                      <div className="text-right tabular-nums">
                        <span
                          className={cn(
                            "font-semibold",
                            Number(r.stock) === 0 || r.status === "Out of Stock"
                              ? "text-destructive"
                              : Number(r.stock) <= Number(r.reorder) || r.status === "Low Stock"
                              ? "text-warning"
                              : "text-foreground"
                          )}
                        >
                          {r.stock} {r.uom && r.uom !== "—" ? r.uom : ""}
                        </span>
                      </div>
                    ),
                  },
                  {
                    key: "price",
                    header: "MRP / Sell",
                    align: "right",
                    cell: (r) => (
                      <div className="text-right">
                        <div className="font-bold text-primary">
                          {r.price > 0
                            ? `₹${Number(r.price).toLocaleString("en-IN")}`
                            : "—"}
                        </div>
                        {r.mrp > 0 && r.mrp !== r.price ? (
                          <div className="text-xs text-muted-foreground line-through">
                            ₹{Number(r.mrp).toLocaleString("en-IN")}
                          </div>
                        ) : null}
                      </div>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    cell: (r) => <StatusBadge tone={stockTone(r.status)}>{r.status}</StatusBadge>,
                  },
                ]}
              />
            ) : productsLoading && filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs">Loading products...</span>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Package className="h-8 w-8 text-muted-foreground/40" />
                <span className="text-xs font-medium">No products found</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((p) => (
                  <Card 
                    key={p.id} 
                    className="overflow-hidden border-border/70 hover:border-primary/50 transition-all duration-300 hover:shadow-lg cursor-pointer flex flex-col group bg-card"
                    onClick={() => { setViewType("product"); setViewItem(p); setViewOpen(true); }}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-muted">
                      {p.image ? (
                        <img 
                          src={p.image} 
                          alt={p.name} 
                          loading="lazy"
                          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <ProductThumb name={p.name} large className="h-full w-full rounded-none border-0" />
                      )}
                      <div className="absolute top-2 right-2">
                        <StatusBadge tone={stockTone(p.status)}>{p.status}</StatusBadge>
                      </div>
                    </div>
                    <CardContent className="p-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold text-primary uppercase tracking-wider">{p.brand}</div>
                        <h3 className="font-bold text-sm leading-tight text-foreground line-clamp-1 group-hover:text-primary transition-colors">{p.name}</h3>
                        <div className="text-xs text-muted-foreground font-mono">
                          <span className="font-semibold text-foreground/80">{p.code}</span>
                          {p.sku && p.sku !== "—" ? ` · SKU: ${p.sku}` : ""}
                          {p.category ? ` · ${p.category}` : ""}
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t flex items-end justify-between">
                        <div>
                          <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Stock</div>
                          <div className="text-sm font-bold text-foreground">{p.stock} {p.uom}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">MRP / Sell</div>
                          <div className="text-sm font-bold text-primary">₹{p.price.toLocaleString("en-IN")}</div>
                          {p.mrp && p.mrp > p.price ? (
                            <div className="text-[10px] text-muted-foreground line-through">₹{p.mrp.toLocaleString("en-IN")}</div>
                          ) : null}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="spare" className="mt-3 space-y-3">
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-xs shrink-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={spareQuery}
                    onChange={(e) => setSpareQuery(e.target.value)}
                    placeholder="Search spare parts by name, SKU..."
                    className="h-10 rounded-full border-border/70 pl-9 text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <FilterToggleButton
                    isOpen={showFilters}
                    onToggle={() => setShowFilters(!showFilters)}
                    activeCount={activeFilterCount}
                  />

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-3 flex items-center gap-1.5 cursor-pointer font-bold shrink-0 bg-background hover:bg-accent"
                        title="More Actions"
                      >
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs">More</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52 bg-card border-border shadow-md">
                      <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
                        Spare Part Actions
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {hasPermission("inventory:create") && (
                        <DropdownMenuItem
                          onClick={() => setSpareBulkUploadOpen(true)}
                          className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                        >
                          <Upload className="h-4 w-4 text-primary" />
                          <span>Bulk Upload</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={downloadSpareBulkTemplate}
                        className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                        <span>Download Template</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => void downloadSpareMasterReference()}
                        className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                      >
                        <Download className="h-4 w-4 text-muted-foreground" />
                        <span>Download Master Values</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <div className="flex items-center gap-0.5 rounded-lg border bg-muted/45 p-0.5 shrink-0">
                    <Button
                      variant={spareView === "table" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 cursor-pointer p-0"
                      onClick={() => setSpareView("table")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={spareView === "card" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 cursor-pointer p-0"
                      onClick={() => setSpareView("card")}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <FilterExpandablePanel
                isOpen={showFilters}
                activeCount={activeFilterCount}
                cols={3}
                onReset={handleResetFilters}
              >
                <FilterField label="Category">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="h-9 w-full bg-background text-xs">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Categories</SelectItem>
                      {categoryOptions.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label="Brand">
                  <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                    <SelectTrigger className="h-9 w-full bg-background text-xs">
                      <SelectValue placeholder="Brand" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Brands</SelectItem>
                      {brandOptions.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label="Stock Status">
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="h-9 w-full bg-background text-xs">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Statuses</SelectItem>
                      <SelectItem value="In Stock">In Stock</SelectItem>
                      <SelectItem value="Low Stock">Low Stock</SelectItem>
                      <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
              </FilterExpandablePanel>
            </div>

            <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

            {spareView === "table" ? (
              <DataTable
                rows={filteredSpares}
                columns={spareColumns}
                defaultPageSize={25}
                hideCheckbox={true}
                showSlNo={true}
                onRowClick={(s) => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                onView={(s) => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                empty={
                  sparesLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs font-medium">Loading spare parts...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Package className="h-8 w-8 text-muted-foreground/40" />
                      <span className="text-xs font-medium">No spare parts found</span>
                    </div>
                  )
                }
              />
            ) : sparesLoading && filteredSpares.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs font-medium">Loading spare parts...</span>
              </div>
            ) : filteredSpares.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Package className="h-8 w-8 text-muted-foreground/40" />
                <span className="text-xs font-medium">No spare parts found</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {paginatedSpares.map((s) => (
                    <Card 
                      key={s.id} 
                      className="group relative overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] transition hover:shadow-[var(--shadow-glow)] cursor-pointer bg-card"
                      onClick={() => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                    >
                      <div className="relative h-32 overflow-hidden bg-gradient-to-br from-muted to-muted/40">
                        <ProductThumb color={s.colorHex || s.color} name={s.name} image={s.image} large className="h-full w-full border-0 rounded-none bg-transparent" />
                        <div className="absolute right-2 top-2">
                          <StatusBadge tone={stockTone(s.status)}>
                            {s.status}
                          </StatusBadge>
                        </div>
                      </div>
                      <div className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {(s.colorHex || s.color) && (
                                <span
                                  className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/20 shrink-0"
                                  style={{ backgroundColor: s.colorHex || s.color }}
                                />
                              )}
                              <div className="font-semibold truncate text-foreground">{s.name}</div>
                              {s.isDefault && <Star className="h-3.5 w-3.5 fill-warning text-warning shrink-0" />}
                            </div>
                            {s.code && (
                              <div className="font-mono text-[11px] text-muted-foreground">{s.code}</div>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <MetaTile label="Parent" value={s.parentProduct || s.brand || "—"} />
                          <MetaTile label="MRP / Sell" value={formatMoney(s.price)} tone="primary" />
                          <MetaTile
                            label="Stock"
                            value={
                              s.fieldStock > 0
                                ? `${s.storeStock} (+${s.fieldStock} field)`
                                : `${s.stock ?? "—"} ${s.uom && s.uom !== "—" ? s.uom : ""}`.trim()
                            }
                            tone={Number(s.stock) <= Number(s.reorder) ? "warning" : "muted"}
                          />
                        </div>
                        <div className="flex items-center justify-between border-t pt-3" onClick={(e) => e.stopPropagation()}>
                          <div className="text-[11px] text-muted-foreground">Updated {s.updatedAt ? formatDisplayDate(s.updatedAt) : "Recently"}</div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1 px-2.5 text-xs text-primary font-medium hover:bg-primary/10 border-primary/20"
                            onClick={() => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>

                {filteredSpares.length > sparePageSize && (
                  <PaginationBar
                    totalItems={filteredSpares.length}
                    currentPage={spareActivePage}
                    pageSize={sparePageSize}
                    onPageChange={setSparePage}
                    onPageSizeChange={(val) => {
                      setSparePageSize(val);
                      setSparePage(1);
                    }}
                    className="rounded-xl border border-border/70 bg-card p-3 shadow-xs"
                  />
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pricing" className="mt-3 space-y-3">
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-xs shrink-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={serviceQuery}
                    onChange={(e) => setServiceQuery(e.target.value)}
                    placeholder="Search services by name, code..."
                    className="h-10 rounded-full border-border/70 pl-9 text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-3 flex items-center gap-1.5 cursor-pointer font-bold shrink-0 bg-background hover:bg-accent"
                        title="More Actions"
                      >
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs">More</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52 bg-card border-border shadow-md">
                      <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
                        Service &amp; Pricing Actions
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {hasPermission("inventory:create") && (
                        <DropdownMenuItem
                          onClick={() => setPricingBulkUploadOpen(true)}
                          className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                        >
                          <Upload className="h-4 w-4 text-primary" />
                          <span>Bulk Upload</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={downloadServicePricingBulkTemplate}
                        className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                        <span>Download Template</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <div className="flex items-center gap-0.5 rounded-lg border bg-muted/45 p-0.5 shrink-0">
                    <Button
                      variant={pricingView === "table" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 cursor-pointer p-0"
                      onClick={() => setPricingView("table")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={pricingView === "card" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 cursor-pointer p-0"
                      onClick={() => setPricingView("card")}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {pricingView === "table" ? (
              <DataTable
                rows={filteredServices}
                onRowClick={(svc) => { setViewType("pricing"); setViewItem(svc); setViewOpen(true); }}
                onView={(svc) => { setViewType("pricing"); setViewItem(svc); setViewOpen(true); }}
                onEdit={hasPermission("inventory:edit") ? (svc) => { setFormType("pricing"); setFormItem(svc); setFormOpen(true); } : undefined}
                onDuplicate={hasPermission("inventory:create") ? (svc) => handleDuplicateItem("pricing", svc) : undefined}
                onDelete={hasPermission("inventory:edit") ? (svc) => deletePricing(svc.id, svc.name) : undefined}
                hideCheckbox={true}
                showSlNo={true}
                empty={
                  pricingLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs">Loading services...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Wrench className="h-8 w-8 text-muted-foreground/40" />
                      <span className="text-xs font-medium">No services found</span>
                    </div>
                  )
                }
                columns={[
                  {
                    key: "code",
                    header: "Code",
                    cell: (r) => <span className="font-mono text-xs font-semibold text-foreground">{r.code}</span>,
                  },
                  {
                    key: "name",
                    header: "Service",
                    cell: (r) => (
                      <div className="flex items-center gap-2.5">
                        {r.color && (
                          <span className="h-3.5 w-3.5 shrink-0 rounded-full border shadow-sm" style={{ background: r.color }} />
                        )}
                        <div className="flex items-center gap-1.5 font-semibold text-foreground group-hover:text-primary transition-colors">
                          <span>{r.name}</span>
                          {r.isDefault && <Badge variant="secondary" className="h-4 px-1 text-[9px] font-bold">DEFAULT</Badge>}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "price",
                    header: "Service Price",
                    align: "right",
                    cell: (r) => (
                      <span className="font-bold text-primary">
                        ₹{Number(r.labor ?? r.price ?? 0).toLocaleString("en-IN")}
                      </span>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    cell: (r) => <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{r.status}</StatusBadge>,
                  },
                ]}
              />
            ) : pricingLoading && filteredServices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs font-medium">Loading services...</span>
              </div>
            ) : filteredServices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Wrench className="h-8 w-8 text-muted-foreground/40" />
                <span className="text-xs font-medium">No services found</span>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredServices.map((svc) => (
                  <Card
                    key={svc.id}
                    className="group relative overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] transition hover:shadow-[var(--shadow-glow)] cursor-pointer bg-card flex flex-col justify-between"
                    onClick={() => { setViewType("pricing"); setViewItem(svc); setViewOpen(true); }}
                  >
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white font-bold shadow-sm"
                            style={{ backgroundColor: svc.color || "#3B82F6" }}
                          >
                            <Wrench className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-bold text-sm leading-tight text-foreground truncate group-hover:text-primary transition-colors">
                                {svc.name}
                              </h3>
                              {svc.isDefault && (
                                <Star className="h-3.5 w-3.5 fill-warning text-warning shrink-0" />
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono mt-0.5">
                              {svc.code}
                            </div>
                          </div>
                        </div>
                        <StatusBadge tone={svc.status === "Active" ? "success" : "muted"}>
                          {svc.status || "Active"}
                        </StatusBadge>
                      </div>

                      {svc.category && svc.category !== "—" && (
                        <div className="text-xs text-muted-foreground">
                          Category: <span className="font-medium text-foreground">{svc.category}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-2 border-t bg-muted/20 px-4 py-3 flex items-center justify-between">
                      <div className="text-xs uppercase text-muted-foreground tracking-wider font-semibold">Service Price</div>
                      <div className="text-base font-bold text-primary">
                        ₹{Number(svc.labor ?? svc.price ?? 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Exchange Products Tab Content */}
          <TabsContent value="exchange" className="mt-3 space-y-3">
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-xs shrink-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={exchangeSearchQuery}
                    onChange={(e) => setExchangeSearchQuery(e.target.value)}
                    placeholder="Search by product, invoice, customer..."
                    className="h-10 rounded-full border-border/70 pl-9 text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground font-semibold">Status:</span>
                    <Select value={exchangeStatusFilter} onValueChange={setExchangeStatusFilter}>
                      <SelectTrigger className="w-[170px] h-9 text-xs font-semibold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">All Statuses</SelectItem>
                        <SelectItem value="Received">Received</SelectItem>
                        <SelectItem value="Inspection Pending">Inspection Pending</SelectItem>
                        <SelectItem value="Refurbished">Refurbished</SelectItem>
                        <SelectItem value="Scrapped">Scrapped</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadExchangeItems}
                    disabled={exchangeLoading}
                    className="h-9 gap-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <RotateCw className={cn("h-3.5 w-3.5", exchangeLoading && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
              </div>
            </div>

            {exchangeLoading && exchangeItems.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs font-semibold">Loading exchange inventory...</span>
              </div>
            ) : filteredExchangeItems.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground space-y-2 border rounded-xl bg-card">
                <ArrowLeftRight className="h-10 w-10 mx-auto text-muted-foreground/40 stroke-[1.5]" />
                <div className="font-semibold text-sm text-foreground">No Exchange Inventory Found</div>
                <p className="text-xs max-w-sm mx-auto">
                  {exchangeSearchQuery.trim() || exchangeStatusFilter !== "All"
                    ? "No exchange products match the active filters or search terms."
                    : "No trade-in products have been registered from customer purchases yet."}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 text-muted-foreground font-semibold border-b border-border/80 uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Photo</th>
                        <th className="py-3 px-4">Product Details</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Linked Invoice</th>
                        <th className="py-3 px-4">Trade-in Value</th>
                        <th className="py-3 px-4">Date Received</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {paginatedExchangeItems.map((ex) => {
                        const displayDate = ex.createdDate
                          ? formatDisplayDate(new Date(ex.createdDate * 1000).toISOString())
                          : "—";

                        const statusTone: StatusTone =
                          ex.status === "Received"
                            ? "info"
                            : ex.status === "Inspection Pending"
                              ? "warning"
                              : ex.status === "Refurbished"
                                ? "success"
                                : "muted";

                        return (
                          <tr key={ex.id || ex.exchangeTransactionId} className="hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-4">
                              {ex.exchangeImageUrl ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setViewExchangeImage({
                                      url: ex.exchangeImageUrl!,
                                      title: ex.exchangeProductName,
                                    })
                                  }
                                  className="h-10 w-10 rounded-lg border overflow-hidden shrink-0 bg-muted/30 cursor-pointer hover:opacity-80 transition-opacity block"
                                >
                                  <img
                                    src={ex.exchangeImageUrl}
                                    alt={ex.exchangeProductName}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              ) : (
                                <div className="h-10 w-10 rounded-lg border bg-muted/40 grid place-items-center shrink-0 text-muted-foreground/50">
                                  <ImageIcon className="h-5 w-5 stroke-[1.5]" />
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-foreground text-sm">{ex.exchangeProductName}</div>
                              {(ex.brand || ex.modelNumber || ex.serialNumber) && (
                                <div className="text-[11px] text-muted-foreground flex gap-1.5 flex-wrap mt-0.5">
                                  {ex.brand && <span>Brand: {ex.brand}</span>}
                                  {ex.modelNumber && <span>· Mod: {ex.modelNumber}</span>}
                                  {ex.serialNumber && <span className="font-mono">· S/N: {ex.serialNumber}</span>}
                                </div>
                              )}
                              {ex.notes && (
                                <div className="text-[10px] text-muted-foreground italic truncate max-w-xs mt-0.5">
                                  {ex.notes}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-foreground">{ex.customerName || "Customer"}</div>
                              {ex.customerPhone && (
                                <div className="text-[11px] text-muted-foreground font-mono">{ex.customerPhone}</div>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-primary">
                              {ex.invoiceNumber || "—"}
                            </td>
                            <td className="py-3 px-4 font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                              ₹ {Number(ex.offerPrice || 0).toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">{displayDate}</td>
                            <td className="py-3 px-4">
                              <StatusBadge tone={statusTone}>
                                {ex.status || "Received"}
                              </StatusBadge>
                            </td>
                            <td className="py-3 px-4 text-right">
                              {hasPermission("inventory:edit") && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenStatusDialog(ex)}
                                  className="h-7 text-xs font-semibold gap-1 cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Update
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={exchangePage}
                  pageSize={exchangePageSize}
                  totalItems={filteredExchangeItems.length}
                  onPageChange={setExchangePage}
                  onPageSizeChange={setExchangePageSize}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Master-Aligned Catalog Form Drawer (Add / Edit) */}
      <ProductBulkUploadDialog
        open={productBulkUploadOpen}
        onClose={() => setProductBulkUploadOpen(false)}
        onImported={refreshProducts}
      />

      <SparePartBulkUploadDialog
        open={spareBulkUploadOpen}
        onClose={() => setSpareBulkUploadOpen(false)}
        onImported={refreshSpares}
      />

      <ServicePricingBulkUploadDialog
        open={pricingBulkUploadOpen}
        onClose={() => setPricingBulkUploadOpen(false)}
        onImported={refreshPricing}
      />

      <CatalogFormDrawer
        open={formOpen}
        type={formType}
        item={formItem}
        showCostPrice={hasPermission("inventory:view_cost")}
        onClose={() => setFormOpen(false)}
        onSave={(updatedItem) => handleSaveItem(formType, updatedItem)}
      />

      {/* Master-Aligned Catalog View Detail Drawer */}
      <CatalogViewDrawer
        open={viewOpen}
        type={viewType}
        item={viewItem}
        showCostPrice={hasPermission("inventory:view_cost")}
        onClose={() => setViewOpen(false)}
        getAuditHistory={
          hasPermission("audit:view")
            ? viewType === "product"
              ? getProductAudit
              : viewType === "spare"
              ? getSpareAudit
              : getPricingAudit
            : undefined
        }
        onEdit={
          hasPermission("inventory:edit")
            ? (itemToEdit) => {
                setViewOpen(false);
                setFormType(viewType);
                setFormItem(itemToEdit as CatalogItem);
                setFormOpen(true);
              }
            : undefined
        }
        onDuplicate={
          hasPermission("inventory:create")
            ? (itemToDup) => {
                handleDuplicateItem(viewType, itemToDup as CatalogItem);
                setViewOpen(false);
              }
            : undefined
        }
        onAdjustStock={
          hasPermission("inventory:edit")
            ? (updatedItem) => {
                setViewItem((prev) => (prev ? { ...prev, stock: Number(updatedItem.stock ?? 0) } : null));
                if (viewType === "product") {
                  refreshProducts();
                } else if (viewType === "spare") {
                  refreshSpares();
                }
              }
            : undefined
        }
      />

      {/* Update Exchange Product Status Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Exchange Product Status</DialogTitle>
            <DialogDescription>
              {selectedExchangeItem?.exchangeProductName} (Invoice: {selectedExchangeItem?.invoiceNumber || "—"})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Status</label>
              <Select value={editStatus} onValueChange={(val) => setEditStatus(val as ExchangeStatus)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Received">Received</SelectItem>
                  <SelectItem value="Inspection Pending">Inspection Pending</SelectItem>
                  <SelectItem value="Refurbished">Refurbished</SelectItem>
                  <SelectItem value="Scrapped">Scrapped</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Inspection Notes / Internal Remarks</label>
              <Textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="e.g. Scratches on exterior, compressor running fine..."
                className="text-xs resize-none"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsStatusDialogOpen(false)}
              disabled={statusUpdating}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveStatus}
              disabled={statusUpdating}
              className="gap-1.5"
            >
              {statusUpdating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Exchange Photo Preview Dialog */}
      <Dialog open={!!viewExchangeImage} onOpenChange={(open) => !open && setViewExchangeImage(null)}>
        <DialogContent className="sm:max-w-lg p-3">
          <DialogHeader className="p-2 pb-0">
            <DialogTitle className="text-sm font-semibold truncate">
              {viewExchangeImage?.title || "Exchange Product Photo"}
            </DialogTitle>
          </DialogHeader>
          <div className="rounded-lg overflow-hidden border bg-muted/20 flex items-center justify-center max-h-[75vh]">
            {viewExchangeImage?.url && (
              <img
                src={viewExchangeImage.url}
                alt={viewExchangeImage.title}
                className="w-full h-auto object-contain max-h-[75vh]"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

