import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { DataTable, EntityCell, IdCell, ActionCell, FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  Warehouse,
  Plus,
  Search,
  Mail,
  Phone,
  MapPin,
  Eye,
  List,
  LayoutGrid,
  Building2,
  CheckCircle2,
  Clock,
  TrendingUp,
  FileText,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { checkAccess } from "@/lib/permissions";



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

export const initialSuppliers: SupplierRecord[] = [
  {
    id: "SPL-001",
    name: "Kent RO Systems Ltd.",
    contact: "Anil Kumar",
    phone: "9845012345",
    email: "contact@kent.co.in",
    city: "Noida",
    gst: "07AAACK1234F1Z5",
    address: "Plot 3, Sector 59, Noida, UP",
    category: "Water Purification Systems",
    activeOrders: 1,
    rating: 4.8,
  },
  {
    id: "SPL-002",
    name: "Luminous Power Technologies",
    contact: "Rajesh Shah",
    phone: "9876543211",
    email: "supply@luminous.com",
    city: "Gurugram",
    gst: "06AAACL5678G2Z1",
    address: "C-8, Phase 2, Udyog Vihar, Gurugram, HR",
    category: "Solar & Electrical Spares",
    activeOrders: 1,
    rating: 4.6,
  },
  {
    id: "SPL-003",
    name: "Daikin Airconditioning India",
    contact: "Monica Sen",
    phone: "9876543212",
    email: "parts@daikin.in",
    city: "Neemrana",
    gst: "08AAACD9012H3Z7",
    address: "Plot 24, Japanese Zone, Neemrana, RJ",
    category: "HVAC & Air Conditioning",
    activeOrders: 0,
    rating: 4.9,
  },
  {
    id: "SPL-004",
    name: "Hikvision Security India",
    contact: "Vikram Dev",
    phone: "9876543213",
    email: "b2b@hikvision.in",
    city: "Mumbai",
    gst: "27AAACH3456J4Z3",
    address: "Mindspace, Building 4, Thane, MH",
    category: "CCTV & Security Systems",
    activeOrders: 0,
    rating: 4.5,
  },
  {
    id: "SPL-005",
    name: "Blue Star Ltd.",
    contact: "Sanjay Dutt",
    phone: "9876543214",
    email: "procurement@bluestar.in",
    city: "Pune",
    gst: "27AAACB7890K5Z9",
    address: "Kasturi Tower, SB Road, Pune, MH",
    category: "HVAC & Commercial Coolers",
    activeOrders: 1,
    rating: 4.7,
  },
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
  tone?: "primary" | "success" | "warning" | "info";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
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

export function SuppliersPage() {
  const router = useRouter();

  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(() => {
    if (typeof window === "undefined") return initialSuppliers;
    const saved = localStorage.getItem("service360_suppliers");
    return saved ? JSON.parse(saved) : initialSuppliers;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("service360_suppliers", JSON.stringify(suppliers));
    }
  }, [suppliers]);

  const [searchQuery, setSearchQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  const activeFilterCount = (cityFilter !== "all" ? 1 : 0) + (categoryFilter !== "all" ? 1 : 0);

  // Pagination for Table view
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Add Supplier Drawer
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formContact, setFormContact] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formGst, setFormGst] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formCategory, setFormCategory] = useState("Water Purification Systems");

  const resetForm = () => {
    setFormName("");
    setFormContact("");
    setFormPhone("");
    setFormEmail("");
    setFormCity("");
    setFormGst("");
    setFormAddress("");
    setFormCategory("Water Purification Systems");
  };

  const handleSaveSupplier = () => {
    if (!formName.trim()) {
      toast.error("Supplier / Vendor Name is required.");
      return;
    }
    if (!formPhone.trim()) {
      toast.error("Contact Phone Number is required.");
      return;
    }

    const newSupplier: SupplierRecord = {
      id: `SPL-${String(suppliers.length + 1).padStart(3, "0")}`,
      name: formName.trim(),
      contact: formContact.trim() || "N/A",
      phone: formPhone.trim(),
      email: formEmail.trim() || "N/A",
      city: formCity.trim() || "Bengaluru",
      gst: formGst.trim() || "N/A",
      address: formAddress.trim() || "",
      category: formCategory,
      activeOrders: 0,
      rating: 5.0,
    };

    const updated = [newSupplier, ...suppliers];
    setSuppliers(updated);
    setIsAddDrawerOpen(false);
    resetForm();
    toast.success(`Supplier vendor ${newSupplier.name} registered successfully!`);
  };

  // Distinct cities and categories
  const cities = useMemo(() => Array.from(new Set(suppliers.map((s) => s.city).filter(Boolean))) as string[], [suppliers]);
  const categories = useMemo(() => Array.from(new Set(suppliers.map((s) => s.category).filter(Boolean))) as string[], [suppliers]);

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.contact.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.id.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCity = cityFilter === "all" || s.city === cityFilter;
      const matchCat = categoryFilter === "all" || s.category === categoryFilter;

      return matchSearch && matchCity && matchCat;
    });
  }, [suppliers, searchQuery, cityFilter, categoryFilter]);

  const totalItems = filteredSuppliers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedSuppliers = filteredSuppliers.slice(startIndex, endIndex);

  // KPIs
  const kpis = useMemo(() => {
    return {
      totalCount: suppliers.length,
      activeOrdersCount: suppliers.reduce((sum, s) => sum + (s.activeOrders > 0 ? 1 : 0), 0),
      totalPendingOrders: suppliers.reduce((sum, s) => sum + s.activeOrders, 0),
    };
  }, [suppliers]);

  return (
    <AppShell
      title="Supplier Directory"
      subtitle="Manage vendor relationships, contacts, procurement accounts, and ledger histories."
      actions={
        <AddDrawer
          title="Add New Supplier"
          description="Register a new wholesale vendor or equipment distributor in your master directory."
          open={isAddDrawerOpen}
          onOpenChange={setIsAddDrawerOpen}
          onSave={handleSaveSupplier}
          onCancel={() => setIsAddDrawerOpen(false)}
          submitLabel="Save Supplier Vendor"
          trigger={
            <Button
              size="sm"
              className="gap-1 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-sm"
              onClick={() => setIsAddDrawerOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add New Supplier
            </Button>
          }
        >
          <Field label="Supplier / Vendor Company Name" required>
            <Input
              placeholder="e.g. Havells India Ltd."
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Contact Person" required>
              <Input
                placeholder="e.g. Anil Kumar"
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
              />
            </Field>
            <Field label="Phone Number" required>
              <Input
                placeholder="9845012345"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Email Address">
              <Input
                type="email"
                placeholder="contact@vendor.com"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
              />
            </Field>
            <Field label="Location City" required>
              <Input
                placeholder="e.g. Bengaluru"
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="GSTIN Number">
              <Input
                placeholder="29AAACD1234F1Z5"
                value={formGst}
                onChange={(e) => setFormGst(e.target.value)}
              />
            </Field>
            <Field label="Vendor Category">
              <Select value={formCategory} onValueChange={setFormCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Water Purification Systems">Water Purification Systems</SelectItem>
                  <SelectItem value="Solar & Electrical Spares">Solar & Electrical Spares</SelectItem>
                  <SelectItem value="HVAC & Air Conditioning">HVAC & Air Conditioning</SelectItem>
                  <SelectItem value="CCTV & Security Systems">CCTV & Security Systems</SelectItem>
                  <SelectItem value="Filters & Cartridges">Filters & Cartridges</SelectItem>
                  <SelectItem value="General Hardware">General Hardware</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Office / Factory Address">
            <Input
              placeholder="Door No, Industrial Estate, Area, Pincode"
              value={formAddress}
              onChange={(e) => setFormAddress(e.target.value)}
            />
          </Field>
        </AddDrawer>
      }
    >
      {/* Stat Block Summaries */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBlock
          label="Registered Vendors"
          value={String(kpis.totalCount)}
          hint="Active wholesale suppliers"
          icon={Building2}
          tone="primary"
        />
        <StatBlock
          label="Vendors with Pending Orders"
          value={String(kpis.activeOrdersCount)}
          hint="Vendors awaiting fulfillment"
          icon={Clock}
          tone="warning"
        />
        <StatBlock
          label="Active Purchase Orders"
          value={String(kpis.totalPendingOrders)}
          hint="POs currently in fulfillment"
          icon={FileText}
          tone="info"
        />
      </div>

      {/* Search & Filter Controls */}
      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2 min-w-[280px]">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search vendor name, contact person or city..."
                className="h-10 border-border/70 pl-9 text-xs bg-background"
              />
            </div>
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-lg border border-border/70 bg-muted/40 p-1 shrink-0">
            <Button
              variant={viewMode === "card" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("card")}
              className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </Button>
            <Button
              variant={viewMode === "table" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
            >
              <List className="h-3.5 w-3.5" />
              Table
            </Button>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={() => {
            setCityFilter("all");
            setCategoryFilter("all");
            setCurrentPage(1);
          }}
          cols={2}
        >
          <FilterField label="City">
            <Select value={cityFilter} onValueChange={(v) => { setCityFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="All Cities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Category">
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* CARD VIEW */}
      {viewMode === "card" && (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSuppliers.map((sup) => (
            <Card
              key={sup.id}
              className="overflow-hidden border border-border/70 hover:border-primary/40 transition shadow-[var(--shadow-elegant)] hover:shadow-md cursor-pointer bg-card"
              onClick={() => router.navigate({ to: `/suppliers/${sup.id}` })}
            >
              <CardHeader className="bg-muted/40 p-4 border-b border-border/50">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-primary/20">
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                        {sup.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-sm font-bold text-foreground">{sup.name}</CardTitle>
                      <CardDescription className="text-[10px] font-bold tracking-wider text-primary uppercase mt-0.5">
                        {sup.id}
                      </CardDescription>
                    </div>
                  </div>
                  {sup.activeOrders > 0 && (
                    <Badge variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold px-2 py-0.5">
                      {sup.activeOrders} Active PO
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Contact Person</span>
                    <span className="font-semibold text-foreground">{sup.contact}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Location City</span>
                    <span className="font-semibold text-foreground flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      {sup.city}
                    </span>
                  </div>
                </div>

                {sup.category && (
                  <div className="text-xs text-muted-foreground bg-muted/20 p-2 rounded border border-border/40">
                    <span className="font-semibold text-foreground">Category: </span>
                    {sup.category}
                  </div>
                )}

                <div className="pt-2 border-t border-border/50 space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      <span>+91 {sup.phone}</span>
                    </div>
                    <Button variant="outline" size="sm" className="h-7 text-xs font-bold gap-1 cursor-pointer">
                      <Eye className="h-3 w-3" /> Profile
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {filteredSuppliers.length === 0 && (
            <div className="col-span-full p-12 text-center text-muted-foreground italic border rounded-xl bg-card">
              No suppliers found matching your search.
            </div>
          )}
        </div>
      )}

      {/* TABLE VIEW */}
      {viewMode === "table" && (
        <Card className="mt-4 overflow-hidden border border-border/70 rounded-xl bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground font-medium tracking-wide">
                  <th className="px-4 py-3 font-medium">Supplier Name</th>
                  <th className="px-4 py-3 font-medium">Contact Person</th>
                  <th className="px-4 py-3 font-medium">Location City</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium text-center">Active Orders</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSuppliers.map((sup) => (
                  <tr
                    key={sup.id}
                    className="border-b last:border-0 hover:bg-muted/10 transition-colors cursor-pointer"
                    onClick={() => router.navigate({ to: `/suppliers/${sup.id}` })}
                  >
                    <td className="px-4 py-3 font-semibold text-foreground flex items-center gap-3 text-xs">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                          {sup.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{sup.name}</div>
                        <div className="text-[10px] text-muted-foreground font-mono uppercase">{sup.id}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{sup.contact}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {sup.city}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{sup.category || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">+91 {sup.phone}</td>
                    <td className="px-4 py-3 text-center text-xs">
                      {sup.activeOrders > 0 ? (
                        <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold text-[10px] py-0.5">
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
                          router.navigate({ to: `/suppliers/${sup.id}` });
                        }}
                        className="h-7 gap-1 px-2.5 text-xs text-primary font-medium hover:bg-primary/10 border-primary/20 cursor-pointer ml-auto"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
                {paginatedSuppliers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-muted-foreground italic">
                      No suppliers found matching your filters.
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
                <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                  <SelectValue placeholder={String(pageSize)} />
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
              Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={activePage === 1}
                className="h-8 px-2"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === activePage ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(p)}
                  className={cn(
                    "h-8 w-8 p-0",
                    p === activePage && "bg-primary text-primary-foreground"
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
                className="h-8 px-2"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
