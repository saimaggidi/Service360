import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  StatusBadge,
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
import { cn } from "@/lib/utils";
import { formatDisplayDate, toSafeDate } from "@/lib/date-utils";
import { toast } from "sonner";
import {
  Search,
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Phone,
  ShoppingBag,
  UserCheck,
  User,
  LayoutGrid,
  List,
  Package,
  FileText,
  RotateCw,
  Loader2,
  Save,
  type LucideIcon,
} from "lucide-react";
import { customerSparePartService } from "@/features/customers/services/customer-spare-part.service";
import type {
  CustomerSparePart,
  ReplacementStatus,
  SpareSourceType,
} from "@/types/customer-spare-part.types";

const statusToneMap: Record<ReplacementStatus, StatusTone> = {
  "Included with Product": "muted",
  Installed: "info",
  "Due for Replacement": "warning",
  "Upcoming Due": "primary",
  Overdue: "destructive",
  "Follow-up Pending": "warning",
  "Replacement Completed": "success",
};

const SOURCE_LABELS: Record<SpareSourceType, string> = {
  product_install: "Product Installed",
  sales_billing: "Billing Sale",
  service_closure: "Service Replacement",
  customer_billing: "Customer Billing",
  direct_sale: "Direct Sale",
};

type ViewMode = "table" | "card";
type AccountFilter = "all" | "onboarded" | "guest";
type SourceFilter = "all" | SpareSourceType;

function getCustomerBadge(record: CustomerSparePart) {
  const cType = record.customerType || (record.customerId ? "Onboarded" : "Walk-in");
  if (cType === "Onboarded") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-400">
        <UserCheck className="h-3 w-3" /> Onboarded
      </span>
    );
  }
  if (cType === "Service Guest") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/10 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-400">
        <User className="h-3 w-3" /> Service Guest
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
      <User className="h-3 w-3" /> Walk-in Sale
    </span>
  );
}

/* ─────────────────── Page Component ─────────────────── */
export function ServicePartsTrackerPage() {
  const router = useRouter();
  const [records, setRecords] = useState<CustomerSparePart[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [customerTypeFilter, setCustomerTypeFilter] = useState<AccountFilter>("all");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [showFilters, setShowFilters] = useState(false);

  // Date Filters
  const [dateFilterType, setDateFilterType] = useState("all");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Detail Dialog & Inline Edit State
  const [selectedRecord, setSelectedRecord] = useState<CustomerSparePart | null>(null);
  const [editStatus, setEditStatus] = useState<ReplacementStatus>("Installed");
  const [editDueDate, setEditDueDate] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingUpdate, setSavingUpdate] = useState<boolean>(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await customerSparePartService.listAll({ limit: 500 });
      setRecords(items);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : "Failed to load spare parts tracker from server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const openDetailDialog = useCallback((record: CustomerSparePart) => {
    setSelectedRecord(record);
    setEditStatus(record.status || "Installed");
    setEditDueDate(record.replacementDueDate || "");
    setEditNotes(record.notes || "");
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [customerTypeFilter, sourceFilter, q, statusFilter, dateFilterType, customFromDate, customToDate]);

  const activeFilterCount =
    (customerTypeFilter !== "all" ? 1 : 0) +
    (sourceFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilterType !== "all" ? 1 : 0);

  // Counts
  const counts = useMemo(() => {
    const isGuestOrWalkin = (r: CustomerSparePart) =>
      r.customerType === "Walk-in" || r.customerType === "Service Guest" || !r.customerId;

    return {
      total: records.length,
      onboarded: records.filter((r) => !isGuestOrWalkin(r)).length,
      guest: records.filter(isGuestOrWalkin).length,
      included: records.filter((r) => r.status === "Included with Product").length,
      installed: records.filter((r) => r.status === "Installed").length,
      due: records.filter((r) => r.status === "Due for Replacement").length,
      upcoming: records.filter((r) => r.status === "Upcoming Due").length,
      overdue: records.filter((r) => r.status === "Overdue").length,
      followUp: records.filter((r) => r.status === "Follow-up Pending").length,
      completed: records.filter((r) => r.status === "Replacement Completed").length,
    };
  }, [records]);

  // Date Filter Logic helper
  const matchesDateRange = useCallback(
    (dueDateStr?: string | null): boolean => {
      if (dateFilterType === "all") return true;
      if (!dueDateStr) return false;

      const dueDate = toSafeDate(dueDateStr);
      if (!dueDate) return false;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (dateFilterType === "this_month") {
        return dueDate.getMonth() === today.getMonth() && dueDate.getFullYear() === today.getFullYear();
      }
      if (dateFilterType === "next_month") {
        const nextMonth = new Date(today);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        return dueDate.getMonth() === nextMonth.getMonth() && dueDate.getFullYear() === nextMonth.getFullYear();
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
    },
    [dateFilterType, customFromDate, customToDate]
  );

  // Filtered
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return records.filter((r) => {
      const isGuestOrWalkin =
        r.customerType === "Walk-in" || r.customerType === "Service Guest" || !r.customerId;

      const matchesType =
        customerTypeFilter === "all" ||
        (customerTypeFilter === "onboarded" && !isGuestOrWalkin) ||
        (customerTypeFilter === "guest" && isGuestOrWalkin);

      const matchesSource = sourceFilter === "all" || r.sourceType === sourceFilter;

      const matchesSearch =
        !needle ||
        (r.customerName || "").toLowerCase().includes(needle) ||
        (r.customerPhone || "").toLowerCase().includes(needle) ||
        r.partName.toLowerCase().includes(needle) ||
        (r.partCode || "").toLowerCase().includes(needle) ||
        (r.sku || "").toLowerCase().includes(needle) ||
        (r.invoiceNumber || "").toLowerCase().includes(needle) ||
        (r.parentProductName || "").toLowerCase().includes(needle) ||
        (r.serviceRequestNumber || "").toLowerCase().includes(needle);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "included" && r.status === "Included with Product") ||
        (statusFilter === "installed" && r.status === "Installed") ||
        (statusFilter === "due" && r.status === "Due for Replacement") ||
        (statusFilter === "upcoming" && r.status === "Upcoming Due") ||
        (statusFilter === "overdue" && r.status === "Overdue") ||
        (statusFilter === "followup" && r.status === "Follow-up Pending") ||
        (statusFilter === "completed" && r.status === "Replacement Completed");

      const matchesDate = matchesDateRange(r.replacementDueDate);

      return matchesType && matchesSource && matchesSearch && matchesStatus && matchesDate;
    });
  }, [records, customerTypeFilter, sourceFilter, q, statusFilter, matchesDateRange]);

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRecords = filtered.slice(startIndex, endIndex);

  const handleSaveDetailUpdate = async () => {
    if (!selectedRecord) return;
    setSavingUpdate(true);
    try {
      const updated = await customerSparePartService.updateRecord(selectedRecord.id, {
        status: editStatus,
        replacementDueDate: editDueDate || null,
        notes: editNotes.trim() || null,
      });
      setRecords((prev) =>
        prev.map((item) =>
          item.id === selectedRecord.id
            ? {
                ...item,
                status: updated.status || editStatus,
                replacementDueDate: updated.replacementDueDate ?? (editDueDate || null),
                notes: updated.notes ?? (editNotes.trim() || null),
              }
            : item
        )
      );
      toast.success(`Updated tracking for ${selectedRecord.partName}`);
      setSelectedRecord(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update spare part record");
    } finally {
      setSavingUpdate(false);
    }
  };

  return (
    <AppShell
      title="Service Parts Tracker"
      subtitle="Live tracking across billing sales, service request replacements, and product-installed spare parts"
      actions={
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs font-semibold cursor-pointer"
          onClick={() => void loadRecords()}
          disabled={loading}
        >
          <RotateCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </Button>
      }
    >
      {/* Customer Category Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-2.5 shadow-[var(--shadow-elegant)]">
        <div className="flex items-center gap-1.5 rounded-lg border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setCustomerTypeFilter("all")}
            className={cn(
              "flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
              customerTypeFilter === "all"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            All Parts ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setCustomerTypeFilter("onboarded")}
            className={cn(
              "flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
              customerTypeFilter === "onboarded"
                ? "bg-blue-500/15 text-blue-700 dark:text-blue-400 shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Onboarded Accounts ({counts.onboarded})
          </button>
          <button
            type="button"
            onClick={() => setCustomerTypeFilter("guest")}
            className={cn(
              "flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
              customerTypeFilter === "guest"
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <User className="h-3.5 w-3.5" />
            Guest / Walk-in Sales ({counts.guest})
          </button>
        </div>

        <div className="text-xs text-muted-foreground font-medium pr-2">
          Showing <span className="font-bold text-foreground">{filtered.length}</span> tracked spare parts
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Total Tracked Parts" value={String(counts.total)} icon={ShoppingBag} />
        <StatBlock label="Due / Upcoming Replacement" value={String(counts.due + counts.upcoming)} icon={Clock} />
        <StatBlock label="Overdue Replacements" value={String(counts.overdue)} icon={AlertTriangle} />
        <StatBlock label="Replacement Completed" value={String(counts.completed)} icon={CheckCircle2} />
      </div>

      {/* Filter Toolbar */}
      <div className="mt-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="relative flex-1 max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search part, product, customer, phone, invoice #, or SR #..."
              className="pl-9 bg-card border-border/70"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters((v) => !v)}
              activeCount={activeFilterCount}
            />
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground cursor-pointer"
                onClick={() => {
                  setCustomerTypeFilter("all");
                  setSourceFilter("all");
                  setStatusFilter("all");
                  setDateFilterType("all");
                  setCustomFromDate("");
                  setCustomToDate("");
                }}
              >
                Reset
              </Button>
            )}

            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  viewMode === "card"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        <FilterExpandablePanel isOpen={showFilters}>
          <FilterField label="Origin / Source">
            <Select value={sourceFilter} onValueChange={(v) => setSourceFilter(v as SourceFilter)}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="sales_billing">Billing Sale</SelectItem>
                <SelectItem value="service_closure">Service Replacement</SelectItem>
                <SelectItem value="product_install">Product Installed</SelectItem>
                <SelectItem value="customer_billing">Customer Billing</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Tracking Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="installed">Installed ({counts.installed})</SelectItem>
                <SelectItem value="included">Included with Product ({counts.included})</SelectItem>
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
            <Select
              value={customerTypeFilter}
              onValueChange={(val) => setCustomerTypeFilter(val as AccountFilter)}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Customer Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Account Types</SelectItem>
                <SelectItem value="onboarded">Onboarded Customers ({counts.onboarded})</SelectItem>
                <SelectItem value="guest">Guest / Walk-in Buyers ({counts.guest})</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>

        {dateFilterType === "custom" && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/20 p-3 text-xs">
            <span className="font-semibold text-muted-foreground">Custom Due Range:</span>
            <Input
              type="date"
              className="h-8 w-40 bg-background text-xs"
              value={customFromDate}
              onChange={(e) => setCustomFromDate(e.target.value)}
            />
            <span className="text-muted-foreground">to</span>
            <Input
              type="date"
              className="h-8 w-40 bg-background text-xs"
              value={customToDate}
              onChange={(e) => setCustomToDate(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* LOADING / ERROR STATES */}
      {loading ? (
        <Card className="mt-4 p-16 text-center border-border/70 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <span className="text-xs font-medium">Loading live spare parts tracker from database...</span>
        </Card>
      ) : loadError ? (
        <Card className="mt-4 p-12 text-center border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center gap-3">
          <AlertTriangle className="h-8 w-8 text-destructive" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-destructive">Failed to load spare parts tracker</p>
            <p className="text-xs text-muted-foreground max-w-md">{loadError}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5 cursor-pointer"
            onClick={() => void loadRecords()}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : viewMode === "table" ? (
        /* TABLE VIEW */
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">SL.No</th>
                  <th className="px-4 py-3">Source & Ref</th>
                  <th className="px-4 py-3">Customer / Buyer</th>
                  <th className="px-4 py-3">Spare Part & Product Mapping</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3">Sale / Install Date</th>
                  <th className="px-4 py-3">Replacement Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.map((r, idx) => {
                  const sl = String(startIndex + idx + 1).padStart(2, "0");
                  const sourceLabel = SOURCE_LABELS[r.sourceType || "direct_sale"] || "Direct Sale";
                  const effPrice =
                    r.unitPrice === null || r.unitPrice === undefined
                      ? null
                      : Number(r.totalPrice ?? r.unitPrice * (r.quantity || 1));

                  return (
                    <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                      <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{sl}</td>
                      <td className="px-4 py-4 space-y-1">
                        <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[10px] font-bold text-foreground">
                          <Wrench className="h-3 w-3 text-primary" /> {sourceLabel}
                        </span>
                        {r.invoiceNumber && (
                          <div className="text-xs font-mono">
                            <Link
                              to="/billing/$id"
                              params={{ id: r.invoiceNumber }}
                              className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                            >
                              <FileText className="h-3 w-3" /> {r.invoiceNumber}
                            </Link>
                          </div>
                        )}
                        {r.serviceRequestNumber && (
                          <div className="text-[11px] font-mono text-muted-foreground">
                            SR: {r.serviceRequestNumber}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 mb-1">{getCustomerBadge(r)}</div>
                        <div className="font-semibold text-foreground">{r.customerName || "Walk-in Customer"}</div>
                        {r.customerPhone && (
                          <div className="text-xs text-muted-foreground">{r.customerPhone}</div>
                        )}
                        {r.customerAddress && (
                          <div className="text-xs text-muted-foreground/70 truncate max-w-[200px]">
                            {r.customerAddress}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 space-y-1">
                        <div className="font-semibold text-foreground">
                          {r.partName}
                          {r.quantity > 1 && (
                            <span className="ml-1.5 text-xs font-bold text-primary">×{r.quantity}</span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {r.partCode || r.sku || r.partCategory}
                        </div>
                        {r.parentProductName ? (
                          <div className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            <Package className="h-3 w-3" /> {r.parentProductName}
                          </div>
                        ) : (
                          <div className="text-[10px] text-muted-foreground italic">
                            Standalone / Counter Sale
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-foreground tabular-nums">
                        {effPrice === null ? (
                          <span className="text-xs text-muted-foreground italic">Bundled</span>
                        ) : effPrice === 0 ? (
                          <span className="text-xs font-bold text-emerald-600">₹0 (Covered)</span>
                        ) : (
                          `₹${effPrice.toLocaleString("en-IN")}`
                        )}
                      </td>
                      <td className="px-4 py-4 tabular-nums text-muted-foreground">
                        {r.saleDate ? formatDisplayDate(r.saleDate) : "—"}
                      </td>
                      <td className="px-4 py-4 tabular-nums font-medium text-foreground">
                        {r.replacementDueDate ? formatDisplayDate(r.replacementDueDate) : "—"}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone={statusToneMap[r.status] || "info"}>{r.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="inline-flex items-center gap-1 cursor-pointer"
                          onClick={() => openDetailDialog(r)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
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
              <span className="px-2 font-semibold text-foreground">
                Page {activePage} of {totalPages}
              </span>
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
      ) : (
        /* CARD VIEW */
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedRecords.map((r) => {
            const effPrice =
              r.unitPrice === null || r.unitPrice === undefined
                ? null
                : Number(r.totalPrice ?? r.unitPrice * (r.quantity || 1));

            return (
              <Card
                key={r.id}
                className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => openDetailDialog(r)}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        {getCustomerBadge(r)}
                        <span className="text-[10px] font-semibold text-muted-foreground">
                          {SOURCE_LABELS[r.sourceType || "direct_sale"]}
                        </span>
                      </div>
                      <div className="font-bold text-foreground mt-0.5">{r.customerName || "Walk-in Customer"}</div>
                      {r.customerPhone && (
                        <div className="text-xs text-muted-foreground">{r.customerPhone}</div>
                      )}
                    </div>
                    <StatusBadge tone={statusToneMap[r.status] || "info"}>{r.status}</StatusBadge>
                  </div>

                  <div className="rounded-lg border bg-muted/20 p-2.5 space-y-1 text-xs">
                    <div className="font-semibold text-foreground">
                      {r.partName} {r.quantity > 1 ? `×${r.quantity}` : ""}
                    </div>
                    {r.parentProductName && (
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <Package className="h-3 w-3" /> {r.parentProductName}
                      </div>
                    )}
                    <div className="flex justify-between text-muted-foreground">
                      <span>{r.invoiceNumber || r.partCategory}</span>
                      <span className="font-bold text-foreground">
                        {effPrice === null ? "Bundled" : `₹${effPrice.toLocaleString("en-IN")}`}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2">
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Sale Date</span>
                      <span className="font-medium text-foreground">{r.saleDate ? formatDisplayDate(r.saleDate) : "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                        Replacement Due
                      </span>
                      <span className="font-bold text-foreground">{r.replacementDueDate ? formatDisplayDate(r.replacementDueDate) : "—"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {paginatedRecords.length === 0 && (
            <div className="col-span-full p-10 text-center text-muted-foreground">
              No spare part records found matching your filters.
            </div>
          )}
        </div>
      )}

      {/* Detail & Status Update Dialog */}
      <Dialog open={!!selectedRecord} onOpenChange={(open) => !open && setSelectedRecord(null)}>
        <DialogContent className="sm:max-w-lg p-5 bg-card border-border">
          {selectedRecord && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle className="text-base font-bold text-foreground">
                    {selectedRecord.partName}
                  </DialogTitle>
                  {getCustomerBadge(selectedRecord)}
                </div>
                <DialogDescription className="text-xs text-muted-foreground mt-1">
                  {SOURCE_LABELS[selectedRecord.sourceType || "direct_sale"]}
                  {selectedRecord.invoiceNumber ? ` · Invoice ${selectedRecord.invoiceNumber}` : ""}
                  {selectedRecord.serviceRequestNumber ? ` · SR ${selectedRecord.serviceRequestNumber}` : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Customer / Buyer:</span>
                  <span className="font-bold text-foreground">{selectedRecord.customerName || "Walk-in Customer"}</span>
                </div>
                {selectedRecord.customerPhone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">Phone:</span>
                    <span className="font-semibold text-foreground">{selectedRecord.customerPhone}</span>
                  </div>
                )}
                {selectedRecord.customerAddress && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">Address:</span>
                    <span className="font-medium text-foreground text-right max-w-[240px]">
                      {selectedRecord.customerAddress}
                    </span>
                  </div>
                )}
                {selectedRecord.parentProductName && (
                  <div className="flex justify-between pt-1 border-t">
                    <span className="text-muted-foreground font-medium">Installed Product:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {selectedRecord.parentProductName}
                    </span>
                  </div>
                )}
                {selectedRecord.technicianName && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">Technician:</span>
                    <span className="font-semibold text-foreground">{selectedRecord.technicianName}</span>
                  </div>
                )}
              </div>

              <div className="rounded-lg border p-3 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Tracking Status
                    </label>
                    <Select
                      value={editStatus}
                      onValueChange={(v) => setEditStatus(v as ReplacementStatus)}
                    >
                      <SelectTrigger className="h-8 text-xs bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Installed">Installed</SelectItem>
                        <SelectItem value="Included with Product">Included with Product</SelectItem>
                        <SelectItem value="Upcoming Due">Upcoming Due</SelectItem>
                        <SelectItem value="Due for Replacement">Due for Replacement</SelectItem>
                        <SelectItem value="Overdue">Overdue</SelectItem>
                        <SelectItem value="Follow-up Pending">Follow-up Pending</SelectItem>
                        <SelectItem value="Replacement Completed">Replacement Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Replacement Due Date
                    </label>
                    <Input
                      type="date"
                      className="h-8 text-xs bg-background"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Notes / Follow-up Remarks
                  </label>
                  <Input
                    className="h-8 text-xs bg-background"
                    placeholder="Add replacement or follow-up note..."
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-1 flex-wrap">
                {selectedRecord.customerId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs font-bold cursor-pointer"
                    onClick={() => {
                      const targetId = selectedRecord.customerId!;
                      setSelectedRecord(null);
                      router.navigate({ to: "/customers/$id", params: { id: targetId } });
                    }}
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Open Customer Profile
                  </Button>
                )}
                {selectedRecord.customerPhone && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs font-bold cursor-pointer"
                    onClick={() => toast.success(`Calling ${selectedRecord.customerPhone}...`)}
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </Button>
                )}
                <Button
                  size="sm"
                  className="gap-1 text-xs font-bold cursor-pointer"
                  disabled={savingUpdate}
                  onClick={() => void handleSaveDetailUpdate()}
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingUpdate ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function StatBlock({ label, value, icon: Icon }: { label: string; value: string; icon: LucideIcon }) {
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
