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
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  Sheet, 
  SheetContent, 
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  Package, 
  AlertTriangle, 
  IndianRupee, 
  Layers, 
  Plus, 
  Wrench,
  List,
  LayoutGrid,
  X,
  Building2,
  Settings,
  Edit3,
  Check,
  Info,
  Copy,
  Trash2,
  Pencil,
  ArrowLeft,
  Palette,
  ImagePlus,
  Ruler,
  ChevronRight,
  Upload,
  Search,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { useMasterOptions } from "@/features/masters";


function stockTone(s: string): any {
  return s === "In Stock" ? "success" : s === "Low Stock" ? "warning" : "destructive";
}

const initialProducts = [
  {
    id: "PRD-101",
    name: "AquaPure RO Purifier X7",
    brand: "Kent",
    category: "Water Purifier",
    sku: "AP-X7-8L",
    mrp: 22500,
    price: 18500,
    cost: 12200,
    tax: "GST 18%",
    uom: "PCS",
    hsn: "8421",
    warrantyMonths: 12,
    stock: 42,
    reorder: 10,
    status: "In Stock",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80",
    specs: [["Capacity", "8 L"], ["Purification", "RO+UV+UF"], ["Power", "60 W"]],
    description: "Multi-stage RO purifier with active copper filter technology.",
    warehouses: [
      { name: "BLR-Main", qty: 25 },
      { name: "HYD-Regional", qty: 10 },
      { name: "CHN-Regional", qty: 7 }
    ],
    referralRewardType: "Fixed Amount",
    referralRewardValue: 500
  },
  {
    id: "PRD-102",
    name: "SolarMax 5kW Panel Kit",
    brand: "Luminous",
    category: "Solar",
    sku: "SM-5K",
    mrp: 328000,
    price: 285000,
    cost: 198000,
    tax: "GST 12%",
    uom: "SET",
    hsn: "8541",
    warrantyMonths: 60,
    stock: 8,
    reorder: 3,
    status: "Low Stock",
    image: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=600&auto=format&fit=crop&q=80",
    specs: [["Peak Capacity", "5 kW"], ["Panels", "12 × 415W Mono PERC"], ["Inverter Type", "Grid-tie Hybrid"]],
    description: "High-efficiency monocrystalline solar panels with hybrid smart inverter.",
    warehouses: [
      { name: "BLR-Main", qty: 4 },
      { name: "HYD-Regional", qty: 3 },
      { name: "CHN-Regional", qty: 1 }
    ],
    referralRewardType: "Percentage",
    referralRewardValue: 5
  },
  {
    id: "PRD-103",
    name: "GuardEye 4MP Dome Camera",
    brand: "Hikvision",
    category: "CCTV",
    sku: "GE-4MD",
    mrp: 5600,
    price: 4200,
    cost: 2600,
    tax: "GST 18%",
    uom: "PCS",
    hsn: "8525",
    warrantyMonths: 24,
    stock: 156,
    reorder: 30,
    status: "In Stock",
    image: "https://images.unsplash.com/photo-1618575135303-a2d0046bbdcb?w=600&auto=format&fit=crop&q=80",
    specs: [["Resolution", "4 MP (2560 × 1440)"], ["Lens Focal Length", "2.8 mm Fixed"], ["IR Range", "Up to 30 meters"]],
    description: "Smart IP dome camera with motion detection and high-definition night vision.",
    warehouses: [
      { name: "BLR-Main", qty: 90 },
      { name: "HYD-Regional", qty: 45 },
      { name: "CHN-Regional", qty: 21 }
    ],
    referralRewardType: "Percentage",
    referralRewardValue: 10
  },
  {
    id: "PRD-104",
    name: "CoolBreeze 2 Ton Split AC",
    brand: "Daikin",
    category: "HVAC",
    sku: "CB-2T",
    mrp: 52000,
    price: 42000,
    cost: 31000,
    tax: "GST 28%",
    uom: "PCS",
    hsn: "8415",
    warrantyMonths: 12,
    stock: 24,
    reorder: 6,
    status: "In Stock",
    image: "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=600&auto=format&fit=crop&q=80",
    specs: [["Tonnage", "2.0 Ton"], ["Energy Star Rating", "5 Star Inverter"], ["Refrigerant Type", "R32 Green Gas"]],
    description: "Super-efficient split air conditioner with 3D airflow and power chill mode.",
    warehouses: [
      { name: "BLR-Main", qty: 15 },
      { name: "HYD-Regional", qty: 6 },
      { name: "CHN-Regional", qty: 3 }
    ],
    referralRewardType: "Fixed Amount",
    referralRewardValue: 1200
  },
  {
    id: "PRD-105",
    name: "MediScan Ultrasound Pro",
    brand: "OEM Medical",
    category: "Medical",
    sku: "MS-USP",
    mrp: 1450000,
    price: 1250000,
    cost: 890000,
    tax: "GST 12%",
    uom: "UNIT",
    hsn: "9018",
    warrantyMonths: 36,
    stock: 3,
    reorder: 2,
    status: "Low Stock",
    image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80",
    specs: [["Imaging Modes", "2D/3D/4D/Doppler"], ["Display Screen", "21.5-inch LED Monitor"], ["Probes", "Convex, Linear & Transvaginal"]],
    description: "Professional diagnostic ultrasound machine for clinical imaging.",
    warehouses: [
      { name: "BLR-Main", qty: 2 },
      { name: "HYD-Regional", qty: 1 }
    ],
    referralRewardType: "Fixed Amount",
    referralRewardValue: 5000
  },
  {
    id: "PRD-106",
    name: "PowerSafe 5KVA UPS",
    brand: "APC",
    category: "Electrical",
    sku: "PS-5K",
    mrp: 85000,
    price: 68000,
    cost: 48500,
    tax: "GST 18%",
    uom: "PCS",
    hsn: "8504",
    warrantyMonths: 24,
    stock: 0,
    reorder: 5,
    status: "Out of Stock",
    image: "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?w=600&auto=format&fit=crop&q=80",
    specs: [["Capacity Rating", "5 kVA / 4500 W"], ["Battery Voltage", "96 VDC"], ["Waveform Type", "Pure Sine Wave"]],
    description: "Online double-conversion UPS for critical backup power infrastructure.",
    warehouses: [],
    referralRewardType: "Percentage",
    referralRewardValue: 8
  }
];

const initialSpareParts = [
  {
    id: "SP-201",
    name: "RO Membrane 75GPD",
    parentProduct: "AquaPure RO Purifier X7",
    sku: "SPR-ROM-75",
    price: 850,
    cost: 520,
    stock: 320,
    reorder: 50,
    uom: "PCS",
    tax: "GST 18%",
    hsn: "8421",
    category: "Water Purifier",
    brand: "Kent",
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80",
    description: "Reverse Osmosis membrane filter sheet rated for 75 gallons per day.",
    warehouses: [
      { name: "BLR-Main", qty: 200 },
      { name: "HYD-Regional", qty: 80 },
      { name: "CHN-Regional", qty: 40 }
    ]
  },
  {
    id: "SP-202",
    name: "Solar Charge Controller 40A",
    parentProduct: "SolarMax 5kW Panel Kit",
    sku: "SPR-SCC-40",
    price: 6400,
    cost: 4100,
    stock: 45,
    reorder: 10,
    uom: "PCS",
    tax: "GST 12%",
    hsn: "8504",
    category: "Solar",
    brand: "Luminous",
    image: "https://images.unsplash.com/photo-1558441719-ff34b0524a24?w=600&auto=format&fit=crop&q=80",
    description: "PWM smart battery charge controller with LCD display and USB ports.",
    warehouses: [
      { name: "BLR-Main", qty: 25 },
      { name: "HYD-Regional", qty: 15 },
      { name: "CHN-Regional", qty: 5 }
    ]
  },
  {
    id: "SP-203",
    name: "AC Compressor 2 Ton",
    parentProduct: "CoolBreeze 2 Ton Split AC",
    sku: "SPR-CMP-2T",
    price: 14500,
    cost: 9800,
    stock: 18,
    reorder: 5,
    uom: "PCS",
    tax: "GST 28%",
    hsn: "8414",
    category: "HVAC",
    brand: "Daikin",
    image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80",
    description: "Rotary hermetic compressor optimized for tropical environments.",
    warehouses: [
      { name: "BLR-Main", qty: 10 },
      { name: "HYD-Regional", qty: 5 },
      { name: "CHN-Regional", qty: 3 }
    ]
  },
  {
    id: "SP-204",
    name: "CCTV DVR 8-Channel",
    parentProduct: "GuardEye 4MP Dome Camera",
    sku: "SPR-DVR-8CH",
    price: 8900,
    cost: 5800,
    stock: 26,
    reorder: 8,
    uom: "PCS",
    tax: "GST 18%",
    hsn: "8521",
    category: "CCTV",
    brand: "Hikvision",
    image: "https://images.unsplash.com/photo-1557853197-aefb550b6fdc?w=600&auto=format&fit=crop&q=80",
    description: "8-channel digital video recorder supporting IP and analog cameras.",
    warehouses: [
      { name: "BLR-Main", qty: 16 },
      { name: "HYD-Regional", qty: 6 },
      { name: "CHN-Regional", qty: 4 }
    ]
  },
  {
    id: "SP-205",
    name: "UV Lamp 11W",
    parentProduct: "AquaPure RO Purifier X7",
    sku: "SPR-UV-11W",
    price: 620,
    cost: 380,
    stock: 4,
    reorder: 15,
    uom: "PCS",
    tax: "GST 18%",
    hsn: "8539",
    category: "Water Purifier",
    brand: "Kent",
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80",
    description: "Double-ended germicidal ultraviolet sterilization lamp.",
    warehouses: [
      { name: "BLR-Main", qty: 2 },
      { name: "HYD-Regional", qty: 2 }
    ]
  }
];

const servicePricing = [
  {
    id: "SVC-01",
    name: "AC Installation - Split",
    category: "HVAC",
    labor: 1200,
    visit: 300,
    gst: 18,
  },
  { id: "SVC-02", name: "RO Full Service", category: "Water", labor: 600, visit: 200, gst: 18 },
  {
    id: "SVC-03",
    name: "Solar Panel Cleaning",
    category: "Solar",
    labor: 400,
    visit: 250,
    gst: 18,
  },
  { id: "SVC-04", name: "CCTV Diagnostic", category: "CCTV", labor: 800, visit: 300, gst: 18 },
  {
    id: "SVC-05",
    name: "UPS Battery Replacement",
    category: "Electrical",
    labor: 500,
    visit: 200,
    gst: 18,
  },
];

export function InventoryPage() {
  const [products, setProducts] = useState(initialProducts);
  const [spareParts, setSpareParts] = useState(initialSpareParts);
  const [pricingList, setPricingList] = useState(servicePricing);

  const [activeTab, setActiveTab] = useState("products");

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

  // Save handler for all types (Add and Edit)
  const handleSaveItem = (type: "product" | "spare" | "pricing", item: any) => {
    if (type === "product") {
      let newStatus = "In Stock";
      if (item.stock === 0) {
        newStatus = "Out of Stock";
      } else if (item.stock < item.reorder) {
        newStatus = "Low Stock";
      }
      const updated = { ...item, status: newStatus };
      if (products.some(p => p.id === updated.id)) {
        setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
        toast.success("Product updated successfully");
      } else {
        setProducts(prev => [updated, ...prev]);
        toast.success("Product created successfully");
      }
      if (viewItem && viewItem.id === updated.id) {
        setViewItem(updated);
      }
    } else if (type === "spare") {
      const updated = { ...item };
      if (spareParts.some(s => s.id === updated.id)) {
        setSpareParts(prev => prev.map(s => s.id === updated.id ? updated : s));
        toast.success("Spare part updated successfully");
      } else {
        setSpareParts(prev => [updated, ...prev]);
        toast.success("Spare part created successfully");
      }
      if (viewItem && viewItem.id === updated.id) {
        setViewItem(updated);
      }
    } else if (type === "pricing") {
      const updated = { ...item };
      if (pricingList.some(s => s.id === updated.id)) {
        setPricingList(prev => prev.map(s => s.id === updated.id ? updated : s));
        toast.success("Service pricing updated successfully");
      } else {
        setPricingList(prev => [updated, ...prev]);
        toast.success("Service pricing created successfully");
      }
      if (viewItem && viewItem.id === updated.id) {
        setViewItem(updated);
      }
    }
    setFormOpen(false);
  };

  // Duplicate handler
  const handleDuplicateItem = (type: "product" | "spare" | "pricing", item: any) => {
    if (type === "product") {
      const newId = `PRD-${Math.floor(103 + Math.random() * 800)}`;
      const duplicated = {
        ...item,
        id: newId,
        name: `${item.name} (Copy)`,
        sku: `${item.sku}-copy`,
      };
      setProducts(prev => [...prev, duplicated]);
      toast.success(`Duplicated "${item.name}"`);
    } else if (type === "spare") {
      const newId = `SP-${Math.floor(206 + Math.random() * 800)}`;
      const duplicated = {
        ...item,
        id: newId,
        name: `${item.name} (Copy)`,
        sku: `${item.sku}-copy`,
      };
      setSpareParts(prev => [...prev, duplicated]);
      toast.success(`Duplicated "${item.name}"`);
    } else if (type === "pricing") {
      const newId = `SVC-${Math.floor(6 + Math.random() * 90)}`;
      const duplicated = {
        ...item,
        id: newId,
        name: `${item.name} (Copy)`,
      };
      setPricingList(prev => [...prev, duplicated]);
      toast.success(`Duplicated "${item.name}"`);
    }
  };

  const productFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={selectedCategory} onValueChange={setSelectedCategory}>
        <SelectTrigger className="h-9 w-[150px] bg-background border-border shadow-sm">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Categories</SelectItem>
          <SelectItem value="Water Purifier">Water Purifier</SelectItem>
          <SelectItem value="Solar">Solar</SelectItem>
          <SelectItem value="CCTV">CCTV</SelectItem>
          <SelectItem value="HVAC">HVAC</SelectItem>
          <SelectItem value="Medical">Medical</SelectItem>
          <SelectItem value="Electrical">Electrical</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedBrand} onValueChange={setSelectedBrand}>
        <SelectTrigger className="h-9 w-[130px] bg-background border-border shadow-sm">
          <SelectValue placeholder="Brand" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Brands</SelectItem>
          <SelectItem value="Kent">Kent</SelectItem>
          <SelectItem value="Luminous">Luminous</SelectItem>
          <SelectItem value="Hikvision">Hikvision</SelectItem>
          <SelectItem value="Daikin">Daikin</SelectItem>
          <SelectItem value="OEM Medical">OEM Medical</SelectItem>
          <SelectItem value="APC">APC</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedStatus} onValueChange={setSelectedStatus}>
        <SelectTrigger className="h-9 w-[130px] bg-background border-border shadow-sm">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Statuses</SelectItem>
          <SelectItem value="In Stock">In Stock</SelectItem>
          <SelectItem value="Low Stock">Low Stock</SelectItem>
          <SelectItem value="Out of Stock">Out of Stock</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  const spareFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={selectedCategory} onValueChange={setSelectedCategory}>
        <SelectTrigger className="h-9 w-[150px] bg-background border-border shadow-sm">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Categories</SelectItem>
          <SelectItem value="Water Purifier">Water Purifier</SelectItem>
          <SelectItem value="Solar">Solar</SelectItem>
          <SelectItem value="CCTV">CCTV</SelectItem>
          <SelectItem value="HVAC">HVAC</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedBrand} onValueChange={setSelectedBrand}>
        <SelectTrigger className="h-9 w-[130px] bg-background border-border shadow-sm">
          <SelectValue placeholder="Brand" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Brands</SelectItem>
          <SelectItem value="Kent">Kent</SelectItem>
          <SelectItem value="Luminous">Luminous</SelectItem>
          <SelectItem value="Hikvision">Hikvision</SelectItem>
          <SelectItem value="Daikin">Daikin</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedStatus} onValueChange={setSelectedStatus}>
        <SelectTrigger className="h-9 w-[130px] bg-background border-border shadow-sm">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Statuses</SelectItem>
          <SelectItem value="In Stock">In Stock</SelectItem>
          <SelectItem value="Low Stock">Low Stock</SelectItem>
          <SelectItem value="Out of Stock">Out of Stock</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <AppShell
      title="Inventory"
      subtitle="Products, spare parts and service pricing across 12 warehouses"
      actions={
        <div className="flex items-center gap-2">
          {activeTab === "products" && (
            <Button size="sm" onClick={() => { setFormType("product"); setFormItem(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              New Products
            </Button>
          )}
          {activeTab === "spare" && (
            <Button size="sm" onClick={() => { setFormType("spare"); setFormItem(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              New Spare Parts
            </Button>
          )}
          {activeTab === "pricing" && (
            <Button size="sm" onClick={() => { setFormType("pricing"); setFormItem(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              Add New Service Pricing
            </Button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total SKUs"
          value="1,842"
          hint="Products + parts"
          icon={Package}
          tone="primary"
        />
        <StatCard
          label="Inventory Value"
          value="₹78.4 L"
          hint="At cost"
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          label="Low Stock"
          value="24"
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
                      <SelectItem value="Water Purifier">Water Purifier</SelectItem>
                      <SelectItem value="Solar">Solar</SelectItem>
                      <SelectItem value="CCTV">CCTV</SelectItem>
                      <SelectItem value="HVAC">HVAC</SelectItem>
                      <SelectItem value="Medical">Medical</SelectItem>
                      <SelectItem value="Electrical">Electrical</SelectItem>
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
                      <SelectItem value="Kent">Kent</SelectItem>
                      <SelectItem value="Luminous">Luminous</SelectItem>
                      <SelectItem value="Hikvision">Hikvision</SelectItem>
                      <SelectItem value="Daikin">Daikin</SelectItem>
                      <SelectItem value="OEM Medical">OEM Medical</SelectItem>
                      <SelectItem value="APC">APC</SelectItem>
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
                onDelete={(p) => {
                  setProducts(prev => prev.filter(item => item.id !== p.id));
                  toast.success(`Deleted "${p.name}"`);
                }}
                hideCheckbox={true}
                showSlNo={true}
                columns={[
                  {
                    key: "name",
                    header: "Product",
                    cell: (r) => (
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted">
                          <img src={r.image} alt={r.name} className="h-full w-full object-cover" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground group-hover:text-primary transition-colors">{r.name}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {r.id} ┬╖ SKU: {r.sku} ┬╖ {r.brand}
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
                    key: "cost",
                    header: "Cost Price",
                    align: "right",
                    cell: (r) => `₹${r.cost.toLocaleString("en-IN")}`,
                  },
                  {
                    key: "price",
                    header: "Selling Price",
                    align: "right",
                    cell: (r) => (
                      <span className="font-bold text-primary">₹{r.price.toLocaleString("en-IN")}</span>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    cell: (r) => <StatusBadge tone={stockTone(r.status)}>{r.status}</StatusBadge>,
                  },
                ]}
              />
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
                        <div className="text-xs text-muted-foreground">SKU: {p.sku} ┬╖ {p.category}</div>
                      </div>
                      <div className="mt-4 pt-3 border-t flex items-end justify-between">
                        <div>
                          <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Stock</div>
                          <div className="text-sm font-bold text-foreground">{p.stock} {p.uom}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Price</div>
                          <div className="text-sm font-bold text-primary">₹{p.price.toLocaleString("en-IN")}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="spares" className="mt-3 space-y-3">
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
                      <SelectItem value="Water Purifier">Water Purifier</SelectItem>
                      <SelectItem value="Solar">Solar</SelectItem>
                      <SelectItem value="CCTV">CCTV</SelectItem>
                      <SelectItem value="HVAC">HVAC</SelectItem>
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
                      <SelectItem value="Kent">Kent</SelectItem>
                      <SelectItem value="Luminous">Luminous</SelectItem>
                      <SelectItem value="Hikvision">Hikvision</SelectItem>
                      <SelectItem value="Daikin">Daikin</SelectItem>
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
                onDelete={(s) => {
                  setSpareParts(prev => prev.filter(item => item.id !== s.id));
                  toast.success(`Deleted "${s.name}"`);
                }}
                hideCheckbox={true}
                showSlNo={true}
                columns={[
                  {
                    key: "name",
                    header: "Part",
                    cell: (r) => (
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted">
                          <img src={r.image} alt={r.name} className="h-full w-full object-cover" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground group-hover:text-primary transition-colors">{r.name}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {r.id} ┬╖ SKU: {r.sku}
                          </div>
                        </div>
                      </div>
                    ),
                  },
                  { key: "product", header: "For Product", cell: (r) => r.parentProduct },
                  {
                    key: "category",
                    header: "Category",
                    cell: (r) => <StatusBadge tone="muted">{r.category}</StatusBadge>,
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
                    key: "price",
                    header: "Selling Price",
                    align: "right",
                    cell: (r) => `₹${r.price.toLocaleString("en-IN")}`,
                  },
                ]}
              />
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
                          <div className="text-xs text-muted-foreground">For: {s.parentProduct}</div>
                        </div>
                        <div className="mt-4 pt-3 border-t flex items-end justify-between">
                          <div>
                            <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Stock</div>
                            <div className="text-sm font-bold text-foreground">{s.stock} {s.uom}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Price</div>
                            <div className="text-sm font-bold text-primary">₹{s.price.toLocaleString("en-IN")}</div>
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
              onDelete={(svc) => {
                setPricingList(prev => prev.filter(item => item.id !== svc.id));
                toast.success(`Deleted "${svc.name}"`);
              }}
              hideCheckbox={true}
              showSlNo={true}
              columns={[
                {
                  key: "name",
                  header: "Service",
                  cell: (r) => <div className="font-semibold">{r.name}</div>,
                },
                {
                  key: "category",
                  header: "Category",
                  cell: (r) => <StatusBadge tone="muted">{r.category}</StatusBadge>,
                },
                { key: "labor", header: "Labor ₹", align: "right", cell: (r) => `₹${r.labor}` },
                { key: "visit", header: "Visit ₹", align: "right", cell: (r) => `₹${r.visit}` },
                { key: "gst", header: "GST %", align: "right", cell: (r) => `${r.gst}%` },
                {
                  key: "total",
                  header: "Total",
                  align: "right",
                  cell: (r) => (
                    <span className="font-bold text-primary">
                      ₹{Math.round((r.labor + r.visit) * (1 + r.gst / 100))}
                    </span>
                  ),
                },
              ]}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Aligned Form Sheet (Add / Edit) */}
      <InventoryFormSheet
        open={formOpen}
        type={formType}
        item={formItem}
        onClose={() => setFormOpen(false)}
        onSave={(updatedItem) => handleSaveItem(formType, updatedItem)}
      />

      {/* Aligned View Sheet */}
      <InventoryViewSheet
        open={viewOpen}
        type={viewType}
        item={viewItem}
        onClose={() => setViewOpen(false)}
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

/* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ UNIFIED MASTER-ALIGNED INVENTORY SHEETS ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */

interface FormSheetProps {
  open: boolean;
  type: "product" | "spare" | "pricing";
  item?: any;
  onClose: () => void;
  onSave: (savedItem: any) => void;
}

function InventoryFormSheet({ open, type, item, onClose, onSave }: FormSheetProps) {
  const [formData, setFormData] = useState<any>(null);
  const { brands, colors, taxes, units, categories, products, loading: loadingOptions } = useMasterOptions([
    "brands",
    "colors",
    "taxes",
    "units",
    "product-categories",
    "products",
  ], open);

  useEffect(() => {
    if (open) {
      if (item) {
        setFormData({
          ...item,
          spares: item.spares || [["", 1, 12]],
          referralRewardType: item.referralRewardType || "Fixed Amount",
          referralRewardValue: item.referralRewardValue || 0
        });
      } else {
        // Initial values for ADD mode
        if (type === "product") {
          setFormData({
            id: `PRD-${Math.floor(105 + Math.random() * 900)}`,
            name: "",
            brand: "Kent",
            category: "Water Purifier",
            sku: "",
            mrp: 0,
            price: 0,
            cost: 0,
            tax: "GST 18%",
            uom: "PCS",
            hsn: "",
            warrantyMonths: 12,
            stock: 0,
            reorder: 5,
            status: "In Stock",
            image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80",
            specs: [["", ""]],
            spares: [["", 1, 12]],
            description: "",
            warehouses: [
              { name: "BLR-Main", qty: 0 },
              { name: "HYD-Regional", qty: 0 },
              { name: "CHN-Regional", qty: 0 }
            ],
            color: "White",
            warrantyType: "Manufacturer",
            trackSerials: false,
            allowNegative: false,
            referralRewardType: "Fixed Amount",
            referralRewardValue: 0
          });
        } else if (type === "spare") {
          setFormData({
            id: `SP-${Math.floor(206 + Math.random() * 900)}`,
            name: "",
            parentProduct: "",
            sku: "",
            price: "",
            cost: "",
            mrp: "",
            stock: "",
            reorder: "",
            uom: "",
            tax: "",
            hsn: "",
            category: "",
            brand: "",
            image: "",
            description: "",
            warehouses: [
              { name: "BLR-Main", qty: 0 },
              { name: "HYD-Regional", qty: 0 }
            ],
            color: "",
            specs: [["", ""]],
            spares: [["", 1, 12]],
            renewalMonths: "",
            renewalType: ""
          });
        } else if (type === "pricing") {
          setFormData({
            id: `SVC-${Math.floor(10 + Math.random() * 90)}`,
            name: "",
            category: "General",
            labor: 0,
            visit: 0,
            gst: 18,
            color: "#3B82F6",
            description: "",
            status: "Active"
          });
        }
      }
    }
  }, [open, item, type]);

  if (!formData) return null;

  const isEdit = !!item;
  const isProductish = type === "product" || type === "spare";

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast.error("Name is required");
      return;
    }
    onSave(formData);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-3xl overflow-y-auto p-0 bg-background border-l">
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur flex justify-between items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {isEdit ? "Edit" : "New"} · {type === "product" ? "Product" : type === "spare" ? "Spare Part" : "Service Pricing"}
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">
              {isEdit ? formData.name : `Add New ${type === "product" ? "Product" : type === "spare" ? "Spare Part" : "Service Pricing"}`}
            </h2>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
            <Button size="sm" onClick={handleSave}>{isEdit ? "Save Changes" : "Create Item"}</Button>
          </div>
        </div>

        <div className="px-6 py-5">
          {isProductish ? (
            <Tabs defaultValue="basics">
              <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
                <TabsTrigger value="basics">Basics</TabsTrigger>
                <TabsTrigger value="media">Images</TabsTrigger>
                <TabsTrigger value="pricing">{type === "product" ? "Pricing & Tax" : "Pricing & Stock"}</TabsTrigger>
                <TabsTrigger value="inventory">Inventory</TabsTrigger>
                <TabsTrigger value="specs">{type === "product" ? "Specs & Warranty" : "Specs & Renewal"}</TabsTrigger>
                {type === "product" && <TabsTrigger value="referral">Referral</TabsTrigger>}
              </TabsList>

              {/* BASICS TAB */}
              <TabsContent value="basics" className="mt-4 space-y-4">
                <FormSection title={`${type === "product" ? "Product" : "Spare Part"} Identity`} hint="Core identity parameters">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="SKU" required>
                      <Input placeholder="e.g. AP-X7-8L" value={formData.sku || ""} onChange={e => setFormData({ ...formData, sku: e.target.value })} />
                    </Field>
                    <Field label="Code / ID">
                      <Input value={formData.id} disabled className="bg-muted font-mono" />
                    </Field>
                  </div>
                  <Field label={`${type === "product" ? "Product" : "Spare Part"} Name`} required>
                    <Input placeholder={type === "product" ? "e.g. AquaPure RO Purifier X7" : "e.g. RO Membrane 75GPD"} value={formData.name || ""} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                  </Field>
                  
                  {type === "product" ? (
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Brand" required>
                        <Select value={formData.brand || ""} onValueChange={b => setFormData({ ...formData, brand: b })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading brands..." : "Select brand"} /></SelectTrigger>
                          <SelectContent>
                            {brands.map(b => (
                              <SelectItem key={b.id || b.name} value={b.name}>
                                <div className="flex items-center gap-2">
                                  {b.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />}
                                  <span>{b.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Category" required>
                        <Select value={formData.category || ""} onValueChange={c => setFormData({ ...formData, category: c })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading categories..." : "Select category"} /></SelectTrigger>
                          <SelectContent>
                            {categories.map(c => (
                              <SelectItem key={c.id || c.name} value={c.name}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Color">
                        <Select value={formData.color || ""} onValueChange={c => setFormData({ ...formData, color: c === "none" ? "" : c })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading colors..." : "Select color"} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— None —</SelectItem>
                            {colors.map(c => (
                              <SelectItem key={c.id || c.name} value={c.name}>
                                <div className="flex items-center gap-2">
                                  {c.color && (
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-border/80 shadow-xs shrink-0"
                                      style={{ backgroundColor: c.color }}
                                    />
                                  )}
                                  <span>{c.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <Field label="Compatible Product">
                        <Select value={formData.parentProduct || ""} onValueChange={p => setFormData({ ...formData, parentProduct: p === "none" ? "" : p })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading products..." : "Select product"} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— None / Universal —</SelectItem>
                            {products.map(p => (
                              <SelectItem key={p.id || p.name} value={p.name}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Brand">
                        <Select value={formData.brand || ""} onValueChange={b => setFormData({ ...formData, brand: b === "none" ? "" : b })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading brands..." : "Select brand"} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— None —</SelectItem>
                            {brands.map(b => (
                              <SelectItem key={b.id || b.name} value={b.name}>
                                <div className="flex items-center gap-2">
                                  {b.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />}
                                  <span>{b.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Category">
                        <Select value={formData.category || ""} onValueChange={c => setFormData({ ...formData, category: c === "none" ? "" : c })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading categories..." : "Select category"} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— None —</SelectItem>
                            {categories.map(c => (
                              <SelectItem key={c.id || c.name} value={c.name}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Color">
                        <Select value={formData.color || ""} onValueChange={c => setFormData({ ...formData, color: c === "none" ? "" : c })}>
                          <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading colors..." : "Select color"} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— None —</SelectItem>
                            {colors.map(c => (
                              <SelectItem key={c.id || c.name} value={c.name}>
                                <div className="flex items-center gap-2">
                                  {c.color && (
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-border/80 shadow-xs shrink-0"
                                      style={{ backgroundColor: c.color }}
                                    />
                                  )}
                                  <span>{c.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                  )}
                  
                  <Field label="Short Description">
                    <Textarea rows={3} placeholder="Describe the item specifications/details" value={formData.description || ""} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                  </Field>
                </FormSection>
              </TabsContent>

              {/* MEDIA TAB */}
              <TabsContent value="media" className="mt-4">
                <ImageGallery value={formData.image || ""} onChange={(img) => setFormData({ ...formData, image: img })} />
              </TabsContent>

              {/* PRICING TAB */}
              <TabsContent value="pricing" className="mt-4 space-y-4">
                <FormSection title="Pricing" hint="MRP, selling price and cost parameters">
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="MRP (₹)" required>
                      <Input type="number" placeholder="0" value={formData.mrp ?? ""} onChange={e => setFormData({ ...formData, mrp: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </Field>
                    <Field label="Selling Price (₹)" required>
                      <Input type="number" placeholder="0" value={formData.price ?? ""} onChange={e => setFormData({ ...formData, price: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </Field>
                    <Field label="Cost Price (₹)" required>
                      <Input type="number" placeholder="0" value={formData.cost ?? ""} onChange={e => setFormData({ ...formData, cost: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </Field>
                  </div>
                  {Number(formData.price) > 0 && formData.cost !== "" && (
                    <div className="rounded-md border bg-muted/20 p-3 text-xs flex justify-between font-semibold">
                      <span>Estimated Profit Margin:</span>
                      <span className="text-success">₹{(Number(formData.price) - Number(formData.cost)).toLocaleString("en-IN")} ({Math.round(((Number(formData.price) - Number(formData.cost)) / Number(formData.price)) * 100)}%)</span>
                    </div>
                  )}
                </FormSection>

                <FormSection title="Tax & HSN">
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Tax Slab" required>
                      <Select value={formData.tax || ""} onValueChange={t => setFormData({ ...formData, tax: t })}>
                        <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading tax slabs..." : "Select tax slab"} /></SelectTrigger>
                        <SelectContent>
                          {taxes.map(t => (
                            <SelectItem key={t.id || t.name} value={t.name}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="HSN Code">
                      <Input placeholder="e.g. 8421" value={formData.hsn || ""} onChange={e => setFormData({ ...formData, hsn: e.target.value })} />
                    </Field>
                    <Field label="Unit of Measure (UoM)">
                      <Select value={formData.uom || ""} onValueChange={u => setFormData({ ...formData, uom: u })}>
                        <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading units..." : "Select UoM"} /></SelectTrigger>
                        <SelectContent>
                          {units.map(u => (
                            <SelectItem key={u.id || u.name} value={u.name}>{u.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                </FormSection>
              </TabsContent>

              {/* INVENTORY TAB */}
              <TabsContent value="inventory" className="mt-4">
                <FormSection title="Inventory Config" hint="Stock counts and alerts thresholds">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Opening / Total Stock">
                      <Input type="number" placeholder="0" value={formData.stock ?? ""} onChange={e => setFormData({ ...formData, stock: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </Field>
                    <Field label="Reorder Alert Level">
                      <Input type="number" placeholder="0" value={formData.reorder ?? ""} onChange={e => setFormData({ ...formData, reorder: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </Field>
                  </div>
                  {type === "product" && (
                    <div className="space-y-3 mt-4 pt-3 border-t">
                      <ToggleRow label="Track serial numbers" hint="Require serial validation on sales/service" checked={formData.trackSerials || false} onChange={(checked) => setFormData({ ...formData, trackSerials: checked })} />
                      <ToggleRow label="Allow negative stock" hint="Allow dispatching even if stock is zero" checked={formData.allowNegative || false} onChange={(checked) => setFormData({ ...formData, allowNegative: checked })} />
                    </div>
                  )}
                </FormSection>
              </TabsContent>

              {/* SPECS TAB */}
              <TabsContent value="specs" className="mt-4 space-y-4">
                <FormSection title="Technical Specifications" hint="Key-value specifications list">
                  <SpecsManager value={formData.specs || []} onChange={(s) => setFormData({ ...formData, specs: s })} />
                </FormSection>
                
                {type === "product" ? (
                  <>
                    <FormSection title="Product Warranty">
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Warranty (months)">
                          <Input type="number" value={formData.warrantyMonths ?? 12} onChange={e => setFormData({ ...formData, warrantyMonths: Number(e.target.value) })} />
                        </Field>
                        <Field label="Warranty Scope Category">
                          <Select value={formData.warrantyType || "Manufacturer"} onValueChange={w => setFormData({ ...formData, warrantyType: w })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {["Manufacturer", "Extended", "Comprehensive"].map(w => (
                                <SelectItem key={w} value={w}>{w}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>
                    </FormSection>

                    <FormSection title="Spare Parts" hint="Configure compatible spare parts, quantities and warranty months">
                      <SparesManager value={formData.spares || []} onChange={(s) => setFormData({ ...formData, spares: s })} />
                    </FormSection>
                  </>
                ) : (
                  <>
                    <FormSection title="Spare Part Renewal">
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Renewal Period (months)">
                          <Input type="number" placeholder="e.g. 6" value={formData.renewalMonths ?? ""} onChange={e => setFormData({ ...formData, renewalMonths: e.target.value === "" ? "" : Number(e.target.value) })} />
                        </Field>
                        <Field label="Renewal Trigger Type">
                          <Select value={formData.renewalType || ""} onValueChange={t => setFormData({ ...formData, renewalType: t === "none" ? "" : t })}>
                            <SelectTrigger><SelectValue placeholder="Select renewal trigger type" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">— None —</SelectItem>
                              {["Time-based", "Usage-based"].map(t => (
                                <SelectItem key={t} value={t}>{t}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>
                    </FormSection>

                    <FormSection title="Spare Parts" hint="Configure compatible spare parts, quantities and warranty months">
                      <SparesManager value={formData.spares || []} onChange={(s) => setFormData({ ...formData, spares: s })} />
                    </FormSection>
                  </>
                )}
              </TabsContent>

              {type === "product" && (
                <TabsContent value="referral" className="mt-4">
                  <FormSection title="Referral Settings" hint="Configure referral reward details for this product">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Reward Type" required>
                        <Select 
                          value={formData.referralRewardType || "Fixed Amount"} 
                          onValueChange={val => setFormData({ ...formData, referralRewardType: val })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Fixed Amount">Fixed Amount</SelectItem>
                            <SelectItem value="Percentage">Percentage (%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      
                      <Field label={(formData.referralRewardType || "Fixed Amount") === "Percentage" ? "Reward Value (%)" : "Reward Value (₹)"} required>
                        <div className="relative">
                          {(formData.referralRewardType || "Fixed Amount") !== "Percentage" && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                          )}
                          <Input 
                            type="number" 
                            className={(formData.referralRewardType || "Fixed Amount") !== "Percentage" ? "pl-7" : "pr-7"} 
                            value={formData.referralRewardValue !== undefined ? formData.referralRewardValue : ""} 
                            onChange={e => setFormData({ ...formData, referralRewardValue: Number(e.target.value) })}
                            placeholder="0"
                          />
                          {(formData.referralRewardType || "Fixed Amount") === "Percentage" && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                          )}
                        </div>
                      </Field>
                    </div>
                  </FormSection>
                </TabsContent>
              )}
            </Tabs>
          ) : (
            /* SERVICE & PRICING FORM */
            <div className="space-y-4">
              <FormSection title="Service Details" hint="Configure standard pricing and taxation rules">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Service ID">
                    <Input value={formData.id} disabled className="bg-muted font-mono" />
                  </Field>
                  <Field label="Service Name" required>
                    <Input placeholder="e.g. Standard Split AC Installation" value={formData.name || ""} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                  </Field>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <Field label="Labor Charge (₹)" required>
                    <Input type="number" value={formData.labor || 0} onChange={e => setFormData({ ...formData, labor: Number(e.target.value) })} />
                  </Field>
                  <Field label="Visit Charge (₹)" required>
                    <Input type="number" value={formData.visit || 0} onChange={e => setFormData({ ...formData, visit: Number(e.target.value) })} />
                  </Field>
                  <Field label="GST Rate (%)" required>
                    <Input type="number" value={formData.gst || 18} onChange={e => setFormData({ ...formData, gst: Number(e.target.value) })} />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Category" required>
                    <Select value={formData.category || "General"} onValueChange={c => setFormData({ ...formData, category: c })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Water", "Solar", "HVAC", "CCTV", "Electrical", "General"].map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Color Theme">
                    <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
                      <Palette className="h-4 w-4 text-muted-foreground" />
                      <input type="color" value={formData.color || "#3B82F6"} onChange={e => setFormData({ ...formData, color: e.target.value })} className="h-6 w-10 cursor-pointer bg-transparent" />
                      <Input value={formData.color || "#3B82F6"} onChange={e => setFormData({ ...formData, color: e.target.value })} className="h-7 border-0 bg-transparent p-0 text-xs font-mono" />
                    </div>
                  </Field>
                </div>

                <Field label="Description">
                  <Textarea rows={3} placeholder="Scope of service and labor coverage" value={formData.description || ""} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                </Field>

                <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 h-[46px] w-[50%]">
                  <div className="text-sm font-medium">Active Status</div>
                  <Switch checked={formData.status === "Active" || !formData.status} onCheckedChange={checked => setFormData({ ...formData, status: checked ? "Active" : "Inactive" })} />
                </div>
              </FormSection>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface ViewSheetProps {
  open: boolean;
  type: "product" | "spare" | "pricing";
  item: any;
  onClose: () => void;
  onEdit: (item: any) => void;
  onDuplicate: (item: any) => void;
}

function InventoryViewSheet({ open, type, item, onClose, onEdit, onDuplicate }: ViewSheetProps) {
  if (!item) return null;
  const isProductish = type === "product" || type === "spare";

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0 bg-background border-l">
        {/* Header Tools */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur flex justify-between items-center">
          <button onClick={onClose} className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to List
          </button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onDuplicate(item)}>
              <Copy className="h-3.5 w-3.5" /> Duplicate
            </Button>
            <Button size="sm" onClick={() => onEdit(item)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          </div>
        </div>

        {/* Content Body */}
        <div className="px-6 py-5 space-y-6">
          <div className="flex items-start gap-4">
            {isProductish ? (
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-muted">
                <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className="grid h-12 w-12 place-items-center rounded-xl border text-white font-bold" style={{ backgroundColor: item.color || "#3B82F6" }}>
                <Wrench className="h-5 w-5" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground leading-tight">{item.name}</h2>
                <StatusBadge tone={type === "pricing" ? "success" : item.stock === 0 ? "destructive" : item.stock < item.reorder ? "warning" : "success"}>
                  {type === "pricing" ? (item.status || "Active") : item.stock === 0 ? "Out of Stock" : item.stock < item.reorder ? "Low Stock" : "In Stock"}
                </StatusBadge>
              </div>
              <div className="mt-1 font-mono text-[10px] text-muted-foreground tracking-wider uppercase">
                {item.id} {item.sku ? `┬╖ SKU: ${item.sku}` : ""} {item.brand ? `┬╖ Brand: ${item.brand}` : ""}
              </div>
              {item.description && <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{item.description}</p>}
            </div>
          </div>

          <Tabs defaultValue="details" className="w-full mt-6">
            <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
              <TabsTrigger value="details">Details</TabsTrigger>
              {isProductish && <TabsTrigger value="media">Media Gallery</TabsTrigger>}
              {isProductish && <TabsTrigger value="specs">Specifications</TabsTrigger>}
              {isProductish && <TabsTrigger value="inventory">Inventory Stock</TabsTrigger>}
            </TabsList>

            <TabsContent value="details" className="mt-4">
              <Card className="divide-y border border-border/70 overflow-hidden shadow-sm">
                {type === "product" && [
                  ["SKU", item.sku],
                  ["Brand", item.brand],
                  ["Category", item.category],
                  ["MRP (₹)", `₹${item.mrp?.toLocaleString("en-IN") || "—"}`],
                  ["Selling Price (₹)", `₹${item.price?.toLocaleString("en-IN") || "—"}`],
                  ["Cost Price (₹)", `₹${item.cost?.toLocaleString("en-IN") || "—"}`],
                  ["Tax Slab", item.tax],
                  ["HSN Code", item.hsn],
                  ["Unit (UoM)", item.uom],
                  ["Warranty Period", `${item.warrantyMonths || 12} Months`],
                  ["Warranty Scope Type", item.warrantyType || "Manufacturer"],
                  ["Referral Reward Type", item.referralRewardType || "Fixed Amount"],
                  ["Referral Reward Value", (item.referralRewardType || "Fixed Amount") === "Percentage" ? `${item.referralRewardValue || 0}%` : `₹${item.referralRewardValue || 0}`]
                ].map(([k, v], i) => (
                  <div key={i} className="grid grid-cols-[180px_1fr] px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground font-semibold uppercase tracking-wider">{k}</span>
                    <span className="font-bold text-foreground/80">{v}</span>
                  </div>
                ))}

                {type === "spare" && [
                  ["SKU", item.sku],
                  ["Compatible Product", item.parentProduct],
                  ["Category", item.category],
                  ["Brand", item.brand],
                  ["Selling Price (₹)", `₹${item.price?.toLocaleString("en-IN") || "—"}`],
                  ["Cost Price (₹)", `₹${item.cost?.toLocaleString("en-IN") || "—"}`],
                  ["Tax Slab", item.tax],
                  ["HSN Code", item.hsn],
                  ["Unit (UoM)", item.uom],
                  ["Renewal Period", `${item.renewalMonths || 6} Months`],
                  ["Renewal Type", item.renewalType || "Time-based"]
                ].map(([k, v], i) => (
                  <div key={i} className="grid grid-cols-[180px_1fr] px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground font-semibold uppercase tracking-wider">{k}</span>
                    <span className="font-bold text-foreground/80">{v}</span>
                  </div>
                ))}

                {type === "pricing" && [
                  ["Category", item.category],
                  ["Labor Price (₹)", `₹${item.labor}`],
                  ["Visit Price (₹)", `₹${item.visit}`],
                  ["GST Rate (%)", `${item.gst}%`],
                  ["Estimated Tax amount", `₹${Math.round((item.labor + item.visit) * (item.gst / 100))}`],
                  ["Total Customer Price (Tax incl.)", <span className="text-primary font-extrabold text-sm">₹{Math.round((item.labor + item.visit) * (1 + item.gst / 100))}</span>],
                  ["Status", item.status || "Active"]
                ].map(([k, v], i) => (
                  <div key={i} className="grid grid-cols-[200px_1fr] px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground font-semibold uppercase tracking-wider">{k}</span>
                    <span className="font-bold text-foreground/80">{v}</span>
                  </div>
                ))}
              </Card>
            </TabsContent>

            {isProductish && (
              <TabsContent value="media" className="mt-4">
                <ImageGallery readOnly value={item.image || ""} />
              </TabsContent>
            )}

            {isProductish && (
              <TabsContent value="specs" className="mt-4 space-y-4">
                <Card className="divide-y border border-border/70 overflow-hidden shadow-sm">
                  {item.specs && item.specs.length > 0 ? (
                    item.specs.map(([k, v]: [string, string], i: number) => (
                      <div key={i} className="grid grid-cols-[180px_1fr] px-4 py-2.5 text-xs">
                        <span className="text-muted-foreground font-semibold uppercase tracking-wider">{k}</span>
                        <span className="font-bold text-foreground/80">{v}</span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-xs text-muted-foreground italic">No specifications added to this item.</div>
                  )}
                </Card>
              </TabsContent>
            )}

            {isProductish && (
              <TabsContent value="inventory" className="mt-4 space-y-3">
                <div className="grid grid-cols-4 gap-3">
                  <div className="rounded-md border bg-muted/20 p-2 text-center">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total On Hand</div>
                    <div className="text-sm font-extrabold mt-0.5 text-primary">{item.stock} {item.uom}</div>
                  </div>
                  <div className="rounded-md border bg-muted/20 p-2 text-center">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Reorder Level</div>
                    <div className="text-sm font-extrabold mt-0.5 text-warning">{item.reorder} {item.uom}</div>
                  </div>
                  <div className="rounded-md border bg-muted/20 p-2 text-center col-span-2">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">HSN / Tax Slab</div>
                    <div className="text-sm font-bold mt-0.5">{item.hsn || "—"} ┬╖ {item.tax || "—"}</div>
                  </div>
                </div>

                <Card className="border border-border/70 p-4 mt-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Warehouse Allocation</div>
                  <div className="mt-3 divide-y text-xs">
                    {item.warehouses && item.warehouses.length > 0 ? (
                      item.warehouses.map((wh: any, i: number) => (
                        <div key={i} className="flex justify-between items-center py-2">
                          <span className="font-semibold text-foreground/80">{wh.name}</span>
                          <span className="tabular-nums font-bold text-muted-foreground">{wh.qty} {item.uom}</span>
                        </div>
                      ))
                    ) : (
                      <div className="py-2 text-center text-muted-foreground italic">No stock records in storage warehouses.</div>
                    )}
                  </div>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Helper form fragments ---------- */

function FormSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="border border-border/70 p-4 shadow-sm bg-card space-y-3">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-foreground">{title}</div>
        {hint && <div className="text-[10px] text-muted-foreground mt-0.5">{hint}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked?: boolean; onChange?: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3">
      <div>
        <div className="text-xs font-semibold text-foreground">{label}</div>
        {hint && <div className="text-[10px] text-muted-foreground mt-0.5">{hint}</div>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function ImageGallery({ readOnly, value, onChange }: { readOnly?: boolean; value: string; onChange?: (img: string) => void }) {
  const [images, setImages] = useState<Array<{ id: number; url?: string; hue: number }>>([
    { id: 1, url: value || undefined, hue: 210 },
    { id: 2, hue: 145 },
    { id: 3, hue: 35 }
  ]);

  useEffect(() => {
    if (value) {
      setImages(prev => {
        if (prev[0] && prev[0].url !== value) {
          const next = [...prev];
          next[0] = { ...next[0], url: value };
          return next;
        }
        return prev;
      });
    }
  }, [value]);

  const updateParent = (nextImages: typeof images) => {
    const primary = nextImages[0];
    if (primary) {
      onChange?.(primary.url || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80");
    }
  };

  const handleAddImage = (fileList: FileList | null) => {
    if (!fileList) return;
    const filesArray = Array.from(fileList);
    const newImgs = filesArray.map((file) => ({
      id: Date.now() + Math.random(),
      url: URL.createObjectURL(file),
      hue: Math.floor(Math.random() * 360)
    }));
    const next = [...images, ...newImgs];
    setImages(next);
    updateParent(next);
  };

  const handleRemoveImage = (id: number) => {
    const next = images.filter(img => img.id !== id);
    setImages(next);
    updateParent(next);
  };

  return (
    <FormSection title="Product images" hint="Drag & drop or click to upload. First image is used as primary.">
      {!readOnly && (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/20 p-8 transition hover:border-primary/60 hover:bg-primary/5">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary"><Upload className="h-6 w-6" /></div>
          <div className="text-sm font-medium">Drop images here or <span className="text-primary underline">browse</span></div>
          <div className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 10 MB ┬╖ up to 8 images</div>
          <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleAddImage(e.target.files)} />
        </label>
      )}
      <div className="grid grid-cols-4 gap-3 mt-4">
        {images.map((img, i) => (
          <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg border">
            {img.url ? (
              <img src={img.url} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center" style={{ background: `linear-gradient(135deg, hsl(${img.hue} 65% 55%), hsl(${img.hue} 65% 40%))` }}>
                <Package className="h-10 w-10 text-white/90" />
              </div>
            )}
            {i === 0 && <Badge className="absolute left-1.5 top-1.5 h-5 text-[9px] bg-primary text-white font-bold">PRIMARY</Badge>}
            {!readOnly && (
              <button
                type="button"
                onClick={() => handleRemoveImage(img.id)}
                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive opacity-0 shadow transition group-hover:opacity-100"
              ><X className="h-3.5 w-3.5" /></button>
            )}
          </div>
        ))}
        {!readOnly && images.length < 8 && (
          <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border bg-muted/20 text-muted-foreground transition hover:border-primary/60 hover:text-primary">
            <div className="flex flex-col items-center gap-1"><ImagePlus className="h-6 w-6" /><span className="text-xs">Add</span></div>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAddImage(e.target.files)} />
          </label>
        )}
      </div>
    </FormSection>
  );
}

function SpecsManager({ value, onChange }: { value: Array<[string, string]>; onChange: (val: Array<[string, string]>) => void }) {
  const specs = value && value.length > 0 ? value : [["", ""]];
  const updateSpec = (idx: number, keyValIdx: number, val: string) => {
    const next = specs.map((s, i) => {
      if (i === idx) {
        const item = [...s];
        item[keyValIdx] = val;
        return item as [string, string];
      }
      return s;
    });
    onChange(next as Array<[string, string]>);
  };
  return (
    <div className="space-y-2">
      {specs.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
          <Input placeholder="Key (e.g. Capacity)" value={s[0]} onChange={(e) => updateSpec(i, 0, e.target.value)} />
          <Input placeholder="Value (e.g. 8 L)" value={s[1]} onChange={(e) => updateSpec(i, 1, e.target.value)} />
          <Button variant="ghost" size="icon" onClick={() => onChange(specs.filter((_, j) => j !== i) as Array<[string, string]>)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...specs, ["", ""]] as Array<[string, string]>)}><Plus className="h-4.5 w-4.5 mr-1" />Add Spec</Button>
    </div>
  );
}

function SparesManager({ value, onChange }: { value: Array<[string, number, number]>; onChange: (val: Array<[string, number, number]>) => void }) {
  const { spareParts, loading } = useMasterOptions(["spare-parts"]);
  const spares = value && value.length > 0 ? value : [["", 1, 12]];
  const updateSpare = (idx: number, colIdx: number, val: any) => {
    const next = spares.map((s, i) => {
      if (i === idx) {
        const item = [...s];
        item[colIdx] = val;
        return item as [string, number, number];
      }
      return s;
    });
    onChange(next as Array<[string, number, number]>);
  };
  return (
    <div className="space-y-3">
      {spares.map((sp, i) => (
        <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-end">
          <Field label="Spare Part">
            <Select
              value={(sp[0] as string) || "—"}
              onValueChange={(val) => updateSpare(i, 0, val)}
            >
              <SelectTrigger className="h-9 text-xs"><SelectValue placeholder={loading ? "Loading spares..." : "Select spare part"} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="—">Select spare part</SelectItem>
                {spareParts.map((item) => (
                  <SelectItem key={item.id || item.name} value={item.name}>{item.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Quantity">
            <Input
              type="number"
              min="1"
              placeholder="Qty"
              value={sp[1]}
              onChange={(e) => updateSpare(i, 1, Number(e.target.value))}
              className="h-9 text-xs"
            />
          </Field>
          <Field label="Warranty (Months)">
            <Input
              type="number"
              min="0"
              placeholder="Warranty (Months)"
              value={sp[2]}
              onChange={(e) => updateSpare(i, 2, Number(e.target.value))}
              className="h-9 text-xs"
            />
          </Field>
          <div className="pb-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onChange(spares.filter((_, j) => j !== i) as Array<[string, number, number]>)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...spares, ["", 1, 12]] as Array<[string, number, number]>)}
        className="h-8 text-xs font-semibold"
      >
        <Plus className="h-4 w-4 mr-1" /> Add spare part
      </Button>
    </div>
  );
}
