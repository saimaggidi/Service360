import { AppShell } from "@/components/app-shell";
import {
  DataTable,
  StatCard,
  StatusBadge,
  AddDrawer,
  Field,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  CatalogFormDrawer,
  CatalogViewDrawer,
  ProductThumb,
  formatCatalogCode,
  stockTone,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useState, useMemo } from "react";
import { useMasterOptions } from "@/features/masters";
import { useMasters } from "@/features/masters/hooks/useMasters";
import type { MasterRow } from "@/features/masters/services/masters.service";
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
} from "lucide-react";

export function InventoryPage() {
  const [activeTab, setActiveTab] = useState("products");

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
  });

  const isTabLoading =
    activeTab === "products" ? productsLoading : activeTab === "spare" ? sparesLoading : pricingLoading;

  const products = useMemo(() => {
    if (!productRows || productRows.length === 0) return [];
    return productRows.map((r) => {
      const m = r.meta || {};
      const stock = m.stock !== undefined && m.stock !== null ? Number(m.stock) : 0;
      const reorder = m.reorder !== undefined && m.reorder !== null ? Number(m.reorder) : (m.reorderLevel !== undefined && m.reorderLevel !== null ? Number(m.reorderLevel) : 5);
      const status = m.status || (stock === 0 ? "Out of Stock" : stock < reorder ? "Low Stock" : "In Stock");
      const code = formatCatalogCode("product", r.code || m.code, r.id);

      return {
        id: r.id,
        code,
        name: r.name,
        brand: m.brand || m.brandName || "—",
        brandId: m.brandId,
        category: m.category || m.categoryName || "Water Purifier",
        categoryId: m.categoryId,
        sku: m.sku || (r.code && !r.code.startsWith("PRD-") && !r.code.match(/^[0-9a-f]{8}/i) ? r.code : "") || "—",
        mrp: Number(m.mrp ?? 0),
        price: Number(m.price ?? m.sellPrice ?? 0),
        cost: Number(m.cost ?? 0),
        tax: m.tax || "GST 18%",
        taxId: m.taxId,
        uom: m.uom || m.unit || "PCS",
        unitId: m.unitId,
        hsn: m.hsn || "",
        warrantyMonths: Number(m.warrantyMonths ?? 12),
        warrantyType: m.warrantyType || "Manufacturer",
        warrantyTypeId: m.warrantyTypeId,
        stock,
        reorder,
        status,
        image: m.image || r.images?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80",
        specs: m.specs || [],
        spares: m.spares || [],
        description: r.description || m.description || "",
        warehouses: m.warehouses || [],
        referralRewardType: m.referralRewardType || "Fixed Amount",
        referralRewardValue: Number(m.referralRewardValue ?? 0),
        color: r.color || m.color,
        colorId: m.colorId,
        isDefault: r.isDefault,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    });
  }, [productRows]);

  const spareParts = useMemo(() => {
    if (!spareRows || spareRows.length === 0) return [];
    return spareRows.map((r) => {
      const m = r.meta || {};
      const stock = m.stock !== undefined && m.stock !== null ? Number(m.stock) : 0;
      const reorder = m.reorder !== undefined && m.reorder !== null ? Number(m.reorder) : (m.reorderLevel !== undefined && m.reorderLevel !== null ? Number(m.reorderLevel) : 5);
      const status = m.status || (stock === 0 ? "Out of Stock" : stock < reorder ? "Low Stock" : "In Stock");
      const code = formatCatalogCode("spare", r.code || m.code, r.id);

      return {
        id: r.id,
        code,
        name: r.name,
        parentProduct: m.parentProduct || m.productName || "—",
        productId: m.productId,
        sku: m.sku || (r.code && !r.code.startsWith("SPR-") && !r.code.match(/^[0-9a-f]{8}/i) ? r.code : "") || "—",
        price: Number(m.price ?? m.sellPrice ?? 0),
        cost: Number(m.cost ?? 0),
        mrp: Number(m.mrp ?? 0),
        stock,
        reorder,
        uom: m.uom || m.unit || "PCS",
        unitId: m.unitId,
        tax: m.tax || "GST 18%",
        taxId: m.taxId,
        hsn: m.hsn || "",
        category: m.category || "General",
        categoryId: m.categoryId,
        brand: m.brand || "—",
        brandId: m.brandId,
        image: m.image || r.images?.[0] || "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80",
        description: r.description || m.description || "",
        warehouses: m.warehouses || [],
        specs: m.specs || [],
        renewalMonths: m.renewalMonths || "",
        renewalType: m.renewalType || "",
        status,
        color: r.color || m.color,
        colorId: m.colorId,
        isDefault: r.isDefault,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    });
  }, [spareRows]);

  const pricingList = useMemo(() => {
    if (!pricingRows || pricingRows.length === 0) return [];
    return pricingRows.map((r) => {
      const m = r.meta || {};
      const code = formatCatalogCode("pricing", r.code || m.code, r.id);
      return {
        id: r.id,
        code,
        name: r.name,
        category: m.category || "General",
        labor: Number(m.labor ?? m.price ?? 0),
        visit: Number(m.visit ?? 0),
        gst: Number(m.gst ?? m.taxRate ?? 18),
        color: r.color || m.color || "#3B82F6",
        description: r.description || m.description || "",
        status: r.status || "Active",
        order: r.order ?? 10,
        isDefault: r.isDefault,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    });
  }, [pricingRows]);

  // Dynamic Filter Options
  const { categories, brands } = useMasterOptions([
    "product-categories",
    "brands",
  ]);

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
  const [formItem, setFormItem] = useState<any | null>(null);

  // Unified View Sheet states (matching Masters UI)
  const [viewOpen, setViewOpen] = useState(false);
  const [viewType, setViewType] = useState<"product" | "spare" | "pricing">("product");
  const [viewItem, setViewItem] = useState<any | null>(null);

  const [productView, setProductView] = useState<"table" | "card">("table");
  const [spareView, setSpareView] = useState<"table" | "card">("table");
  
  const [productQuery, setProductQuery] = useState("");
  const [spareQuery, setSpareQuery] = useState("");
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

  const filteredProducts = useMemo(() => {
    let result = products;
    if (productQuery.trim()) {
      const q = productQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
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
          s.parentProduct.toLowerCase().includes(q)
      );
    }
    if (selectedCategory !== "All") {
      result = result.filter((s) => s.category === selectedCategory);
    }
    if (selectedBrand !== "All") {
      result = result.filter((s) => s.brand === selectedBrand);
    }
    if (selectedStatus !== "All") {
      result = result.filter((s) => {
        const status = s.stock === 0 ? "Out of Stock" : s.stock < s.reorder ? "Low Stock" : "In Stock";
        return status === selectedStatus;
      });
    }
    return result;
  }, [spareParts, spareQuery, selectedCategory, selectedBrand, selectedStatus]);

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

  // Save handler for all types (Add and Edit via live API)
  const handleSaveItem = async (type: "product" | "spare" | "pricing", updated: any) => {
    if (type === "product") {
      let newStatus = "In Stock";
      if (Number(updated.stock) === 0) {
        newStatus = "Out of Stock";
      } else if (Number(updated.stock) < Number(updated.reorder)) {
        newStatus = "Low Stock";
      }

      const rowPayload: Partial<MasterRow> = {
        name: updated.name,
        code: updated.sku || updated.code || updated.id,
        description: updated.description,
        status: updated.status === "Inactive" ? "Inactive" : "Active",
        color: updated.color,
        meta: {
          ...updated,
          status: newStatus,
          sku: updated.sku,
          brandId: updated.brandId,
          brand: updated.brand,
          categoryId: updated.categoryId,
          category: updated.category,
          mrp: updated.mrp !== "" && updated.mrp !== undefined ? Number(updated.mrp) : 0,
          price: updated.price !== "" && updated.price !== undefined ? Number(updated.price) : 0,
          sellPrice: updated.price !== "" && updated.price !== undefined ? Number(updated.price) : 0,
          cost: updated.cost !== "" && updated.cost !== undefined ? Number(updated.cost) : 0,
          taxId: updated.taxId,
          tax: updated.tax,
          unitId: updated.unitId,
          uom: updated.uom,
          hsn: updated.hsn,
          warrantyMonths: updated.warrantyMonths !== "" && updated.warrantyMonths !== undefined ? Number(updated.warrantyMonths) : 12,
          warrantyTypeId: updated.warrantyTypeId,
          warrantyType: updated.warrantyType,
          stock: updated.stock !== "" && updated.stock !== undefined ? Number(updated.stock) : 0,
          reorderLevel: updated.reorder !== "" && updated.reorder !== undefined ? Number(updated.reorder) : 5,
          specs: updated.specs,
          spares: updated.spares,
          warehouses: updated.warehouses,
          image: updated.image,
          referralRewardType: updated.referralRewardType,
          referralRewardValue: updated.referralRewardValue !== "" && updated.referralRewardValue !== undefined ? Number(updated.referralRewardValue) : 0,
        },
      };

      if (formItem?.id) {
        await updateProduct(formItem.id, rowPayload);
      } else {
        await createProduct(rowPayload);
      }
    } else if (type === "spare") {
      let newStatus = "In Stock";
      if (Number(updated.stock) === 0) {
        newStatus = "Out of Stock";
      } else if (Number(updated.stock) < Number(updated.reorder)) {
        newStatus = "Low Stock";
      }

      const rowPayload: Partial<MasterRow> = {
        name: updated.name,
        code: updated.sku || updated.code || updated.id,
        description: updated.description,
        status: updated.status === "Inactive" ? "Inactive" : "Active",
        color: updated.color,
        meta: {
          ...updated,
          status: newStatus,
          sku: updated.sku,
          brandId: updated.brandId,
          brand: updated.brand,
          categoryId: updated.categoryId,
          category: updated.category,
          parentProduct: updated.parentProduct,
          productId: updated.productId,
          mrp: updated.mrp !== "" && updated.mrp !== undefined ? Number(updated.mrp) : 0,
          price: updated.price !== "" && updated.price !== undefined ? Number(updated.price) : 0,
          sellPrice: updated.price !== "" && updated.price !== undefined ? Number(updated.price) : 0,
          cost: updated.cost !== "" && updated.cost !== undefined ? Number(updated.cost) : 0,
          taxId: updated.taxId,
          tax: updated.tax,
          unitId: updated.unitId,
          uom: updated.uom,
          hsn: updated.hsn,
          stock: updated.stock !== "" && updated.stock !== undefined ? Number(updated.stock) : 0,
          reorderLevel: updated.reorder !== "" && updated.reorder !== undefined ? Number(updated.reorder) : 5,
          specs: updated.specs,
          warehouses: updated.warehouses,
          image: updated.image,
          renewalMonths: updated.renewalMonths,
          renewalType: updated.renewalType,
        },
      };

      if (formItem?.id) {
        await updateSpare(formItem.id, rowPayload);
      } else {
        await createSpare(rowPayload);
      }
    } else if (type === "pricing") {
      const rowPayload: Partial<MasterRow> = {
        name: updated.name,
        code: updated.code || updated.id,
        description: updated.description,
        status: updated.status === "Inactive" ? "Inactive" : "Active",
        color: updated.color || "#3B82F6",
        meta: {
          ...updated,
          category: updated.category,
          labor: updated.labor !== "" && updated.labor !== undefined ? Number(updated.labor) : 0,
          visit: updated.visit !== "" && updated.visit !== undefined ? Number(updated.visit) : 0,
          gst: updated.gst !== "" && updated.gst !== undefined ? Number(updated.gst) : 18,
          price: updated.labor !== "" && updated.labor !== undefined ? Number(updated.labor) : 0,
        },
      };

      if (formItem?.id) {
        await updatePricing(formItem.id, rowPayload);
      } else {
        await createPricing(rowPayload);
      }
    }

    if (viewItem && viewItem.id === updated.id) {
      setViewItem(updated);
    }
    setFormOpen(false);
    setFormItem(null);
  };

  // Duplicate handler via live API
  const handleDuplicateItem = async (type: "product" | "spare" | "pricing", item: any) => {
    if (type === "product") {
      const duplicatedName = `${item.name} (Copy)`;
      const duplicatedSku = item.sku ? `${item.sku}-copy` : undefined;
      await createProduct({
        name: duplicatedName,
        code: duplicatedSku,
        description: item.description,
        status: item.status === "Inactive" ? "Inactive" : "Active",
        color: item.color,
        meta: {
          ...item,
          name: duplicatedName,
          sku: duplicatedSku,
        },
      });
    } else if (type === "spare") {
      const duplicatedName = `${item.name} (Copy)`;
      const duplicatedSku = item.sku ? `${item.sku}-copy` : undefined;
      await createSpare({
        name: duplicatedName,
        code: duplicatedSku,
        description: item.description,
        status: item.status === "Inactive" ? "Inactive" : "Active",
        color: item.color,
        meta: {
          ...item,
          name: duplicatedName,
          sku: duplicatedSku,
        },
      });
    } else if (type === "pricing") {
      const duplicatedName = `${item.name} (Copy)`;
      await createPricing({
        name: duplicatedName,
        description: item.description,
        status: item.status === "Inactive" ? "Inactive" : "Active",
        color: item.color,
        meta: {
          ...item,
          name: duplicatedName,
          labor: item.labor,
          visit: item.visit,
          gst: item.gst,
          price: Number(item.labor) || 0,
        },
      });
    }
  };

  const totalSkus = (products.length + spareParts.length).toLocaleString();
  const totalInventoryValue = useMemo(() => {
    const prodVal = products.reduce((sum, p) => sum + (Number(p.cost || p.price || 0) * Number(p.stock || 0)), 0);
    const spareVal = spareParts.reduce((sum, s) => sum + (Number(s.cost || s.price || 0) * Number(s.stock || 0)), 0);
    const total = prodVal + spareVal;
    if (total >= 10000000) return `₹${(total / 10000000).toFixed(1)} Cr`;
    if (total >= 100000) return `₹${(total / 100000).toFixed(1)} L`;
    return `₹${total.toLocaleString("en-IN")}`;
  }, [products, spareParts]);

  const lowStockCount = useMemo(() => {
    const prodLow = products.filter(p => p.status === "Low Stock" || (p.stock > 0 && p.stock < p.reorder)).length;
    const spareLow = spareParts.filter(s => s.stock > 0 && s.stock < s.reorder).length;
    return (prodLow + spareLow).toString();
  }, [products, spareParts]);

  return (
    <AppShell
      title="Inventory"
      subtitle="Products, spare parts and service pricing across 12 warehouses"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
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
          {activeTab === "products" && (
            <Button size="sm" onClick={() => { setFormType("product"); setFormItem(null); setFormOpen(true); }} className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              New Products
            </Button>
          )}
          {activeTab === "spare" && (
            <Button size="sm" onClick={() => { setFormType("spare"); setFormItem(null); setFormOpen(true); }} className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              New Spare Parts
            </Button>
          )}
          {activeTab === "pricing" && (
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
          value={totalInventoryValue}
          hint="At cost"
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
        <StatCard label="Warehouses" value="12" hint="Multi-branch" icon={Layers} tone="info" />
      </div>

      <div className="mt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="spare">Spare Parts</TabsTrigger>
            <TabsTrigger value="pricing">Service & Pricing</TabsTrigger>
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
                    className="h-10 rounded-full border-border/70 pl-9"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <FilterToggleButton
                    isOpen={showFilters}
                    onToggle={() => setShowFilters(!showFilters)}
                    activeCount={activeFilterCount}
                  />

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
                onReset={() => {
                  setSelectedCategory("All");
                  setSelectedBrand("All");
                  setSelectedStatus("All");
                }}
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

            {productView === "table" ? (
              <DataTable
                rows={filteredProducts}
                onRowClick={(p) => { setViewType("product"); setViewItem(p); setViewOpen(true); }}
                onView={(p) => { setViewType("product"); setViewItem(p); setViewOpen(true); }}
                onEdit={(p) => { setFormType("product"); setFormItem(p); setFormOpen(true); }}
                onDuplicate={(p) => handleDuplicateItem("product", p)}
                onDelete={(p) => deleteProduct(p.id, p.name)}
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
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted">
                          <ProductThumb color={r.color} name={r.name} image={r.image} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-foreground group-hover:text-primary transition-colors">
                            <span>{r.name}</span>
                            {r.isDefault && <Badge variant="secondary" className="h-4 px-1 text-[9px] font-bold">DEFAULT</Badge>}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {r.sku && r.sku !== "—" ? `SKU: ${r.sku}` : ""}
                            {r.brand && r.brand !== "—" ? `${r.sku && r.sku !== "—" ? " · " : ""}${r.brand}` : ""}
                          </div>
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "category",
                    header: "Category",
                    cell: (r) => <StatusBadge tone="muted">{r.category}</StatusBadge>,
                  },
                  {
                    key: "stock",
                    header: "Stock",
                    align: "right",
                    sortable: true,
                    cell: (r) => <span className="font-semibold">{r.stock} {r.uom}</span>,
                  },
                  {
                    key: "price",
                    header: "MRP / Sell",
                    align: "right",
                    cell: (r) => (
                      <div className="text-right">
                        <div className="font-bold text-primary">
                          {r.price !== undefined && r.price !== null && r.price > 0
                            ? `₹${Number(r.price).toLocaleString("en-IN")}`
                            : "—"}
                        </div>
                        {r.mrp !== undefined && r.mrp !== null && r.mrp > 0 && r.mrp !== r.price ? (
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
                      <img 
                        src={p.image} 
                        alt={p.name} 
                        className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                      />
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
                    className="h-10 rounded-full border-border/70 pl-9"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <FilterToggleButton
                    isOpen={showFilters}
                    onToggle={() => setShowFilters(!showFilters)}
                    activeCount={activeFilterCount}
                  />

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
                onReset={() => {
                  setSelectedCategory("All");
                  setSelectedBrand("All");
                  setSelectedStatus("All");
                }}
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

            {spareView === "table" ? (
              <DataTable
                rows={filteredSpares}
                onRowClick={(s) => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                onView={(s) => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                onEdit={(s) => { setFormType("spare"); setFormItem(s); setFormOpen(true); }}
                onDuplicate={(s) => handleDuplicateItem("spare", s)}
                onDelete={(s) => deleteSpare(s.id, s.name)}
                hideCheckbox={true}
                showSlNo={true}
                empty={
                  sparesLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs">Loading spare parts...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                      <Package className="h-8 w-8 text-muted-foreground/40" />
                      <span className="text-xs font-medium">No spare parts found</span>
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
                    header: "Part",
                    cell: (r) => (
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted">
                          <ProductThumb color={r.color} name={r.name} image={r.image} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-foreground group-hover:text-primary transition-colors">
                            <span>{r.name}</span>
                            {r.isDefault && <Badge variant="secondary" className="h-4 px-1 text-[9px] font-bold">DEFAULT</Badge>}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {r.sku && r.sku !== "—" ? `SKU: ${r.sku}` : ""}
                            {r.brand && r.brand !== "—" ? `${r.sku && r.sku !== "—" ? " · " : ""}${r.brand}` : ""}
                          </div>
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "brand",
                    header: "Brand",
                    cell: (r) => <span className="text-muted-foreground">{r.brand || "—"}</span>,
                  },
                  {
                    key: "price",
                    header: "MRP / Sell",
                    align: "right",
                    cell: (r) => (
                      <div className="text-right">
                        <div className="font-bold text-primary">
                          {r.price !== undefined && r.price !== null && r.price > 0
                            ? `₹${Number(r.price).toLocaleString("en-IN")}`
                            : "—"}
                        </div>
                        {r.mrp !== undefined && r.mrp !== null && r.mrp > 0 && r.mrp !== r.price ? (
                          <div className="text-xs text-muted-foreground line-through">
                            ₹{Number(r.mrp).toLocaleString("en-IN")}
                          </div>
                        ) : null}
                      </div>
                    ),
                  },
                  {
                    key: "stock",
                    header: "Stock",
                    align: "right",
                    cell: (r) => {
                      const isLow = r.stock < r.reorder;
                      return (
                        <span className={`font-semibold ${isLow ? "text-destructive" : ""}`}>
                          {r.stock} {r.uom}
                        </span>
                      );
                    },
                  },
                  {
                    key: "status",
                    header: "Status",
                    cell: (r) => {
                      const tone = r.stock === 0 ? "destructive" : r.stock < r.reorder ? "warning" : "success";
                      return <StatusBadge tone={tone}>{r.status}</StatusBadge>;
                    },
                  },
                ]}
              />
            ) : sparesLoading && filteredSpares.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs">Loading spare parts...</span>
              </div>
            ) : filteredSpares.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 rounded-xl border border-dashed bg-card">
                <Package className="h-8 w-8 text-muted-foreground/40" />
                <span className="text-xs font-medium">No spare parts found</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSpares.map((s) => {
                  const status = s.stock === 0 ? "Out of Stock" : s.stock < s.reorder ? "Low Stock" : "In Stock";
                  return (
                    <Card 
                      key={s.id} 
                      className="overflow-hidden border-border/70 hover:border-primary/50 transition-all duration-300 hover:shadow-lg cursor-pointer flex flex-col group bg-card"
                      onClick={() => { setViewType("spare"); setViewItem(s); setViewOpen(true); }}
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-muted">
                        <img 
                          src={s.image} 
                          alt={s.name} 
                          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-2 right-2">
                          <StatusBadge tone={s.stock === 0 ? "destructive" : s.stock < s.reorder ? "warning" : "success"}>
                            {status}
                          </StatusBadge>
                        </div>
                      </div>
                      <CardContent className="p-4 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold text-primary uppercase tracking-wider">{s.category}</div>
                          <h3 className="font-bold text-sm leading-tight text-foreground line-clamp-1 group-hover:text-primary transition-colors">{s.name}</h3>
                          <div className="text-xs text-muted-foreground font-mono">
                            <span className="font-semibold text-foreground/80">{s.code}</span>
                            {s.parentProduct && s.parentProduct !== "—" ? ` · For: ${s.parentProduct}` : ""}
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t flex items-end justify-between">
                          <div>
                            <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Stock</div>
                            <div className="text-sm font-bold text-foreground">{s.stock} {s.uom}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">MRP / Sell</div>
                            <div className="text-sm font-bold text-primary">₹{s.price.toLocaleString("en-IN")}</div>
                            {s.mrp && s.mrp > s.price ? (
                              <div className="text-[10px] text-muted-foreground line-through">₹{s.mrp.toLocaleString("en-IN")}</div>
                            ) : null}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pricing" className="mt-3 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search services..."
                value={serviceQuery}
                onChange={(e) => setServiceQuery(e.target.value)}
                className="pl-9 h-10 bg-background"
              />
            </div>
            <DataTable
              rows={filteredServices}
              onRowClick={(svc) => { setViewType("pricing"); setViewItem(svc); setViewOpen(true); }}
              onView={(svc) => { setViewType("pricing"); setViewItem(svc); setViewOpen(true); }}
              onEdit={(svc) => { setFormType("pricing"); setFormItem(svc); setFormOpen(true); }}
              onDuplicate={(svc) => handleDuplicateItem("pricing", svc)}
              onDelete={(svc) => deletePricing(svc.id, svc.name)}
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
          </TabsContent>
        </Tabs>
      </div>

      {/* Master-Aligned Catalog Form Drawer (Add / Edit) */}
      <CatalogFormDrawer
        open={formOpen}
        type={formType}
        item={formItem}
        onClose={() => setFormOpen(false)}
        onSave={(updatedItem) => handleSaveItem(formType, updatedItem)}
      />

      {/* Master-Aligned Catalog View Detail Drawer */}
      <CatalogViewDrawer
        open={viewOpen}
        type={viewType}
        item={viewItem}
        onClose={() => setViewOpen(false)}
        getAuditHistory={
          viewType === "product"
            ? getProductAudit
            : viewType === "spare"
            ? getSpareAudit
            : getPricingAudit
        }
        onEdit={(itemToEdit) => {
          setViewOpen(false);
          setFormType(viewType);
          setFormItem(itemToEdit);
          setFormOpen(true);
        }}
        onDuplicate={(itemToDup) => {
          handleDuplicateItem(viewType, itemToDup);
          setViewOpen(false);
        }}
      />
    </AppShell>
  );
}
