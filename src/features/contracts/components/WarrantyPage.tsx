import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { PaginationBar, StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BadgeCheck,
  AlertTriangle,
  ShieldOff,
  Package,
  Search,
  Download,
  Eye,
  Building,
  Phone,
  User,
  Calendar,
  FileText,
  Loader2,
  Wrench,
} from "lucide-react";
import { FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, formatFilterDateLabel, TableSortHeader, getSortChipLabel, compareSortValues, type TableSortOrder, type ActiveFilterChipItem } from "@/components/shared";
import { customerWarrantyService } from "@/features/customers/services/customer-warranty.service";
import type {
  OrganizationWarrantyItem,
  OrganizationWarrantiesSummary,
} from "@/types/customer-warranty.types";

function tone(s: string): StatusTone {
  return s === "Active" ? "success" : s === "Expiring" ? "warning" : "destructive";
}

export function WarrantyPage() {
  const router = useRouter();
  const [items, setItems] = useState<OrganizationWarrantyItem[]>([]);
  const [summary, setSummary] = useState<OrganizationWarrantiesSummary>({
    activeCount: 0,
    expiringCount: 0,
    expiredCount: 0,
    totalRegisteredProducts: 0,
    allCount: 0,
  });
  const [overview, setOverview] = useState<{
    activeCount: number;
    expiringCount: number;
    expiredCount: number;
    totalRegisteredCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"purchaseDate" | "endDate" | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [viewWarranty, setViewWarranty] = useState<OrganizationWarrantyItem | null>(null);
  const [warrantyTab, setWarrantyTab] = useState<"all" | "expired">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setCurrentPage(1);
  }, [items.length, searchTerm, statusFilter, categoryFilter, productFilter, warrantyTab, periodFilter]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of items) {
      const cat = (row as { productCategoryName?: string | null }).productCategoryName;
      if (cat && cat.trim()) set.add(cat.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const productOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of items) {
      if (row.productName && row.productName.trim()) set.add(row.productName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredByCatAndProduct = useMemo(() => {
    return items.filter((row) => {
      const rowCat = (row as { productCategoryName?: string | null }).productCategoryName || "";
      if (categoryFilter !== "all" && rowCat.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (productFilter !== "all" && (row.productName || "").toLowerCase() !== productFilter.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [items, categoryFilter, productFilter]);

  const sortedItems = useMemo(() => {
    if (!sortBy || !sortOrder) return filteredByCatAndProduct;
    return [...filteredByCatAndProduct].sort((a, b) => {
      const valA = sortBy === "purchaseDate" ? a.purchaseDate || a.startDate : a.endDate;
      const valB = sortBy === "purchaseDate" ? b.purchaseDate || b.startDate : b.endDate;
      return compareSortValues(valA, valB, sortOrder, "date");
    });
  }, [filteredByCatAndProduct, sortBy, sortOrder]);

  const paginatedItems = useMemo(() => {
    const totalPages = Math.ceil(sortedItems.length / pageSize) || 1;
    const activePage = Math.min(currentPage, totalPages);
    const start = (activePage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, currentPage, pageSize]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (productFilter !== "all" ? 1 : 0) +
    (periodFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setProductFilter("all");
    setPeriodFilter("all");
    setCustomStart("");
    setCustomEnd("");
    setSortBy(null);
    setSortOrder(null);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("all"),
      });
    }
    if (categoryFilter !== "all") {
      chips.push({
        id: "categoryFilter",
        label: "Category",
        value: categoryFilter,
        onRemove: () => setCategoryFilter("all"),
      });
    }
    if (productFilter !== "all") {
      chips.push({
        id: "productFilter",
        label: "Product",
        value: productFilter,
        onRemove: () => setProductFilter("all"),
      });
    }
    if (periodFilter !== "all") {
      chips.push({
        id: "periodFilter",
        label: "Expiry Period",
        value: formatFilterDateLabel(periodFilter, customStart, customEnd),
        onRemove: () => {
          setPeriodFilter("all");
          setCustomStart("");
          setCustomEnd("");
        },
      });
    }
    if (sortBy && sortOrder) {
      chips.push({
        id: "sortOrder",
        label: sortBy === "purchaseDate" ? "Purchase Date" : "Expiry Date",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
        },
      });
    }
    return chips;
  }, [statusFilter, categoryFilter, productFilter, periodFilter, customStart, customEnd, sortBy, sortOrder]);

  // Fetch live organization warranties from API
  useEffect(() => {
    let isMounted = true;

    const fetchWarranties = async () => {
      try {
        setLoading(true);
        const effStatus = warrantyTab === "expired" ? "Expired" : statusFilter !== "all" ? statusFilter : undefined;
        const [resResult, overviewResult] = await Promise.allSettled([
          customerWarrantyService.getOrganizationWarranties({
            status: effStatus,
            period: periodFilter !== "all" ? periodFilter : undefined,
            startDate: periodFilter === "custom" && customStart ? customStart : undefined,
            endDate: periodFilter === "custom" && customEnd ? customEnd : undefined,
            search: searchTerm.trim() || undefined,
          }),
          customerWarrantyService.getOverview(),
        ]);

        if (isMounted) {
          if (resResult.status === "fulfilled") {
            setItems(resResult.value.items || []);
            if (resResult.value.summary) {
              setSummary(resResult.value.summary);
            }
          } else {
            throw resResult.reason;
          }
          if (overviewResult.status === "fulfilled") {
            setOverview(overviewResult.value);
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          console.error("Failed to load organization warranties", err);
          toast.error("Failed to load warranty records from server");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(() => {
      fetchWarranties();
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [statusFilter, periodFilter, customStart, customEnd, warrantyTab, searchTerm]);

  const handleOpenCustomerProfile = (customerId: string) => {
    if (customerId) {
      setViewWarranty(null);
      router.navigate({ to: "/customers/$id", params: { id: customerId } });
    } else {
      toast.error("Customer ID is missing for this warranty");
    }
  };

  const handleConvertToAMC = (row: OrganizationWarrantyItem) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", row.customerName);
      sessionStorage.setItem("amc_prefill_product", row.productName);
      sessionStorage.setItem("amc_prefill_value", "8000");
      sessionStorage.setItem("amc_prefill_plan", "Gold");
    }
    setViewWarranty(null);
    router.navigate({ to: "/amc/new" });
  };

  const handleWhatsAppReminder = (row: OrganizationWarrantyItem) => {
    const message = `Hello ${row.customerName},\n\nThis is a friendly reminder from Synergy Sales & Service that the warranty for your product (${row.productName}) registered under reference ${row.warrantyReference} is expiring on ${row.endDate}.\n\nWe recommend renewing your coverage or converting to an Annual Maintenance Contract (AMC) to ensure uninterrupted service support.\n\nPlease let us know if you would like to proceed.\n\nThank you!`;
    const sanitizedPhone = (row.customerPhone || "").replace(/[^0-9]/g, "");
    const finalPhone = sanitizedPhone.length === 10 ? `91${sanitizedPhone}` : sanitizedPhone;
    const url = `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <AppShell
      title="Warranty Management"
    >
      {/* Dynamic Print Stylesheet injected inline */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          main, .no-print, header, nav, footer, sidebar, .app-header {
            display: none !important;
          }
          .print-area {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .print-area table {
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .print-area th, .print-area td {
            border: 1px solid #e2e8f0 !important;
            padding: 8px !important;
            font-size: 10px !important;
          }
          .print-area * {
            color: black !important;
          }
        }
      `}</style>

      {/* Overview stats (Hidden in Print) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 no-print">
        <StatCard
          label="Active Warranties"
          value={(overview?.activeCount ?? summary.activeCount).toLocaleString()}
          icon={BadgeCheck}
          tone="success"
        />
        <StatCard
          label="Expiring (30d)"
          value={(overview?.expiringCount ?? summary.expiringCount).toLocaleString()}
          hint="Reach out for AMC"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Expired"
          value={(overview?.expiredCount ?? summary.expiredCount).toLocaleString()}
          hint="Upsell opportunity"
          icon={ShieldOff}
          tone="destructive"
        />
        <StatCard
          label="Registered Products"
          value={(overview?.totalRegisteredCount ?? summary.totalRegisteredProducts).toLocaleString()}
          icon={Package}
          tone="primary"
        />
      </div>

      {/* Warranty Category Tabs */}
      <div className="mt-6 no-print">
        <Tabs
          value={warrantyTab}
          onValueChange={(v) => {
            if (v === "all" || v === "expired") {
              setWarrantyTab(v);
            }
          }}
        >
          <TabsList className="grid w-full grid-cols-2 md:w-[360px]">
            <TabsTrigger value="all" className="font-semibold text-xs py-2 cursor-pointer">
              All Agreements ({summary.allCount})
            </TabsTrigger>
            <TabsTrigger value="expired" className="font-semibold text-xs py-2 cursor-pointer">
              Expired ({summary.expiredCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Filter and Search Section (Hidden in Print) */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 no-print">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by serial, customer, product or phone…"
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            <Button
              variant="outline"
              onClick={handleExportPDF}
              className="h-9 gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4 text-primary" />
              Export to PDF
            </Button>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={handleResetFilters}
          cols={periodFilter === "custom" ? 3 : 2}
        >
          <FilterField label="Status">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Expiring">Expiring</option>
              <option value="Expired">Expired</option>
            </select>
          </FilterField>

          <FilterField label="Category">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Product">
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Products</option>
              {productOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Expiry Period">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
            >
              <option value="all">All Expiry Times</option>
              <option value="today">Expires: Today</option>
              <option value="week">Expires: This Week</option>
              <option value="past_month">Expires: Past Month</option>
              <option value="next_month">Expires: Next Month</option>
              <option value="custom">Expires: Custom Date</option>
            </select>
          </FilterField>

          {periodFilter === "custom" && (
            <FilterField label="Custom Date Range">
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  className="h-9 text-xs bg-background"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  className="h-9 text-xs bg-background"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
            </FilterField>
          )}
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* Result Count Banner (Hidden in Print) */}
      <div className="flex items-center justify-between mt-6 mb-3 no-print bg-primary/5 border border-primary/10 rounded-lg py-2 px-4 shadow-sm">
        <span className="text-xs font-bold text-slate-700">
          Filtered Warranty List
        </span>
        <Badge className="bg-primary hover:bg-primary text-primary-foreground font-black text-xs px-2.5 py-0.5 shadow-sm">
          {sortedItems.length} {sortedItems.length === 1 ? "Record" : "Records"} Found
        </Badge>
      </div>

      {/* Custom Data Grid Table (Hidden in Print) */}
      <div className="border border-border/70 rounded-xl overflow-hidden shadow-[var(--shadow-elegant)] bg-card no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-muted/40 border-b border-border font-bold text-muted-foreground">
                <th className="p-4 w-12 text-center">S.No</th>
                <th className="p-4">Warranty ID</th>
                <th className="p-4">Customer Details</th>
                <th className="p-4">Billing Address</th>
                <th className="p-4">Product Name</th>
                <th className="p-4 text-center">Services</th>
                <th className="p-4">
                  <TableSortHeader
                    label="Purchase Date"
                    sortKey="purchaseDate"
                    activeSortBy={sortBy}
                    activeSortOrder={sortOrder}
                    onSort={(key, order) => {
                      setSortBy(key as "purchaseDate" | "endDate");
                      setSortOrder(order);
                      setCurrentPage(1);
                    }}
                  />
                </th>
                <th className="p-4">
                  <TableSortHeader
                    label="Expiry Date"
                    sortKey="endDate"
                    activeSortBy={sortBy}
                    activeSortOrder={sortOrder}
                    onSort={(key, order) => {
                      setSortBy(key as "purchaseDate" | "endDate");
                      setSortOrder(order);
                      setCurrentPage(1);
                    }}
                  />
                </th>
                <th className="p-4 text-right">Days Left</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 w-20 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-muted-foreground text-xs">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>Loading warranty agreements...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedItems.length > 0 ? (
                paginatedItems.map((row, idx) => (
                  <tr key={row.customerProductId} className="hover:bg-muted/15 transition-colors">
                    <td className="p-4 text-center text-slate-400 font-medium">{(Math.min(currentPage, Math.ceil(items.length / pageSize) || 1) - 1) * pageSize + idx + 1}</td>
                    <td className="p-4 font-mono font-bold text-slate-700">{row.warrantyReference}</td>
                    <td className="p-4">
                      <div className="font-bold text-foreground">{row.customerName}</div>
                      {row.customerPhone && (
                        <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3 shrink-0" />
                          {row.customerPhone}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-muted-foreground font-medium max-w-[200px] truncate">
                      {row.customerAddress || "—"}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800">{row.productName}</div>
                      {((row as { productCategoryName?: string | null }).productCategoryName) && (
                        <div className="text-[11px] text-muted-foreground">
                          {(row as { productCategoryName?: string | null }).productCategoryName}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        <Wrench className="h-3 w-3 text-slate-500" />
                        {row.servicesRatio}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500 font-medium">
                      {row.purchaseDate || row.startDate || "—"}
                    </td>
                    <td className="p-4 text-slate-500 font-medium">{row.endDate || "—"}</td>
                    <td className="p-4 text-right font-bold">
                      <span
                        className={
                          row.daysRemaining < 30
                            ? "text-destructive"
                            : row.daysRemaining < 90
                            ? "text-warning-foreground"
                            : "text-slate-600"
                        }
                      >
                        {row.daysRemaining > 0
                          ? `${row.daysRemaining}d`
                          : `${Math.abs(row.daysRemaining)}d ago`}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <StatusBadge tone={tone(row.status)}>{row.status}</StatusBadge>
                    </td>
                    <td className="p-4 text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setViewWarranty(row)}
                        className="h-7 text-[10px] font-extrabold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs gap-1"
                      >
                        <Eye className="h-3 w-3 text-primary" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-muted-foreground text-xs italic">
                    No warranty records match your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={items.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Printable Report View (Visible only during print) */}
      <div className="hidden print-area p-8 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-black tracking-tight">SYNERGY SALES & SERVICE</h1>
          <p className="text-sm font-semibold text-slate-500 mt-1">PRODUCT WARRANTY LIFECYCLE REPORT</p>
          <div className="text-xs text-slate-400 mt-2 flex justify-between">
            <span>Generated Date: {new Date().toLocaleDateString()}</span>
            <span>Total Records: {items.length}</span>
          </div>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border border-slate-200 font-bold text-slate-700">
              <th className="p-2 border border-slate-200 w-12 text-center">S.No</th>
              <th className="p-2 border border-slate-200">Ref ID</th>
              <th className="p-2 border border-slate-200">Customer</th>
              <th className="p-2 border border-slate-200">Phone</th>
              <th className="p-2 border border-slate-200">Address</th>
              <th className="p-2 border border-slate-200">Product</th>
              <th className="p-2 border border-slate-200 text-center">Services</th>
              <th className="p-2 border border-slate-200">Purchase Date</th>
              <th className="p-2 border border-slate-200">Expiry Date</th>
              <th className="p-2 border border-slate-200 text-right">Days Left</th>
              <th className="p-2 border border-slate-200 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((row, idx) => (
              <tr key={row.customerProductId}>
                <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                <td className="p-2 border border-slate-200 font-mono">{row.warrantyReference}</td>
                <td className="p-2 border border-slate-200 font-bold">{row.customerName}</td>
                <td className="p-2 border border-slate-200">{row.customerPhone || "—"}</td>
                <td className="p-2 border border-slate-200">{row.customerAddress || "—"}</td>
                <td className="p-2 border border-slate-200">{row.productName}</td>
                <td className="p-2 border border-slate-200 text-center font-mono">{row.servicesRatio}</td>
                <td className="p-2 border border-slate-200">{row.purchaseDate || row.startDate || "—"}</td>
                <td className="p-2 border border-slate-200">{row.endDate || "—"}</td>
                <td className="p-2 border border-slate-200 text-right">
                  {row.daysRemaining > 0 ? `${row.daysRemaining}d` : `${Math.abs(row.daysRemaining)}d ago`}
                </td>
                <td className="p-2 border border-slate-200 text-center font-bold">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* View Details Dialog modal */}
      {viewWarranty && (
        <Dialog open={!!viewWarranty} onOpenChange={() => setViewWarranty(null)}>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="font-black text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Warranty Details
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2 text-slate-800">
              
              {/* Id Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                    Warranty Reference
                  </span>
                  <span className="text-sm font-mono font-extrabold text-foreground">
                    {viewWarranty.warrantyReference}
                  </span>
                </div>
                <StatusBadge tone={tone(viewWarranty.status)}>{viewWarranty.status}</StatusBadge>
              </div>

              {/* Info Grid */}
              <div className="space-y-3.5 text-xs">
                
                <div className="flex gap-2">
                  <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Customer Name</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.customerName}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Contact Phone</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.customerPhone || "—"}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Billing Address</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.customerAddress || "—"}</span>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Package className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Product Register</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.productName}</span>
                    {viewWarranty.serialNumber && (
                      <span className="text-[10px] text-muted-foreground font-mono block mt-0.5">
                        Serial #: {viewWarranty.serialNumber}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Purchase Date</span>
                      <span className="font-semibold text-slate-900">
                        {viewWarranty.purchaseDate || viewWarranty.startDate || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Expiry Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.endDate || "—"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Wrench className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Warranty Period</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.warrantyPeriod || "—"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Completed Services</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.servicesRatio}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 mt-2 flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">Days Remaining</span>
                  <span
                    className={`font-black text-sm ${
                      viewWarranty.daysRemaining < 30 ? "text-destructive" : "text-primary"
                    }`}
                  >
                    {viewWarranty.daysRemaining > 0
                      ? `${viewWarranty.daysRemaining} Days`
                      : `${Math.abs(viewWarranty.daysRemaining)} Days Ago (Expired)`}
                  </span>
                </div>

                {/* WhatsApp Reminder Section */}
                {viewWarranty.status === "Expired" && (
                  <div className="bg-green-50/50 border border-green-200/60 rounded-lg p-3 mt-2 flex flex-col gap-2 no-print">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-green-800 flex items-center gap-1">
                        <svg className="h-4 w-4 fill-green-600 shrink-0" viewBox="0 0 24 24">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                        </svg>
                        WhatsApp Reminder
                      </span>
                      <span className="text-[10px] text-green-700 font-extrabold bg-green-100/50 px-1.5 py-0.5 rounded uppercase">
                        Direct API
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">
                      Pre-fills customer name, product, and expiry date. Opens WhatsApp chat instantly.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleWhatsAppReminder(viewWarranty)}
                      className="h-8 border-green-300 bg-white text-green-800 hover:bg-green-50 font-black text-xs gap-1.5 mt-1 cursor-pointer w-full shadow-xs"
                    >
                      <svg className="h-3.5 w-3.5 fill-green-600" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                      </svg>
                      Send Reminder Message
                    </Button>
                  </div>
                )}

                {/* Redirect Buttons */}
                {viewWarranty.customerId ? (
                  <div className="flex gap-2 pt-4 border-t mt-4">
                    <Button
                      onClick={() => handleOpenCustomerProfile(viewWarranty.customerId)}
                      className="flex-1 text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white h-9 cursor-pointer shadow-xs gap-1.5"
                    >
                      <User className="h-3.5 w-3.5" />
                      Customer Profile
                    </Button>
                    <Button
                      onClick={() => handleConvertToAMC(viewWarranty)}
                      className="flex-1 text-xs font-bold bg-primary hover:bg-primary/95 text-primary-foreground h-9 cursor-pointer shadow-xs gap-1.5"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Convert to AMC
                    </Button>
                  </div>
                ) : (
                  <div className="pt-3 border-t mt-4 text-[11px] text-muted-foreground text-center">
                    Direct B2C invoice warranty (no customer profile created).
                  </div>
                )}

              </div>

            </div>
          </DialogContent>
        </Dialog>
      )}

    </AppShell>
  );
}
