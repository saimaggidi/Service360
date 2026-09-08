import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  StatusBadge,
  AddDrawer,
  Field,
  type StatusTone,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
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
import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Search,
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Eye,
  Phone,
  Calendar,
  ShoppingBag,
  UserCheck,
  User,
  Users,
  RefreshCw,
  Tag,
  DollarSign,
  List,
  LayoutGrid,
  CalendarDays,
  MapPin,
  X,
  Building2,
} from "lucide-react";
import { customers as defaultCustomers } from "@/lib/mock-data";



/* ─────────────────── Types & Mock Data ─────────────────── */
export type ReplacementStatus =
  | "Installed"
  | "Due for Replacement"
  | "Upcoming Due"
  | "Overdue"
  | "Follow-up Pending"
  | "Replacement Completed";

export type CustomerCategory = "Onboarded" | "Guest";

export interface PartSaleRecord {
  id: string;
  sl: string;
  customerCategory: CustomerCategory;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  partName: string;
  partCategory: string;
  salePrice: number;
  saleDate: string;
  replacementDueDate: string;
  status: ReplacementStatus;
  notes?: string;
  isIndividualSaleWithoutProfile: boolean;
}

const onboardedAccounts = [
  { id: "CUS-1001", name: "Acme Manufacturing", phone: "+91 98450 12345", address: "Peenya Industrial Area, Bengaluru" },
  { id: "CUS-1002", name: "Green Valley Apartments", phone: "+91 98765 43210", address: "Whitefield Main Road, Bengaluru" },
  { id: "CUS-1003", name: "Sunrise Hospital", phone: "+91 99887 65432", address: "Marathahalli Ring Road, Bengaluru" },
  { id: "CUS-1004", name: "Blue Star Hotels", phone: "+91 90080 11223", address: "Indiranagar 100ft Road, Bengaluru" },
  { id: "CUS-1005", name: "Metro Residency", phone: "+91 98450 99876", address: "Koramangala 5th Block, Bengaluru" },
  { id: "CUS-1006", name: "Prakash Industries", phone: "+91 98765 11122", address: "Rajajinagar Industrial Town, Bengaluru" },
];

export const initialPartRecords: PartSaleRecord[] = [
  {
    id: "SPT-1001",
    sl: "01",
    customerCategory: "Guest",
    customerName: "Ramesh Sharma (Guest)",
    customerPhone: "+91 98451 22334",
    customerAddress: "Flat 302, Green Glen Layout, Bellandur, Bengaluru",
    partName: "75 GPD RO Membrane Filter",
    partCategory: "Filters",
    salePrice: 1850,
    saleDate: "2025-08-15",
    replacementDueDate: "2026-08-15",
    status: "Upcoming Due",
    notes: "Direct counter purchase without account creation",
    isIndividualSaleWithoutProfile: true,
  },
  {
    id: "SPT-1002",
    sl: "02",
    customerCategory: "Onboarded",
    customerName: "Acme Manufacturing",
    customerPhone: "+91 98450 12345",
    customerAddress: "Peenya Industrial Area, Bengaluru",
    partName: "24V DC Booster Pump",
    partCategory: "Electrical / Pumps",
    salePrice: 2400,
    saleDate: "2025-02-10",
    replacementDueDate: "2026-07-25",
    status: "Overdue",
    notes: "Spare replacement under active account",
    isIndividualSaleWithoutProfile: false,
  },
  {
    id: "SPT-1003",
    sl: "03",
    customerCategory: "Guest",
    customerName: "Savitri Devi (Guest)",
    customerPhone: "+91 97411 88990",
    customerAddress: "H.No 45, 2nd Main, Indiranagar, Bengaluru",
    partName: "Carbon Block Cartridge 10-inch",
    partCategory: "Cartridges",
    salePrice: 650,
    saleDate: "2026-01-10",
    replacementDueDate: "2026-08-05",
    status: "Due for Replacement",
    notes: "Immediate counter sale",
    isIndividualSaleWithoutProfile: true,
  },
  {
    id: "SPT-1004",
    sl: "04",
    customerCategory: "Onboarded",
    customerName: "Sunrise Hospital",
    customerPhone: "+91 99887 65432",
    customerAddress: "Marathahalli Ring Road, Bengaluru",
    partName: "UV Lamp Assembly 11W",
    partCategory: "UV Sterilization",
    salePrice: 1200,
    saleDate: "2025-07-20",
    replacementDueDate: "2026-07-20",
    status: "Follow-up Pending",
    notes: "Onboarded hospital medical cooling unit spare",
    isIndividualSaleWithoutProfile: false,
  },
  {
    id: "SPT-1005",
    sl: "05",
    customerCategory: "Onboarded",
    customerName: "Green Valley Apartments",
    customerPhone: "+91 98765 43210",
    customerAddress: "Whitefield Main Road, Bengaluru",
    partName: "Sediment Filter Pre-housing Set",
    partCategory: "Filters",
    salePrice: 950,
    saleDate: "2026-04-12",
    replacementDueDate: "2026-10-12",
    status: "Installed",
    notes: "Installed for central filtration unit",
    isIndividualSaleWithoutProfile: false,
  },
  {
    id: "SPT-1006",
    sl: "06",
    customerCategory: "Guest",
    customerName: "Sunil Gowda (Walk-in)",
    customerPhone: "+91 96112 44556",
    customerAddress: "Hebbal Main Road, Near Bus Stand, Bengaluru",
    partName: "Mineral Cartridge Alkaline",
    partCategory: "Cartridges",
    salePrice: 850,
    saleDate: "2025-07-01",
    replacementDueDate: "2026-07-01",
    status: "Replacement Completed",
    notes: "Replaced successfully on time for counter customer.",
    isIndividualSaleWithoutProfile: true,
  },
  {
    id: "SPT-1007",
    sl: "07",
    customerCategory: "Onboarded",
    customerName: "Blue Star Hotels",
    customerPhone: "+91 90080 11223",
    customerAddress: "Indiranagar 100ft Road, Bengaluru",
    partName: "Compressor Capacitor 45uF",
    partCategory: "Electrical / Pumps",
    salePrice: 750,
    saleDate: "2026-05-18",
    replacementDueDate: "2026-11-18",
    status: "Installed",
    notes: "Corporate HVAC maintenance spare part",
    isIndividualSaleWithoutProfile: false,
  },
  {
    id: "SPT-1008",
    sl: "08",
    customerCategory: "Guest",
    customerName: "Anand Verma (Walk-in)",
    customerPhone: "+91 99002 33445",
    customerAddress: "Plot 12, Koramangala 4th Block, Bengaluru",
    partName: "High Pressure Switch Valve",
    partCategory: "Fittings / Valves",
    salePrice: 480,
    saleDate: "2026-02-14",
    replacementDueDate: "2026-08-14",
    status: "Upcoming Due",
    notes: "Guest purchase with cash receipt",
    isIndividualSaleWithoutProfile: true,
  },
];

const statusToneMap: Record<ReplacementStatus, StatusTone> = {
  Installed: "info",
  "Due for Replacement": "warning",
  "Upcoming Due": "primary",
  Overdue: "destructive",
  "Follow-up Pending": "warning",
  "Replacement Completed": "success",
};

type ViewMode = "table" | "card";

/* ─────────────────── Page Component ─────────────────── */
export function ServicePartsTrackerPage() {
  const router = useRouter();
  const [records, setRecords] = useState<PartSaleRecord[]>(() => {
    if (typeof window === "undefined") return initialPartRecords;
    const saved = localStorage.getItem("service_parts_tracker_list");
    return saved ? JSON.parse(saved) : initialPartRecords;
  });

  const [customerTypeFilter, setCustomerTypeFilter] = useState<"all" | "onboarded" | "guest">("all");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [showFilters, setShowFilters] = useState(false);

  // Customized Date Filters
  const [dateFilterType, setDateFilterType] = useState("all");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");

  const activeFilterCount =
    (customerTypeFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilterType !== "all" ? 1 : 0);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawer & Detail Dialog States
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<PartSaleRecord | null>(null);

  // Form Fields for Spare Part Sale
  const [formCategoryType, setFormCategoryType] = useState<CustomerCategory>("Guest");
  const [formSelectedOnboarded, setFormSelectedOnboarded] = useState(onboardedAccounts[0].id);
  const [formCustName, setFormCustName] = useState("");
  const [formCustPhone, setFormCustPhone] = useState("");
  const [formCustAddress, setFormCustAddress] = useState("");
  const [formPartName, setFormPartName] = useState("");
  const [formPartCategory, setFormPartCategory] = useState("Filters");
  const [formSalePrice, setFormSalePrice] = useState("");
  const [formSaleDate, setFormSaleDate] = useState(new Date().toISOString().split("T")[0]);
  const [formDueDate, setFormDueDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [formStatus, setFormStatus] = useState<ReplacementStatus>("Installed");
  const [formNotes, setFormNotes] = useState("");

  useEffect(() => {
    setCurrentPage(1);
  }, [customerTypeFilter, q, statusFilter, dateFilterType, customFromDate, customToDate]);

  // Handle onboarded dropdown selection in drawer
  const handleSelectOnboardedCustomer = (id: string) => {
    setFormSelectedOnboarded(id);
    const found = onboardedAccounts.find((a) => a.id === id);
    if (found) {
      setFormCustName(found.name);
      setFormCustPhone(found.phone);
      setFormCustAddress(found.address);
    }
  };

  // Counts
  const counts = useMemo(() => {
    return {
      total: records.length,
      onboarded: records.filter((r) => r.customerCategory === "Onboarded").length,
      guest: records.filter((r) => r.customerCategory === "Guest").length,
      installed: records.filter((r) => r.status === "Installed").length,
      due: records.filter((r) => r.status === "Due for Replacement").length,
      upcoming: records.filter((r) => r.status === "Upcoming Due").length,
      overdue: records.filter((r) => r.status === "Overdue").length,
      followUp: records.filter((r) => r.status === "Follow-up Pending").length,
      completed: records.filter((r) => r.status === "Replacement Completed").length,
    };
  }, [records]);

  // Date Filter Logic helper
  const matchesDateRange = (dueDateStr: string): boolean => {
    if (dateFilterType === "all") return true;

    const dueDate = new Date(dueDateStr);
    const today = new Date("2026-08-01");
    today.setHours(0, 0, 0, 0);

    if (dateFilterType === "this_month") {
      return (
        dueDate.getMonth() === today.getMonth() &&
        dueDate.getFullYear() === today.getFullYear()
      );
    }
    if (dateFilterType === "next_month") {
      const nextMonth = new Date(today);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return (
        dueDate.getMonth() === nextMonth.getMonth() &&
        dueDate.getFullYear() === nextMonth.getFullYear()
      );
    }
    if (dateFilterType === "next_30_days") {
      const future = new Date(today);
      future.setDate(future.getDate() + 30);
      return dueDate >= today && dueDate <= future;
    }
    if (dateFilterType === "custom") {
      if (!customFromDate && !customToDate) return true;
      const from = customFromDate ? new Date(customFromDate) : new Date("1970-01-01");
      const to = customToDate ? new Date(customToDate) : new Date("2099-12-31");
      return dueDate >= from && dueDate <= to;
    }
    return true;
  };

  // Filtered
  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchesType =
        customerTypeFilter === "all" ||
        (customerTypeFilter === "onboarded" && r.customerCategory === "Onboarded") ||
        (customerTypeFilter === "guest" && r.customerCategory === "Guest");

      const matchesSearch =
        !q ||
        r.customerName.toLowerCase().includes(q.toLowerCase()) ||
        r.customerPhone.includes(q) ||
        r.partName.toLowerCase().includes(q.toLowerCase()) ||
        r.id.toLowerCase().includes(q.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "installed" && r.status === "Installed") ||
        (statusFilter === "due" && r.status === "Due for Replacement") ||
        (statusFilter === "upcoming" && r.status === "Upcoming Due") ||
        (statusFilter === "overdue" && r.status === "Overdue") ||
        (statusFilter === "followup" && r.status === "Follow-up Pending") ||
        (statusFilter === "completed" && r.status === "Replacement Completed");

      const matchesDate = matchesDateRange(r.replacementDueDate);

      return matchesType && matchesSearch && matchesStatus && matchesDate;
    });
  }, [records, customerTypeFilter, q, statusFilter, dateFilterType, customFromDate, customToDate]);

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRecords = filtered.slice(startIndex, endIndex);

  // Save new spare part sale record
  const handleSaveRecord = () => {
    let finalCustName = formCustName.trim();
    let finalCustPhone = formCustPhone.trim();
    let finalCustAddress = formCustAddress.trim();

    if (formCategoryType === "Onboarded") {
      const selected = onboardedAccounts.find((a) => a.id === formSelectedOnboarded);
      if (selected) {
        finalCustName = selected.name;
        finalCustPhone = selected.phone;
        finalCustAddress = selected.address;
      }
    }

    if (!finalCustName) {
      toast.error("Customer Name is required");
      return;
    }
    if (!finalCustPhone) {
      toast.error("Customer Phone Number is required");
      return;
    }
    if (!formPartName.trim()) {
      toast.error("Spare Part Name is required");
      return;
    }
    if (!formSalePrice || isNaN(Number(formSalePrice))) {
      toast.error("Valid Sale Price is required");
      return;
    }

    const newId = `SPT-${1000 + records.length + 1}`;
    const newRecord: PartSaleRecord = {
      id: newId,
      sl: String(records.length + 1).padStart(2, "0"),
      customerCategory: formCategoryType,
      customerName: finalCustName,
      customerPhone: finalCustPhone,
      customerAddress: finalCustAddress,
      partName: formPartName.trim(),
      partCategory: formPartCategory,
      salePrice: Number(formSalePrice),
      saleDate: formSaleDate,
      replacementDueDate: formDueDate,
      status: formStatus,
      notes: formNotes.trim(),
      isIndividualSaleWithoutProfile: formCategoryType === "Guest",
    };

    const updated = [newRecord, ...records];
    setRecords(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("service_parts_tracker_list", JSON.stringify(updated));
    }

    // Reset Form
    setFormCustName("");
    setFormCustPhone("");
    setFormCustAddress("");
    setFormPartName("");
    setFormSalePrice("");
    setFormNotes("");
    setIsAddDrawerOpen(false);

    toast.success(`Spare part sale recorded for ${newRecord.customerName} (${formCategoryType} Sale)`);
  };

  return (
    <AppShell
      title="Service Parts Tracker"
      subtitle="Track individual spare part sales, customer types & replacement due schedules"
      actions={
        <AddDrawer
          title="Sell Spare Part"
          open={isAddDrawerOpen}
          onOpenChange={setIsAddDrawerOpen}
          onSave={handleSaveRecord}
          onCancel={() => setIsAddDrawerOpen(false)}
          trigger={
            <Button size="sm" className="gap-1 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-sm" onClick={() => setIsAddDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              Sell Spare Part
            </Button>
          }
        >
          {/* Customer Category Picker */}
          <Field label="Customer Category" required>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setFormCategoryType("Guest");
                  setFormCustName("");
                  setFormCustPhone("");
                  setFormCustAddress("");
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-bold transition-all cursor-pointer",
                  formCategoryType === "Guest"
                    ? "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400 shadow-sm"
                    : "border-border/70 text-muted-foreground hover:bg-muted"
                )}
              >
                <User className="h-4 w-4" /> Guest / Counter Sale
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormCategoryType("Onboarded");
                  handleSelectOnboardedCustomer(onboardedAccounts[0].id);
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-bold transition-all cursor-pointer",
                  formCategoryType === "Onboarded"
                    ? "border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-400 shadow-sm"
                    : "border-border/70 text-muted-foreground hover:bg-muted"
                )}
              >
                <UserCheck className="h-4 w-4" /> Onboarded Customer
              </button>
            </div>
          </Field>

          {/* Customer Selection Fields */}
          {formCategoryType === "Onboarded" ? (
            <Field label="Select Onboarded Account" required>
              <Select value={formSelectedOnboarded} onValueChange={handleSelectOnboardedCustomer}>
                <SelectTrigger className="h-10 text-xs font-medium">
                  <SelectValue placeholder="Select account…" />
                </SelectTrigger>
                <SelectContent>
                  {onboardedAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id} className="text-xs">
                      {a.name} ({a.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : (
            <>
              <Field label="Guest Customer Name" required>
                <Input
                  placeholder="e.g. Ramesh Sharma"
                  value={formCustName}
                  onChange={(e) => setFormCustName(e.target.value)}
                />
              </Field>

              <Field label="Phone Number" required>
                <Input
                  placeholder="+91 98450 00000"
                  value={formCustPhone}
                  onChange={(e) => setFormCustPhone(e.target.value)}
                />
              </Field>

              <Field label="Customer Address / Location">
                <Input
                  placeholder="Door No, Street, Landmark, Area"
                  value={formCustAddress}
                  onChange={(e) => setFormCustAddress(e.target.value)}
                />
              </Field>
            </>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1 border-t">
            <Field label="Spare Part Name" required>
              <Input
                placeholder="e.g. 75 GPD RO Membrane"
                value={formPartName}
                onChange={(e) => setFormPartName(e.target.value)}
              />
            </Field>

            <Field label="Part Category" required>
              <Select value={formPartCategory} onValueChange={setFormPartCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Filters">Filters</SelectItem>
                  <SelectItem value="Cartridges">Cartridges</SelectItem>
                  <SelectItem value="Electrical / Pumps">Electrical / Pumps</SelectItem>
                  <SelectItem value="UV Sterilization">UV Sterilization</SelectItem>
                  <SelectItem value="Membranes">Membranes</SelectItem>
                  <SelectItem value="Fittings / Valves">Fittings / Valves</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Sale Price (₹)" required>
              <Input
                type="number"
                placeholder="1850"
                value={formSalePrice}
                onChange={(e) => setFormSalePrice(e.target.value)}
              />
            </Field>
            <Field label="Sale Date">
              <Input
                type="date"
                value={formSaleDate}
                onChange={(e) => setFormSaleDate(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Replacement Due Date">
              <Input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
              />
            </Field>
            <Field label="Initial Status">
              <Select value={formStatus} onValueChange={(val) => setFormStatus(val as ReplacementStatus)}>
                <SelectTrigger>
                  <SelectValue placeholder="Installed" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Installed">Installed</SelectItem>
                  <SelectItem value="Upcoming Due">Upcoming Due</SelectItem>
                  <SelectItem value="Due for Replacement">Due for Replacement</SelectItem>
                  <SelectItem value="Overdue">Overdue</SelectItem>
                  <SelectItem value="Follow-up Pending">Follow-up Pending</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Remarks / Notes">
            <Input
              placeholder="e.g. Counter sale receipt #8812"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
            />
          </Field>
        </AddDrawer>
      }
    >
      {/* Customer Category Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-2.5 shadow-[var(--shadow-elegant)]">
        <div className="flex items-center gap-1.5 rounded-lg border bg-muted/40 p-1">
          <button
            onClick={() => setCustomerTypeFilter("all")}
            className={cn(
              "flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
              customerTypeFilter === "all"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Users className="h-3.5 w-3.5" />
            All Sales ({counts.total})
          </button>

          <button
            onClick={() => setCustomerTypeFilter("onboarded")}
            className={cn(
              "flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
              customerTypeFilter === "onboarded"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Onboarded Accounts ({counts.onboarded})
          </button>

          <button
            onClick={() => setCustomerTypeFilter("guest")}
            className={cn(
              "flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
              customerTypeFilter === "guest"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <User className="h-3.5 w-3.5" />
            Guest / Counter Sales ({counts.guest})
          </button>
        </div>

        <div className="text-xs text-muted-foreground px-2">
          Showing <span className="font-bold text-foreground">{filtered.length}</span> spare part sales
        </div>
      </div>

      {/* Stat Summary Row */}
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <StatBlock label="Purchased / Installed" value={String(counts.installed)} icon={Wrench} />
        <StatBlock label="Upcoming Due" value={String(counts.upcoming)} icon={Clock} />
        <StatBlock label="Due for Replacement" value={String(counts.due)} icon={RefreshCw} />
        <StatBlock label="Overdue" value={String(counts.overdue)} icon={AlertTriangle} />
        <StatBlock label="Follow-up Pending" value={String(counts.followUp)} icon={Tag} />
        <StatBlock label="Completed" value={String(counts.completed)} icon={CheckCircle2} />
      </div>

      {/* Filter Section (Search + Status + Customized Date Range + View Mode Toggle) */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer name, phone, or spare part…"
              className="h-10 rounded-full border-border/70 pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            {/* View Mode Toggle (Table / Card) */}
            <div className="flex items-center gap-0.5 rounded-lg border border-border/70 bg-muted/40 p-0.5">
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
              >
                <List className="h-3.5 w-3.5" />
                Table
              </Button>
              <Button
                variant={viewMode === "card" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("card")}
                className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={3}
          onReset={() => {
            setStatusFilter("all");
            setDateFilterType("all");
            setCustomerTypeFilter("all");
            setCustomFromDate("");
            setCustomToDate("");
          }}
          customDateRange={
            dateFilterType === "custom" && (
              <>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">From Date</label>
                  <Input
                    type="date"
                    value={customFromDate}
                    onChange={(e) => setCustomFromDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold self-end pb-2">to</span>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">To Date</label>
                  <Input
                    type="date"
                    value={customToDate}
                    onChange={(e) => setCustomToDate(e.target.value)}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Tracker Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tracker Statuses ({counts.total})</SelectItem>
                <SelectItem value="installed">Installed ({counts.installed})</SelectItem>
                <SelectItem value="upcoming">Upcoming Due ({counts.upcoming})</SelectItem>
                <SelectItem value="due">Due for Replacement ({counts.due})</SelectItem>
                <SelectItem value="overdue">Overdue ({counts.overdue})</SelectItem>
                <SelectItem value="followup">Follow-up Pending ({counts.followUp})</SelectItem>
                <SelectItem value="completed">Replacement Completed ({counts.completed})</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Replacement Period">
            <Select value={dateFilterType} onValueChange={setDateFilterType}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Replacement Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Replacement Dates</SelectItem>
                <SelectItem value="this_month">Due This Month</SelectItem>
                <SelectItem value="next_month">Due Next Month</SelectItem>
                <SelectItem value="next_30_days">Due in Next 30 Days</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Account Category">
            <Select value={customerTypeFilter} onValueChange={(val: any) => setCustomerTypeFilter(val)}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Customer Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Account Types</SelectItem>
                <SelectItem value="onboarded">Onboarded Customers ({counts.onboarded})</SelectItem>
                <SelectItem value="guest">Guest / Individual Buyers ({counts.guest})</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* TABLE VIEW */}
      {viewMode === "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">SL.No</th>
                  <th className="px-4 py-3">Record ID</th>
                  <th className="px-4 py-3">Customer Category & Details</th>
                  <th className="px-4 py-3">Purchased Spare Part</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Sale Date</th>
                  <th className="px-4 py-3">Replacement Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                    <td className="px-4 py-4 text-muted-foreground">{r.sl}</td>
                    <td className="px-4 py-4">
                      <span className="font-semibold text-primary">{r.id}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 mb-1">
                        {r.customerCategory === "Onboarded" ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-400">
                            <UserCheck className="h-3 w-3" /> Onboarded
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                            <User className="h-3 w-3" /> Guest Sale
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-foreground">{r.customerName}</div>
                      <div className="text-xs text-muted-foreground">{r.customerPhone}</div>
                      <div className="text-xs text-muted-foreground/70 truncate max-w-[220px]">
                        {r.customerAddress || "No address specified"}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-foreground">{r.partName}</div>
                      <div className="text-xs text-muted-foreground">{r.partCategory}</div>
                    </td>
                    <td className="px-4 py-4 font-semibold text-foreground">₹{r.salePrice.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-4 tabular-nums text-muted-foreground">
                      {new Date(r.saleDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-4 tabular-nums font-medium text-foreground">
                      {new Date(r.replacementDueDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={statusToneMap[r.status]}>{r.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1 cursor-pointer"
                        onClick={() => setSelectedRecord(r)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
                {paginatedRecords.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-10 text-center text-muted-foreground">
                      No spare part records found matching your filters.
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

      {/* CARD VIEW */}
      {viewMode === "card" && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <Card
              key={r.id}
              className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedRecord(r)}
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      {r.customerCategory === "Onboarded" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-400">
                          <UserCheck className="h-3 w-3" /> Onboarded
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                          <User className="h-3 w-3" /> Guest Sale
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-primary">{r.id}</span>
                    <div className="font-bold text-foreground mt-0.5">{r.customerName}</div>
                    <div className="text-xs text-muted-foreground">{r.customerPhone}</div>
                  </div>
                  <StatusBadge tone={statusToneMap[r.status]}>{r.status}</StatusBadge>
                </div>

                <div className="rounded-lg border bg-muted/20 p-2.5 space-y-1 text-xs">
                  <div className="font-semibold text-foreground">{r.partName}</div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Category: {r.partCategory}</span>
                    <span className="font-bold text-foreground">₹{r.salePrice.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Sale Date</span>
                    <span className="font-medium text-foreground">{r.saleDate}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Replacement Due</span>
                    <span className="font-bold text-foreground">{r.replacementDueDate}</span>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1">
                    <Eye className="h-3.5 w-3.5" /> View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full p-10 text-center text-muted-foreground">
              No spare part records found matching your filters.
            </div>
          )}
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selectedRecord} onOpenChange={(open) => !open && setSelectedRecord(null)}>
        <DialogContent className="sm:max-w-md p-5 bg-card border-border">
          {selectedRecord && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-base font-bold text-foreground">
                    Spare Part Sale — {selectedRecord.id}
                  </DialogTitle>
                  {selectedRecord.customerCategory === "Onboarded" ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                      <UserCheck className="h-3.5 w-3.5" /> Onboarded Account
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                      <User className="h-3.5 w-3.5" /> Guest / Counter Sale
                    </span>
                  )}
                </div>
                <DialogDescription className="text-xs text-muted-foreground mt-1">
                  {selectedRecord.customerCategory === "Onboarded"
                    ? "Spare part sold to registered onboarded customer account"
                    : "Individual counter purchase without full account profile"}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border bg-muted/30 p-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Customer Name:</span>
                  <span className="font-bold text-foreground">{selectedRecord.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Phone:</span>
                  <span className="font-semibold text-foreground">{selectedRecord.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Address:</span>
                  <span className="font-medium text-foreground text-right max-w-[200px]">
                    {selectedRecord.customerAddress || "N/A"}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border p-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Spare Part:</span>
                  <span className="font-bold text-primary">{selectedRecord.partName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Category:</span>
                  <span className="font-medium text-foreground">{selectedRecord.partCategory}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Sale Price:</span>
                  <span className="font-bold text-foreground">₹{selectedRecord.salePrice.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Sale Date:</span>
                  <span className="font-medium text-foreground">{selectedRecord.saleDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Replacement Due:</span>
                  <span className="font-bold text-foreground">{selectedRecord.replacementDueDate}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t">
                  <span className="text-muted-foreground font-medium">Status:</span>
                  <StatusBadge tone={statusToneMap[selectedRecord.status]}>{selectedRecord.status}</StatusBadge>
                </div>
              </div>

              {selectedRecord.notes && (
                <div className="text-xs text-muted-foreground bg-muted/20 p-2.5 rounded-md border">
                  <span className="font-bold text-foreground">Notes: </span>
                  {selectedRecord.notes}
                </div>
              )}

              <div className="flex gap-2 justify-end pt-2 flex-wrap">
                {selectedRecord.customerCategory === "Onboarded" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50"
                    onClick={() => {
                      const matchingAccount = onboardedAccounts.find(
                        (acc) => acc.name === selectedRecord.customerName || acc.phone === selectedRecord.customerPhone
                      );
                      const onboardedCustId = matchingAccount ? matchingAccount.id : "CUS-1001";
                      router.navigate({ to: "/customers/$id", params: { id: onboardedCustId } });
                      setSelectedRecord(null);
                    }}
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Open Profile
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50"
                    onClick={() => {
                      router.navigate({ 
                        to: "/guests/$phone", 
                        params: { phone: selectedRecord.customerPhone } 
                      });
                      setSelectedRecord(null);
                    }}
                  >
                    <User className="h-3.5 w-3.5" /> View Profile
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1 text-xs font-bold"
                  onClick={() => toast.success(`Calling ${selectedRecord.customerPhone}...`)}
                >
                  <Phone className="h-3.5 w-3.5" /> Call Customer
                </Button>
                <Button
                  size="sm"
                  className="gap-1 text-xs font-bold"
                  onClick={() => {
                    toast.success(`Replacement follow-up logged for ${selectedRecord.customerName}`);
                    setSelectedRecord(null);
                  }}
                >
                  Log Follow-up
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function StatBlock({ label, value, icon: Icon }: { label: string; value: string; icon: any }) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground truncate">{label}</div>
            <div className="mt-1 text-2xl font-bold tracking-tight">{value}</div>
          </div>
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

