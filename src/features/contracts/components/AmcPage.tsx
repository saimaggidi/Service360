import { useRouter, useRouterState } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  PaginationBar,
  StatCard,
  StatusBadge,
  type StatusTone,
} from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ShieldCheck,
  IndianRupee,
  AlertTriangle,
  CalendarClock,
  Plus,
  Search,
  Download,
  Eye,
  Building,
  Phone,
  User,
  Calendar,
  FileText,
  BadgeCheck,
  Package,
  Loader2,
  Wrench,
  Clock,
  CheckCircle2,
  RefreshCw,
  Upload,
} from "lucide-react";
import { hasPermission } from "@/lib/permissions";
import { AmcBulkImportDialog } from "./AmcBulkImportDialog";
import { FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, formatFilterDateLabel, TableSortHeader, getSortChipLabel, compareSortValues, type TableSortOrder, type ActiveFilterChipItem } from "@/components/shared";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import type { CustomerAmcContractItem, AmcServiceVisit } from "@/types/amc-contract.types";

function tone(s: string): StatusTone {
  switch (s) {
    case "Active":
      return "success";
    case "Scheduled":
      return "info";
    case "Expiring":
      return "warning";
    case "Expired":
    case "Cancelled":
      return "destructive";
    default:
      return "muted";
  }
}

function visitStatusTone(s: string): StatusTone {
  switch (s) {
    case "Completed":
      return "success";
    case "In Progress":
      return "info";
    case "Assigned":
    case "Upcoming":
      return "warning";
    case "Cancelled":
      return "destructive";
    default:
      return "muted";
  }
}

export function AmcPage() {
  const router = useRouter();
  const [contracts, setContracts] = useState<CustomerAmcContractItem[]>([]);
  const [overview, setOverview] = useState<{
    activeCount: number;
    expiringCount: number;
    expiredCount: number;
    totalRegisteredCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter and search states
  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [searchTerm, setSearchTerm] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("search") ?? "" : "",
  );
  useEffect(() => {
    const s = new URLSearchParams(routerSearchStr).get("search");
    if (s !== null) setSearchTerm(s);
  }, [routerSearchStr]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"startDate" | "endDate" | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [viewAMC, setViewAMC] = useState<CustomerAmcContractItem | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [renewalsPage, setRenewalsPage] = useState(1);
  const [renewalsPageSize, setRenewalsPageSize] = useState(25);
  const [visitsPage, setVisitsPage] = useState(1);
  const [visitsPageSize, setVisitsPageSize] = useState(25);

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
    setCurrentPage(1);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => {
          setStatusFilter("all");
          setCurrentPage(1);
        },
      });
    }
    if (categoryFilter !== "all") {
      chips.push({
        id: "categoryFilter",
        label: "Category",
        value: categoryFilter,
        onRemove: () => {
          setCategoryFilter("all");
          setCurrentPage(1);
        },
      });
    }
    if (productFilter !== "all") {
      chips.push({
        id: "productFilter",
        label: "Product",
        value: productFilter,
        onRemove: () => {
          setProductFilter("all");
          setCurrentPage(1);
        },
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
          setCurrentPage(1);
        },
      });
    }
    if (sortBy && sortOrder) {
      chips.push({
        id: "sortOrder",
        label: sortBy === "startDate" ? "Start Date" : "Expiry Date",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
        },
      });
    }
    return chips;
  }, [statusFilter, categoryFilter, productFilter, periodFilter, customStart, customEnd, sortBy, sortOrder]);

  // Fetch live AMC contracts from backend API
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const fetchContracts = async () => {
      try {
        const [res, overviewRes] = await Promise.allSettled([
          amcContractService.listContracts({
            status: statusFilter !== "all" ? statusFilter : undefined,
            search: searchTerm.trim() || undefined,
            page: 1,
            limit: 100,
          }),
          amcContractService.getOverview(),
        ]);

        if (isMounted) {
          if (overviewRes.status === "fulfilled") {
            setOverview(overviewRes.value);
          }
          if (res.status === "fulfilled" && res.value?.items && Array.isArray(res.value.items)) {
            setContracts(res.value.items);
          } else {
            // Check any local contracts created in this session
            const localRaw = typeof window !== "undefined" ? localStorage.getItem("amc_plans_list") : null;
            if (localRaw) {
              try {
                const parsed = JSON.parse(localRaw);
                if (Array.isArray(parsed)) {
                  const mapped: CustomerAmcContractItem[] = parsed.map((p) => ({
                    amcContractId: p.id || String(Math.random()),
                    organizationId: "",
                    contractNumber: p.id || "AMC-001",
                    customerId: p.customerId || "",
                    customerName: p.customer || "Customer",
                    customerPhone: p.phone || null,
                    customerAddress: p.address || null,
                    customerProductId: p.customerProductId || "",
                    productName: p.product || "Equipment",
                    serialNumber: p.serial || null,
                    amcPlanId: "",
                    planName: p.plan || "AMC Plan",
                    invoiceId: null,
                    invoiceNumber: p.invoiceNumber || null,
                    startDate: p.start || new Date().toISOString().split("T")[0],
                    endDate: p.expiry || new Date().toISOString().split("T")[0],
                    basePrice: Number(p.value || 0),
                    taxAmount: 0,
                    discountAmount: 0,
                    grandTotal: Number(p.value || 0),
                    amountPaid: Number(p.amountPaid || p.value || 0),
                    balanceDue: Number(p.balanceDue || 0),
                    totalVisits: 4,
                    completedVisits: 0,
                    visitsRatio: p.visits || "0/4",
                    daysRemaining: p.days ?? 30,
                    status: p.status || "Active",
                    paymentMethod: p.paymentMethod || null,
                    dueDate: p.dueDate || null,
                    notes: null,
                    visits: [],
                    createdDate: Date.now(),
                    updatedDate: Date.now(),
                  }));
                  setContracts(mapped);
                } else {
                  setContracts([]);
                }
              } catch {
                setContracts([]);
              }
            } else {
              setContracts([]);
            }
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          console.warn("Failed to load AMC contracts from API:", err);
          setContracts([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchContracts();

    return () => {
      isMounted = false;
    };
  }, [statusFilter, searchTerm]);

  // Compute live summary stats from GET /api/amc-contracts/overview with fallback to contracts
  const activeCount = overview?.activeCount ?? contracts.filter((a) => a.status === "Active").length;
  const expiringCount =
    overview?.expiringCount ??
    contracts.filter((a) => {
      if (a.status === "Expired" || a.status === "Cancelled") return false;
      return a.daysRemaining > 0 && a.daysRemaining <= 30;
    }).length;
  const expiredCount = overview?.expiredCount ?? contracts.filter((a) => a.status === "Expired").length;
  const totalRegisteredCount = overview?.totalRegisteredCount ?? contracts.length;

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of contracts) {
      const cat = (c as { productCategoryName?: string | null }).productCategoryName;
      if (cat && cat.trim()) set.add(cat.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [contracts]);

  const productOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of contracts) {
      if (c.productName && c.productName.trim()) set.add(c.productName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [contracts]);

  // Filtered rows for main table
  const filteredRows = useMemo(() => {
    return contracts.filter((row) => {
      const matchesSearch =
        !searchTerm ||
        (row.customerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (row.customerPhone || "").includes(searchTerm) ||
        (row.productName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (row.contractNumber || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || row.status.toLowerCase() === statusFilter.toLowerCase();

      const rowCat = (row as { productCategoryName?: string | null }).productCategoryName || "";
      const matchesCategory =
        categoryFilter === "all" || rowCat.toLowerCase() === categoryFilter.toLowerCase();

      const matchesProduct =
        productFilter === "all" || (row.productName || "").toLowerCase() === productFilter.toLowerCase();

      let matchesPeriod = true;
      if (periodFilter !== "all" && row.endDate) {
        const expDate = new Date(row.endDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (periodFilter === "today") {
          const expDateStr = expDate.toISOString().split("T")[0];
          const todayStr = today.toISOString().split("T")[0];
          matchesPeriod = expDateStr === todayStr;
        } else if (periodFilter === "week") {
          const startOfWeek = new Date();
          startOfWeek.setDate(today.getDate() - today.getDay());
          const endOfWeek = new Date();
          endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
          matchesPeriod = expDate >= startOfWeek && expDate <= endOfWeek;
        } else if (periodFilter === "past_month") {
          const pastMonth = new Date();
          pastMonth.setDate(today.getDate() - 30);
          matchesPeriod = expDate >= pastMonth && expDate <= today;
        } else if (periodFilter === "next_month") {
          const nextMonth = new Date();
          nextMonth.setDate(today.getDate() + 30);
          matchesPeriod = expDate >= today && expDate <= nextMonth;
        } else if (periodFilter === "custom" && customStart && customEnd) {
          const start = new Date(customStart);
          const end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
          matchesPeriod = expDate >= start && expDate <= end;
        }
      }

      return matchesSearch && matchesStatus && matchesCategory && matchesProduct && matchesPeriod;
    });
  }, [contracts, searchTerm, statusFilter, categoryFilter, productFilter, periodFilter, customStart, customEnd]);

  const sortedRows = useMemo(() => {
    if (!sortBy || !sortOrder) return filteredRows;
    return [...filteredRows].sort((a, b) =>
      compareSortValues(a[sortBy], b[sortBy], sortOrder, "date")
    );
  }, [filteredRows, sortBy, sortOrder]);

  // Pagination bounds
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, sortedRows.length);
  const paginatedRows = useMemo(() => sortedRows.slice(startIndex, endIndex), [sortedRows, startIndex, endIndex]);
  const totalPages = Math.ceil(sortedRows.length / pageSize) || 1;

  // Flattened upcoming service visits across all contracts
  const upcomingVisits = useMemo(() => {
    const list: Array<{
      visitId: string;
      visitNumber: string;
      sequenceNumber: number;
      scheduledDate: string;
      contractNumber: string;
      customerName: string;
      productName: string;
      serviceType: string;
      technicianName: string | null;
      status: string;
    }> = [];

    for (const c of contracts) {
      for (const v of c.visits || []) {
        if (v.status !== "Completed" && v.status !== "Cancelled") {
          list.push({
            visitId: v.amcServiceVisitId,
            visitNumber: v.visitNumber,
            sequenceNumber: v.sequenceNumber,
            scheduledDate: v.scheduledDate,
            contractNumber: c.contractNumber,
            customerName: c.customerName || "Customer",
            productName: c.productName || "Equipment",
            serviceType: v.serviceType,
            technicianName: v.technicianName,
            status: v.status,
          });
        }
      }
    }

    return list.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  }, [contracts]);

  // Expiring and expired contracts for the Renewals tab
  const renewalRows = useMemo(() => {
    return contracts.filter((c) => c.status === "Expiring" || c.status === "Expired");
  }, [contracts]);

  const paginatedRenewals = useMemo(() => {
    const total = Math.ceil(renewalRows.length / renewalsPageSize) || 1;
    const active = Math.min(renewalsPage, total);
    const start = (active - 1) * renewalsPageSize;
    return renewalRows.slice(start, start + renewalsPageSize);
  }, [renewalRows, renewalsPage, renewalsPageSize]);

  const paginatedVisits = useMemo(() => {
    const total = Math.ceil(upcomingVisits.length / visitsPageSize) || 1;
    const active = Math.min(visitsPage, total);
    const start = (active - 1) * visitsPageSize;
    return upcomingVisits.slice(start, start + visitsPageSize);
  }, [upcomingVisits, visitsPage, visitsPageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredRows.length, searchTerm, statusFilter, periodFilter]);

  useEffect(() => {
    setRenewalsPage(1);
  }, [renewalRows.length]);

  useEffect(() => {
    setVisitsPage(1);
  }, [upcomingVisits.length]);

  // Dynamic renewal analytics calculations from live data
  const analyticsData = useMemo(() => {
    const total = contracts.length;
    const active = contracts.filter((c) => c.status === "Active").length;
    const expiring = contracts.filter((c) => c.status === "Expiring").length;
    const expired = contracts.filter((c) => c.status === "Expired").length;
    const totalVal = contracts.reduce((acc, c) => acc + (Number(c.grandTotal) || 0), 0);
    const avgVal = total > 0 ? Math.round(totalVal / total) : 0;
    const retentionRate =
      total > 0 ? ((active / (active + expired || 1)) * 100).toFixed(1) + "%" : "0.0%";
    const churnRate = total > 0 ? ((expired / total) * 100).toFixed(1) + "%" : "0.0%";

    return {
      active,
      expiring,
      expired,
      total,
      totalVal,
      avgVal,
      retentionRate,
      churnRate,
    };
  }, [contracts]);

  const handleExportPDF = () => {
    window.print();
  };

  const handleOpenCustomerProfile = (customerId?: string) => {
    if (customerId) {
      setViewAMC(null);
      router.navigate({ to: "/customers/$id", params: { id: customerId } });
    } else {
      toast.error("Customer ID is not linked to this agreement");
    }
  };

  const handleRenewAMC = (row: CustomerAmcContractItem) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", row.customerName || "");
      sessionStorage.setItem("amc_prefill_product", row.productName || "");
      sessionStorage.setItem("amc_prefill_value", String(row.grandTotal || 8000));
      sessionStorage.setItem("amc_prefill_plan", row.planName || "Gold");
    }
    setViewAMC(null);
    router.navigate({ to: "/amc/new" });
  };

  const handleWhatsAppReminder = (row: CustomerAmcContractItem) => {
    const message = `Hello ${row.customerName || "Customer"},\n\nThis is a friendly reminder from Synergy Sales & Service that your Annual Maintenance Contract (AMC) plan (${row.planName || "AMC"}) covering ${row.productName || "Equipment"} is expiring on ${row.endDate}.\n\nWe highly recommend renewing your contract to ensure continued routine maintenance visits.\n\nPlease let us know if you would like to proceed with the renewal.\n\nThank you!`;
    const sanitizedPhone = (row.customerPhone || "").replace(/[^0-9]/g, "");
    const finalPhone = sanitizedPhone.length === 10 ? `91${sanitizedPhone}` : sanitizedPhone;
    const url = `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  return (
    <AppShell
      title="Annual Maintenance Contracts"
      actions={
        <div className="flex items-center gap-2 no-print">
          {hasPermission("amc:create") && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setImportOpen(true)}
              className="cursor-pointer gap-1.5"
            >
              <Upload className="h-4 w-4" />
              Import Contracts CSV
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => router.navigate({ to: "/amc/new" })}
            className="cursor-pointer gap-1.5"
          >
            <Plus className="h-4 w-4" />
            New AMC Plan
          </Button>
        </div>
      }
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
        <StatCard label="Active AMCs" value={String(activeCount)} icon={ShieldCheck} tone="success" />
        <StatCard
          label="Expiring (30d)"
          value={String(expiringCount)}
          hint="Reach out for renewal"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Expired"
          value={String(expiredCount)}
          hint="Upsell opportunity"
          icon={CalendarClock}
          tone="destructive"
        />
        <StatCard label="Total Registered AMCs" value={String(totalRegisteredCount)} icon={Package} tone="primary" />
      </div>

      <Tabs defaultValue="plans" className="mt-4 no-print">
        <TabsList>
          <TabsTrigger value="plans" className="text-xs font-bold py-1.5 cursor-pointer">
            All Agreements ({contracts.length})
          </TabsTrigger>
          <TabsTrigger value="renewals" className="text-xs font-bold py-1.5 cursor-pointer">
            Renewals ({renewalRows.length})
          </TabsTrigger>
          <TabsTrigger value="visits" className="text-xs font-bold py-1.5 cursor-pointer">
            Upcoming Visits ({upcomingVisits.length})
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs font-bold py-1.5 cursor-pointer">
            Renewal Analytics
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: All Plans / Agreements */}
        <TabsContent value="plans" className="mt-3 space-y-3">
          {/* Filters and Search Selection Container */}
          <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by ID, customer, product or phone…"
                  className="h-10 rounded-full border-border/70 pl-9 text-xs"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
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
              cols={periodFilter === "custom" ? 4 : 4}
            >
              <FilterField label="Status">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer font-medium text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Expiring">Expiring</option>
                  <option value="Expired">Expired</option>
                </select>
              </FilterField>

              <FilterField label="Category">
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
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
                  onChange={(e) => {
                    setProductFilter(e.target.value);
                    setCurrentPage(1);
                  }}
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
                  onChange={(e) => {
                    setPeriodFilter(e.target.value);
                    setCurrentPage(1);
                  }}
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
                      onChange={(e) => {
                        setCustomStart(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input
                      type="date"
                      className="h-9 text-xs bg-background"
                      value={customEnd}
                      onChange={(e) => {
                        setCustomEnd(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                  </div>
                </FilterField>
              )}
            </FilterExpandablePanel>
          </div>

          <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

          {/* Results Tally indicator */}
          <div className="flex items-center justify-between mt-6 mb-3 bg-primary/5 border border-primary/10 rounded-lg py-2 px-4 shadow-sm">
            <span className="text-xs font-bold text-slate-700">
              Filtered AMC Agreements
            </span>
            <Badge className="bg-primary hover:bg-primary text-primary-foreground font-black text-xs px-2.5 py-0.5 shadow-sm">
              {filteredRows.length} {filteredRows.length === 1 ? "Agreement" : "Agreements"} Found
            </Badge>
          </div>

          {/* Paginated Table grid */}
          <div className="border border-border/70 rounded-xl overflow-hidden shadow-[var(--shadow-elegant)] bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/40 border-b border-border font-bold text-muted-foreground">
                    <th className="p-4 w-12 text-center">S.No</th>
                    <th className="p-4">AMC ID</th>
                    <th className="p-4">Customer Details</th>
                    <th className="p-4">Billing Address</th>
                    <th className="p-4">Covered Product</th>
                    <th className="p-4">Plan</th>
                    <th className="p-4 text-center">Visits</th>
                    <th className="p-4">
                      <TableSortHeader
                        label="Start Date"
                        sortKey="startDate"
                        activeSortBy={sortBy}
                        activeSortOrder={sortOrder}
                        onSort={(key, order) => {
                          setSortBy(key as "startDate" | "endDate");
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
                          setSortBy(key as "startDate" | "endDate");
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
                      <td colSpan={12} className="py-12 text-center text-muted-foreground text-xs">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span>Loading AMC agreements from server...</span>
                        </div>
                      </td>
                    </tr>
                  ) : paginatedRows.length > 0 ? (
                    paginatedRows.map((row, idx) => (
                      <tr key={row.amcContractId || row.contractNumber} className="hover:bg-muted/15 transition-colors">
                        <td className="p-4 text-center text-slate-400 font-medium">{startIndex + idx + 1}</td>
                        <td className="p-4 font-mono font-bold text-slate-700">{row.contractNumber}</td>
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
                        <td className="p-4">
                          <StatusBadge
                            tone={
                              (row.planName || "").includes("Platinum")
                                ? "primary"
                                : (row.planName || "").includes("Gold")
                                  ? "warning"
                                  : "muted"
                            }
                          >
                            {row.planName || "AMC Plan"}
                          </StatusBadge>
                        </td>
                        <td className="p-4 text-center">
                          <span className="inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            <Wrench className="h-3 w-3 text-slate-500" />
                            {row.visitsRatio || `${row.completedVisits || 0}/${row.totalVisits || 4}`}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 font-medium">{row.startDate}</td>
                        <td className="p-4 text-slate-500 font-medium">{row.endDate}</td>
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
                            {row.daysRemaining > 0 ? `${row.daysRemaining}d` : `${Math.abs(row.daysRemaining)}d ago`}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <StatusBadge tone={tone(row.status)}>{row.status}</StatusBadge>
                        </td>
                        <td className="p-4 text-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewAMC(row)}
                            className="h-7 text-[10px] font-extrabold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs gap-1"
                          >
                            <Eye className="h-3.5 w-3.5 text-primary" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-muted-foreground text-xs italic">
                        No AMC agreements match your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls Footer */}
            <PaginationBar
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredRows.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </TabsContent>

        {/* Tab 2: Renewals */}
        <TabsContent value="renewals" className="mt-3">
          <div className="border border-border/70 rounded-xl overflow-hidden shadow-[var(--shadow-elegant)] bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/40 border-b border-border font-bold text-muted-foreground">
                    <th className="p-4 w-12 text-center">S.No</th>
                    <th className="p-4">AMC #</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Covered Equipment</th>
                    <th className="p-4">Current Plan</th>
                    <th className="p-4">Expiry Date</th>
                    <th className="p-4 text-right">Renewal Value</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedRenewals.length > 0 ? (
                    paginatedRenewals.map((r, idx) => (
                      <tr key={r.amcContractId || r.contractNumber} className="hover:bg-muted/15 transition-colors">
                        <td className="p-4 text-center text-slate-400 font-medium">{(Math.min(renewalsPage, Math.ceil(renewalRows.length / renewalsPageSize) || 1) - 1) * renewalsPageSize + idx + 1}</td>
                        <td className="p-4 font-mono font-bold text-slate-700">{r.contractNumber}</td>
                        <td className="p-4 font-bold text-foreground">{r.customerName}</td>
                        <td className="p-4 text-slate-700 font-medium">{r.productName}</td>
                        <td className="p-4">
                          <StatusBadge tone={tone(r.status)}>{r.planName || "AMC Plan"}</StatusBadge>
                        </td>
                        <td className="p-4 text-slate-600 font-medium">{r.endDate}</td>
                        <td className="p-4 text-right font-black text-slate-900">
                          ₹{Number(r.grandTotal || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="p-4 text-center">
                          <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>
                        </td>
                        <td className="p-4 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRenewAMC(r)}
                            className="h-7 text-xs font-bold gap-1 cursor-pointer border-primary/30 text-primary hover:bg-primary/5"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Renew AMC
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground text-xs italic">
                        No AMC agreements currently pending renewal.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={renewalsPage}
              pageSize={renewalsPageSize}
              totalItems={renewalRows.length}
              onPageChange={setRenewalsPage}
              onPageSizeChange={setRenewalsPageSize}
            />
          </div>
        </TabsContent>

        {/* Tab 3: Upcoming Visits */}
        <TabsContent value="visits" className="mt-3">
          <div className="border border-border/70 rounded-xl overflow-hidden shadow-[var(--shadow-elegant)] bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/40 border-b border-border font-bold text-muted-foreground">
                    <th className="p-4 w-12 text-center">S.No</th>
                    <th className="p-4">Scheduled Date</th>
                    <th className="p-4">Visit ID</th>
                    <th className="p-4">Contract #</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Covered Asset</th>
                    <th className="p-4">Service Type</th>
                    <th className="p-4">Assigned Technician</th>
                    <th className="p-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedVisits.length > 0 ? (
                    paginatedVisits.map((v, idx) => (
                      <tr key={v.visitId || `${v.contractNumber}-${v.sequenceNumber}`} className="hover:bg-muted/15 transition-colors">
                        <td className="p-4 text-center text-slate-400 font-medium">{(Math.min(visitsPage, Math.ceil(upcomingVisits.length / visitsPageSize) || 1) - 1) * visitsPageSize + idx + 1}</td>
                        <td className="p-4 font-bold text-slate-800 flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          {v.scheduledDate}
                        </td>
                        <td className="p-4 font-mono font-bold text-primary">{v.visitNumber}</td>
                        <td className="p-4 font-mono text-muted-foreground">{v.contractNumber}</td>
                        <td className="p-4 font-bold text-foreground">{v.customerName}</td>
                        <td className="p-4 text-slate-700 font-medium">{v.productName}</td>
                        <td className="p-4 text-muted-foreground">{v.serviceType}</td>
                        <td className="p-4 font-semibold text-slate-800">
                          {v.technicianName || <span className="text-muted-foreground italic">Unassigned</span>}
                        </td>
                        <td className="p-4 text-center">
                          <StatusBadge tone={visitStatusTone(v.status)}>{v.status}</StatusBadge>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground text-xs italic">
                        No upcoming preventive visits scheduled in the system.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={visitsPage}
              pageSize={visitsPageSize}
              totalItems={upcomingVisits.length}
              onPageChange={setVisitsPage}
              onPageSizeChange={setVisitsPageSize}
            />
          </div>
        </TabsContent>

        {/* Tab 4: Dynamic Renewal Analytics */}
        <TabsContent value="analytics" className="mt-3">
          <div className="grid gap-3 md:grid-cols-3">
            <StatCard
              label="Active Contracts"
              value={String(analyticsData.active)}
              hint={`${analyticsData.total} Total Registered`}
              icon={ShieldCheck}
              tone="success"
            />
            <StatCard
              label="Avg Contract Value"
              value={`₹${analyticsData.avgVal.toLocaleString("en-IN")}`}
              hint="Per Customer Contract"
              icon={IndianRupee}
              tone="primary"
            />
            <StatCard
              label="Total AMC Portfolio Value"
              value={`₹${analyticsData.totalVal.toLocaleString("en-IN")}`}
              hint="Cumulative Active Subscriptions"
              icon={BadgeCheck}
              tone="success"
            />
            <StatCard
              label="Renewal Retention Rate"
              value={analyticsData.retentionRate}
              hint="Active vs Total Agreements"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Expiring Within 30 Days"
              value={String(analyticsData.expiring)}
              hint="Immediate Upsell Queue"
              icon={AlertTriangle}
              tone="warning"
            />
            <StatCard
              label="Expired / Churn Rate"
              value={analyticsData.churnRate}
              hint={`${analyticsData.expired} Expired Agreements`}
              icon={CalendarClock}
              tone="destructive"
            />
          </div>
        </TabsContent>
      </Tabs>

      {/* Printable Report View (Visible only during print) */}
      <div className="hidden print-area p-8 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-black tracking-tight">SYNERGY SALES & SERVICE</h1>
          <p className="text-sm font-semibold text-slate-500 mt-1">ANNUAL MAINTENANCE CONTRACTS REPORT</p>
          <div className="text-xs text-slate-400 mt-2 flex justify-between">
            <span>Generated Date: {new Date().toLocaleDateString()}</span>
            <span>Total Records: {filteredRows.length}</span>
          </div>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border border-slate-200 font-bold text-slate-700">
              <th className="p-2 border border-slate-200 w-12 text-center">S.No</th>
              <th className="p-2 border border-slate-200">Contract #</th>
              <th className="p-2 border border-slate-200">Customer</th>
              <th className="p-2 border border-slate-200">Phone</th>
              <th className="p-2 border border-slate-200">Address</th>
              <th className="p-2 border border-slate-200">Product Covered</th>
              <th className="p-2 border border-slate-200">Plan</th>
              <th className="p-2 border border-slate-200">Start Date</th>
              <th className="p-2 border border-slate-200">Expiry Date</th>
              <th className="p-2 border border-slate-200 text-right">Days Left</th>
              <th className="p-2 border border-slate-200 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.map((row, idx) => (
              <tr key={row.amcContractId || row.contractNumber}>
                <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                <td className="p-2 border border-slate-200 font-mono">{row.contractNumber}</td>
                <td className="p-2 border border-slate-200 font-bold">{row.customerName}</td>
                <td className="p-2 border border-slate-200">{row.customerPhone || "—"}</td>
                <td className="p-2 border border-slate-200">{row.customerAddress || "—"}</td>
                <td className="p-2 border border-slate-200">{row.productName}</td>
                <td className="p-2 border border-slate-200">{row.planName || "AMC Plan"}</td>
                <td className="p-2 border border-slate-200">{row.startDate}</td>
                <td className="p-2 border border-slate-200">{row.endDate}</td>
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
      {viewAMC && (
        <Dialog open={!!viewAMC} onOpenChange={() => setViewAMC(null)}>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="font-black text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                AMC Agreement Details
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2 text-slate-800">
              {/* Id Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block">AMC Reference</span>
                  <span className="text-sm font-mono font-extrabold text-foreground">{viewAMC.contractNumber}</span>
                </div>
                <StatusBadge tone={tone(viewAMC.status)}>{viewAMC.status}</StatusBadge>
              </div>

              {/* Info Grid */}
              <div className="space-y-3.5 text-xs">
                <div className="flex gap-2">
                  <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Customer Name</span>
                    <span className="font-semibold text-slate-900">{viewAMC.customerName}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Contact Phone</span>
                    <span className="font-semibold text-slate-900">{viewAMC.customerPhone || "—"}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Billing Address</span>
                    <span className="font-semibold text-slate-900">{viewAMC.customerAddress || "—"}</span>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Package className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Plan Level</span>
                      <span className="font-semibold text-slate-900">{viewAMC.planName || "AMC Plan"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Covered Asset</span>
                      <span className="font-semibold text-slate-900">{viewAMC.productName}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-3">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-500 block">Contract Start</span>
                      <span className="font-semibold text-slate-900">{viewAMC.startDate}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Contract Expiry</span>
                      <span className="font-semibold text-slate-900">{viewAMC.endDate}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 mt-2 flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">Days Remaining</span>
                  <span className={`font-black text-sm ${viewAMC.daysRemaining < 30 ? "text-destructive" : "text-primary"}`}>
                    {viewAMC.daysRemaining > 0 ? `${viewAMC.daysRemaining} Days` : `${Math.abs(viewAMC.daysRemaining)} Days Ago (Expired)`}
                  </span>
                </div>

                {/* WhatsApp Reminder Section */}
                {viewAMC.status === "Expired" && (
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
                      Pre-fills customer name, product covered, and expiry date. Opens WhatsApp chat instantly.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleWhatsAppReminder(viewAMC)}
                      className="h-8 border-green-300 bg-white text-green-800 hover:bg-green-50 font-black text-xs gap-1.5 mt-1 cursor-pointer w-full shadow-xs"
                    >
                      <svg className="h-3.5 w-3.5 fill-green-600" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                      </svg>
                      Send Reminder Message
                    </Button>
                  </div>
                )}
              </div>

              {/* Action Redirect Buttons */}
              <div className="flex gap-2 pt-4 border-t mt-4">
                <Button
                  onClick={() => handleOpenCustomerProfile(viewAMC.customerId)}
                  className="flex-1 text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white h-9 cursor-pointer shadow-xs gap-1.5"
                >
                  <User className="h-3.5 w-3.5" />
                  Customer Profile
                </Button>
                <Button
                  onClick={() => handleRenewAMC(viewAMC)}
                  className="flex-1 text-xs font-bold bg-primary hover:bg-primary/95 text-primary-foreground h-9 cursor-pointer shadow-xs gap-1.5"
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Renew AMC
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
      <AmcBulkImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          window.location.reload();
        }}
      />
    </AppShell>
  );
}
