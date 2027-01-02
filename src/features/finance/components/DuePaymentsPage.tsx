import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import {
  ActiveFilterChips,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  History,
  IndianRupee,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Printer,
  Receipt,
  ReceiptText,
  RotateCw,
  Search,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import { hasPermission } from "@/lib/permissions";
import { OpeningDuesBulkImportDialog } from "./OpeningDuesBulkImportDialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDateISO, formatDisplayDate, toSafeDate } from "@/lib/date-utils";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { SalesInvoiceDocumentCard } from "@/features/billing/components/SalesInvoiceDocumentCard";
import { salesService } from "@/features/sales/services/sales.service";
import { useCompanyBranding } from "@/features/settings";
import { paymentService } from "../services/payment.service";
import { CollectPaymentModal, type InvoiceDueItem } from "./CollectPaymentModal";
import { InvoicePaymentHistoryDrawer } from "./InvoicePaymentHistoryDrawer";
import { PaymentReceiptModal } from "./PaymentReceiptModal";
import { computeInvoiceBalanceAndStatus } from "../utils/payment-calculations";
import type { CustomerLedgerData, DueCustomerInvoiceItem, DueCustomerSummaryRecord } from "@/types/payment.types";
import type { SalesOrderDetailDto, SalesOrderItemInput, SalesOrderStatus } from "@/types/sales.types";

type ViewMode = "table" | "card";
type StatusFilter = "active" | "overdue" | "settled" | "all";
type CustomerTypeFilter = "all" | "regular" | "service_guest" | "walkin";
type DetailInvoiceFilter = "all" | "pending" | "received";

function matchesCategoryFilter(invoiceCategory: string, selectedCategory: string): boolean {
  if (selectedCategory === "all") return true;
  const normalized = (invoiceCategory || "").trim();
  if (selectedCategory === "AMC Subscription") {
    return normalized === "AMC" || normalized === "AMC Subscription" || normalized === "AMC Renewal";
  }
  if (selectedCategory === "Service Booking") {
    return normalized === "Service Booking" || normalized === "Service Charge";
  }
  return normalized === selectedCategory;
}

function getDueBadgeTone(displayStatus: string): StatusTone {
  if (displayStatus === "Received" || displayStatus === "Paid" || displayStatus === "Settled") return "success";
  if (displayStatus === "Partially Paid" || displayStatus === "Partial") return "warning";
  if (displayStatus === "Overdue") return "destructive";
  return "info";
}

function getAccountLatestTimestamp(acc: DueCustomerSummaryRecord): number {
  if (typeof acc.latestCreatedDate === "number" && acc.latestCreatedDate > 0) {
    return acc.latestCreatedDate;
  }
  return acc.invoices.reduce(
    (maxTs, inv) => Math.max(maxTs, Number(inv.createdDate ?? inv.invoiceDate ?? 0)),
    0
  );
}

function getCustomerTypeBadge(record: DueCustomerSummaryRecord) {
  if (record.customerType === "walkin") {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-bold border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
      >
        Walk-in Billing
      </Badge>
    );
  }
  if (record.customerType === "service_guest") {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-bold border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300"
      >
        Service Guest
      </Badge>
    );
  }
  return null;
}

function isDatePastDue(epochOrDate: number | string | null | undefined): boolean {
  if (!epochOrDate) return false;
  const dueObj = toSafeDate(epochOrDate);
  if (!dueObj) return false;
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  return dueObj < todayMidnight;
}

function buildSalesOrderFromDueInvoice(
  inv: DueCustomerInvoiceItem,
  account: DueCustomerSummaryRecord,
  taxOverrides?: {
    subtotal?: number;
    taxAmount?: number;
    discountAmount?: number;
    sourceId?: string | null;
    notes?: string | null;
  }
): SalesOrderDetailDto {
  const effTotal = Number(inv.grandTotal || 0);
  const effPaid = Number(inv.amountPaid || 0);
  const balanceDue = Number(inv.balanceDue ?? Math.max(0, effTotal - effPaid));
  const subtotal = Number(
    taxOverrides?.subtotal ?? (effTotal > 0 ? Math.round(effTotal / 1.18) : 0)
  );
  const taxAmount = Number(
    taxOverrides?.taxAmount ?? Math.max(0, effTotal - subtotal)
  );
  const discountAmount = Number(taxOverrides?.discountAmount ?? 0);
  const parsedDate = toSafeDate(inv.invoiceDate) ?? new Date();
  const orderDateSec = Math.floor(parsedDate.getTime() / 1000);
  const isServiceOrAmc =
    (inv.invoiceCategory || "").toLowerCase().includes("amc") ||
    (inv.invoiceCategory || "").toLowerCase().includes("service");

  const items: SalesOrderItemInput[] = [
    {
      itemType: isServiceOrAmc ? "service" : "product",
      itemName:
        taxOverrides?.notes ||
        inv.notes ||
        `${inv.invoiceCategory || "Billing"} Charges (${inv.invoiceNumber})`,
      sku: inv.invoiceNumber,
      hsn: isServiceOrAmc ? "9987" : "8421",
      quantity: 1,
      unitPrice: subtotal,
      unitMrp: subtotal + discountAmount,
      discountAmount,
      gstRate:
        subtotal > 0 && taxAmount > 0
          ? Math.round((taxAmount / subtotal) * 100)
          : 18,
      taxableAmount: subtotal,
      taxAmount,
      lineTotal: effTotal,
    },
  ];

  const resolvedAddress =
    [account.address, account.city].filter(Boolean).join(", ") || null;

  return {
    id: inv.invoiceId || inv.invoiceNumber,
    code: inv.invoiceNumber,
    customerId: account.customerId,
    customerName: account.customerName,
    customerPhone: account.phone || null,
    customerEmail: account.email || null,
    customerAddress: resolvedAddress,
    customerGstin: null,
    orderDate: orderDateSec,
    taxableAmount: subtotal,
    taxAmount,
    otherCharges: 0,
    grandTotal: effTotal,
    amountPaid: effPaid,
    balanceDue,
    grossAmount: subtotal + discountAmount,
    discountAmount,
    cgstAmount: Math.round(taxAmount / 2),
    sgstAmount: Math.round(taxAmount / 2),
    status: (balanceDue <= 0 && effTotal > 0 ? "Completed" : "Draft") as SalesOrderStatus,
    completedAt: balanceDue <= 0 ? orderDateSec : null,
    itemsCount: items.length,
    createdAt: orderDateSec,
    items,
    notes: taxOverrides?.notes ?? inv.notes ?? null,
  };
}

export function DuePaymentsPage() {
  const router = useRouter();
  const { branding } = useCompanyBranding();

  const [accounts, setAccounts] = useState<DueCustomerSummaryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [importOpen, setImportOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [customerTypeFilter, setCustomerTypeFilter] = useState<CustomerTypeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedCustKey, setSelectedCustKey] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"invoices" | "ledger">("invoices");
  const [detailInvoiceFilter, setDetailInvoiceFilter] = useState<DetailInvoiceFilter>("all");

  // Shared CollectPaymentModal, Receipt Viewer, Sales Invoice Viewer & History Drawer states
  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectTargetInvoiceId, setCollectTargetInvoiceId] = useState<string | null>(null);
  const [activeReceiptNumber, setActiveReceiptNumber] = useState<string | null>(null);
  const [historyDrawerInvoice, setHistoryDrawerInvoice] = useState<{ id: string; invoiceNumber: string } | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isInvoiceLoading, setIsInvoiceLoading] = useState(false);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<SalesOrderDetailDto | null>(null);

  // Inline invoice due date & note editing
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [tempDueDate, setTempDueDate] = useState<string>("");
  const [tempDueNote, setTempDueNote] = useState<string>("");
  const [savingDueDate, setSavingDueDate] = useState<boolean>(false);

  // Selected customer authoritative Ledger state
  const [ledgerData, setLedgerData] = useState<CustomerLedgerData | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState<boolean>(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    totalDueCustomersCount: number;
    totalDueValue: number;
    totalOverdueValue: number;
  } | null>(null);

  const loadDueCustomers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, ov] = await Promise.all([
        paymentService.getDueCustomers(),
        paymentService.getDuePaymentsOverview().catch(() => null),
      ]);
      setAccounts(data);
      if (ov) setOverview(ov);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : "Failed to load due payments from server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDueCustomers();
  }, [loadDueCustomers]);

  const loadLedger = useCallback(async (customerKey: string) => {
    setLedgerLoading(true);
    setLedgerError(null);
    try {
      const data = await paymentService.getCustomerLedger(customerKey);
      setLedgerData(data);
    } catch (err: unknown) {
      setLedgerData(null);
      setLedgerError(err instanceof Error ? err.message : "Failed to load customer ledger");
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCustKey) {
      setDetailInvoiceFilter("all");
      setDetailTab("invoices");
      setEditingInvoiceId(null);
      void loadLedger(selectedCustKey);
    } else {
      setLedgerData(null);
      setLedgerError(null);
    }
  }, [selectedCustKey, loadLedger]);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, customerTypeFilter, categoryFilter]);

  const [sortBy, setSortBy] = useState<"totalDueAmount" | "earliestDueDate" | null>(null);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);

  const handleResetFilters = () => {
    setCustomerTypeFilter("all");
    setCategoryFilter("all");
    setStatusFilter("active");
    setSortBy(null);
    setSortOrder(null);
    setCurrentPage(1);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (customerTypeFilter !== "all") {
      chips.push({
        id: "customerTypeFilter",
        label: "Account",
        value: customerTypeFilter,
        onRemove: () => setCustomerTypeFilter("all"),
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
    if (statusFilter !== "active") {
      chips.push({
        id: "statusFilter",
        label: "Due Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("active"),
      });
    }
    if (sortBy && sortOrder) {
      chips.push({
        id: "sortOrder",
        label: sortBy === "totalDueAmount" ? "Total Due" : "Earliest Due Date",
        value: getSortChipLabel(sortOrder, sortBy === "totalDueAmount" ? "amount" : "date"),
        onRemove: () => {
          setSortBy(null);
          setSortOrder(null);
        },
      });
    }
    return chips;
  }, [customerTypeFilter, categoryFilter, statusFilter, sortBy, sortOrder]);

  const stats = useMemo(() => {
    if (overview) return overview;
    const activeAccounts = accounts.filter((a) => a.totalDueAmount > 0);
    const totalDueValue = accounts.reduce((sum, a) => sum + (a.totalDueAmount || 0), 0);
    const totalOverdueValue = accounts.reduce((sum, a) => sum + (a.overdueAmount || 0), 0);
    return {
      totalDueCustomersCount: activeAccounts.length,
      totalDueValue,
      totalOverdueValue,
    };
  }, [overview, accounts]);

  const filteredAccounts = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (customerTypeFilter !== "all" && acc.customerType !== customerTypeFilter) return false;

      if (statusFilter === "active" && acc.totalDueAmount <= 0) return false;
      if (statusFilter === "overdue" && acc.overdueAmount <= 0) return false;
      if (statusFilter === "settled" && acc.totalDueAmount > 0) return false;

      if (categoryFilter !== "all") {
        const hasCat = acc.invoices.some((inv) => matchesCategoryFilter(inv.invoiceCategory, categoryFilter));
        if (!hasCat) return false;
      }

      if (needle) {
        const matchesMeta =
          acc.customerName.toLowerCase().includes(needle) ||
          (acc.phone || "").toLowerCase().includes(needle) ||
          acc.customerCode.toLowerCase().includes(needle) ||
          (acc.city || "").toLowerCase().includes(needle) ||
          acc.invoices.some((inv) => inv.invoiceNumber.toLowerCase().includes(needle));
        if (!matchesMeta) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "totalDueAmount" && sortOrder) {
        return compareSortValues(a.totalDueAmount, b.totalDueAmount, sortOrder, "amount");
      }
      if (sortBy === "earliestDueDate" && sortOrder) {
        return compareSortValues(a.earliestDueDate, b.earliestDueDate, sortOrder, "date");
      }
      const tsDiff = getAccountLatestTimestamp(b) - getAccountLatestTimestamp(a);
      if (tsDiff !== 0) return tsDiff;
      return b.totalDueAmount - a.totalDueAmount;
    });
  }, [accounts, customerTypeFilter, statusFilter, categoryFilter, q]);

  const totalItems = filteredAccounts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedAccounts = filteredAccounts.slice(startIndex, endIndex);

  const selectedAccount = useMemo(() => {
    if (!selectedCustKey) return null;
    return accounts.find((a) => a.customerKey === selectedCustKey) || null;
  }, [accounts, selectedCustKey]);

  const selectedPendingInvoices = useMemo<InvoiceDueItem[]>(() => {
    if (!selectedAccount) return [];
    return selectedAccount.invoices
      .filter((inv) => {
        const { isCleared, balancePaise } = computeInvoiceBalanceAndStatus(
          inv.grandTotal,
          inv.amountPaid,
          inv.status,
          inv.balanceDue
        );
        return !isCleared && balancePaise > 0;
      })
      .map((inv) => ({
        id: inv.invoiceNumber,
        rawInvoiceId: inv.invoiceId,
        invoiceNumber: inv.invoiceNumber,
        invoiceCategory: inv.invoiceCategory,
        amount: inv.grandTotal,
        paid: inv.amountPaid,
        balanceDue: inv.balanceDue,
        dueDate: inv.dueDate,
      }));
  }, [selectedAccount]);

  const handleViewSalesInvoice = useCallback(
    async (inv: DueCustomerInvoiceItem, account: DueCustomerSummaryRecord) => {
      setSelectedInvoiceOrder(buildSalesOrderFromDueInvoice(inv, account));
      setIsInvoiceOpen(true);
      setIsInvoiceLoading(true);

      try {
        const directOrder = await salesService.getOrderById(inv.invoiceNumber);
        if (directOrder) {
          setSelectedInvoiceOrder(directOrder);
          return;
        }

        const invoices = await unifiedInvoiceService.getInvoices({ search: inv.invoiceNumber });
        const matched = invoices.find(
          (i) => i.id === inv.invoiceId || i.invoiceNumber === inv.invoiceNumber
        );
        if (matched) {
          if (matched.sourceId && matched.sourceType === "sales_order") {
            const sourceOrder = await salesService.getOrderById(matched.sourceId);
            if (sourceOrder) {
              setSelectedInvoiceOrder(sourceOrder);
              return;
            }
          }
          setSelectedInvoiceOrder(
            buildSalesOrderFromDueInvoice(inv, account, {
              subtotal: matched.subtotal,
              taxAmount: matched.taxAmount,
              discountAmount: matched.discountAmount,
              sourceId: matched.sourceId,
              notes: matched.notes,
            })
          );
        }
      } catch (err: unknown) {
        console.warn("Could not fetch full invoice breakdown from backend, using resolved summary:", err);
      } finally {
        setIsInvoiceLoading(false);
      }
    },
    []
  );

  const handleSaveDueDate = async (inv: DueCustomerInvoiceItem) => {
    if (!tempDueDate) {
      toast.error("Please select a valid due date");
      return;
    }
    setSavingDueDate(true);
    try {
      await unifiedInvoiceService.updateInvoiceDueDate(
        inv.invoiceId,
        tempDueDate,
        tempDueNote.trim() || null
      );
      toast.success(`Updated due date & note for ${inv.invoiceNumber}`);
      setEditingInvoiceId(null);
      setTempDueNote("");
      await loadDueCustomers();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update invoice due date");
    } finally {
      setSavingDueDate(false);
    }
  };

  return (
    <AppShell
      title={
        selectedCustKey && selectedAccount ? (
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
              onClick={() => setSelectedCustKey(null)}
              title="Back to Due Customers List"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-bold tracking-tight">Due Payments</span>
          </div>
        ) : (
          "Due Payments"
        )
      }
      actions={
        !selectedCustKey && hasPermission("payments:collect") ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setImportOpen(true)}
            className="gap-1.5 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Opening Dues CSV
          </Button>
        ) : undefined
      }
    >
      {selectedCustKey && selectedAccount ? (
        <div className="space-y-5 max-w-6xl mx-auto pb-12">
          {/* Top Customer / Walk-in Summary Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-card p-5 rounded-xl border border-border/70 shadow-[var(--shadow-elegant)]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">{selectedAccount.customerName}</h2>
                <Badge variant="outline" className="font-mono text-xs bg-muted/40">
                  {selectedAccount.customerCode}
                </Badge>
                {getCustomerTypeBadge(selectedAccount)}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                {selectedAccount.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-primary" /> {selectedAccount.phone}
                  </span>
                )}
                {selectedAccount.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-primary" /> {selectedAccount.email}
                  </span>
                )}
                {(selectedAccount.address || selectedAccount.city) && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" />{" "}
                    {[selectedAccount.address, selectedAccount.city].filter(Boolean).join(", ")}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedAccount.customerId && (
                <Button variant="outline" size="sm" className="h-9 text-xs font-semibold gap-1.5" asChild>
                  <Link to="/customers/$id" params={{ id: selectedAccount.customerId }}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    Customer Profile
                  </Link>
                </Button>
              )}
              {selectedPendingInvoices.length > 0 && (
                <Button
                  size="sm"
                  className="h-9 font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                  onClick={() => {
                    setCollectTargetInvoiceId(null);
                    setCollectModalOpen(true);
                  }}
                >
                  <Sparkles className="h-4 w-4" />
                  Collect Payment
                </Button>
              )}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Total Billed"
              value={`₹${selectedAccount.totalBilled.toLocaleString("en-IN")}`}
              icon={Receipt}
              tone="primary"
            />
            <StatCard
              label="Amount Received"
              value={`₹${selectedAccount.totalPaid.toLocaleString("en-IN")}`}
              icon={CheckCircle2}
              tone="success"
              valueClassName="text-emerald-600"
            />
            <StatCard
              label="Pending Balance"
              value={`₹${selectedAccount.totalDueAmount.toLocaleString("en-IN")}`}
              icon={IndianRupee}
              tone={selectedAccount.totalDueAmount > 0 ? "destructive" : "success"}
              valueClassName={selectedAccount.totalDueAmount > 0 ? "text-destructive" : "text-emerald-600"}
            />
            <StatCard
              label="Earliest Due Date"
              value={selectedAccount.earliestDueDate ? formatDisplayDate(selectedAccount.earliestDueDate) : "Cleared"}
              icon={Calendar}
              tone="warning"
            />
          </div>

          {/* Detail Tabs: Invoices & Authoritative Ledger */}
          <Tabs value={detailTab} onValueChange={(v) => setDetailTab(v as "invoices" | "ledger")} className="space-y-4">
            <TabsList>
              <TabsTrigger value="invoices">
                Due & Settled Invoices ({selectedAccount.invoices.length})
              </TabsTrigger>
              <TabsTrigger value="ledger">Statement Ledger</TabsTrigger>
            </TabsList>

            <TabsContent value="invoices">
              {(() => {
                const pendingCount = selectedAccount.invoices.filter((inv) => {
                  const { isCleared } = computeInvoiceBalanceAndStatus(
                    inv.grandTotal,
                    inv.amountPaid,
                    inv.status,
                    inv.balanceDue
                  );
                  return !isCleared;
                }).length;
                const receivedCount = selectedAccount.invoices.length - pendingCount;

                const visibleInvoices = selectedAccount.invoices
                  .filter((inv) => {
                    const { isCleared } = computeInvoiceBalanceAndStatus(
                      inv.grandTotal,
                      inv.amountPaid,
                      inv.status,
                      inv.balanceDue
                    );
                    if (detailInvoiceFilter === "pending") return !isCleared;
                    if (detailInvoiceFilter === "received") return isCleared;
                    return true;
                  })
                  .sort((a, b) => {
                    const bTs = Number(b.createdDate ?? b.invoiceDate ?? 0);
                    const aTs = Number(a.createdDate ?? a.invoiceDate ?? 0);
                    return bTs - aTs;
                  });

                return (
                  <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b bg-muted/30">
                      <div className="flex flex-wrap items-center gap-2">
                        <Receipt className="h-4 w-4 text-primary" />
                        <span className="font-bold text-sm text-foreground">Invoice Breakdown</span>
                        <Badge variant="outline" className="text-[10px] font-bold border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
                          {pendingCount} Pending
                        </Badge>
                        {receivedCount > 0 && (
                          <Badge variant="outline" className="text-[10px] font-bold border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10">
                            {receivedCount} Received
                          </Badge>
                        )}
                      </div>

                      <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setDetailInvoiceFilter("all")}
                          className={cn(
                            "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                            detailInvoiceFilter === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          All ({selectedAccount.invoices.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailInvoiceFilter("pending")}
                          className={cn(
                            "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                            detailInvoiceFilter === "pending" ? "bg-amber-600 text-white" : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Pending ({pendingCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailInvoiceFilter("received")}
                          className={cn(
                            "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                            detailInvoiceFilter === "received" ? "bg-emerald-600 text-white" : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Received ({receivedCount})
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b bg-muted/30 text-left uppercase tracking-wide text-muted-foreground font-semibold">
                            <th className="px-4 py-3">Invoice #</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Invoice Date</th>
                            <th className="px-4 py-3">Due Date</th>
                            <th className="px-4 py-3 text-right">Billed</th>
                            <th className="px-4 py-3 text-right">Received</th>
                            <th className="px-4 py-3 text-right">Balance</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleInvoices.length === 0 ? (
                            <tr>
                              <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                                {detailInvoiceFilter === "received"
                                  ? "No cleared due invoices yet."
                                  : detailInvoiceFilter === "pending"
                                    ? "All due payments cleared for this buyer!"
                                    : "No invoices found."}
                              </td>
                            </tr>
                          ) : (
                            visibleInvoices.map((inv) => {
                              const { balance, isCleared, displayStatus } = computeInvoiceBalanceAndStatus(
                                inv.grandTotal,
                                inv.amountPaid,
                                inv.status,
                                inv.balanceDue
                              );
                              const overdueRow = !isCleared && (inv.status === "Overdue" || isDatePastDue(inv.dueDate));
                              const effectiveStatus = overdueRow ? "Overdue" : displayStatus;

                              return (
                                <tr
                                  key={inv.invoiceId}
                                  className={cn(
                                    "border-b last:border-0 transition-colors",
                                    isCleared ? "hover:bg-emerald-500/5 bg-emerald-500/[0.02]" : "hover:bg-muted/30"
                                  )}
                                >
                                  <td className="px-4 py-3 font-mono font-bold">
                                    <Link to="/billing/$id" params={{ id: inv.invoiceNumber }} className="text-primary hover:underline">
                                      {inv.invoiceNumber}
                                    </Link>
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border bg-muted text-foreground">
                                      {inv.invoiceCategory || "General"}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 tabular-nums text-muted-foreground">
                                    {formatDisplayDate(inv.invoiceDate)}
                                  </td>
                                  <td className="px-4 py-3">
                                    {editingInvoiceId === inv.invoiceId ? (
                                      <div className="space-y-1.5 min-w-[200px]">
                                        <div className="flex items-center gap-1">
                                          <input
                                            type="date"
                                            value={tempDueDate}
                                            onChange={(e) => setTempDueDate(e.target.value)}
                                            className="rounded border border-border/70 bg-background px-2 py-1 text-xs shadow-sm"
                                          />
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            disabled={savingDueDate}
                                            className="h-7 w-7 text-emerald-600 cursor-pointer"
                                            onClick={() => void handleSaveDueDate(inv)}
                                          >
                                            <Check className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            disabled={savingDueDate}
                                            className="h-7 w-7 text-destructive cursor-pointer"
                                            onClick={() => {
                                              setEditingInvoiceId(null);
                                              setTempDueNote("");
                                            }}
                                          >
                                            <X className="h-4 w-4" />
                                          </Button>
                                        </div>
                                        <input
                                          type="text"
                                          placeholder="Enter due note (optional)"
                                          value={tempDueNote}
                                          onChange={(e) => setTempDueNote(e.target.value)}
                                          className="w-full rounded border border-border/70 bg-background px-2 py-1 text-xs shadow-sm"
                                        />
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1">
                                        <span className="font-semibold text-foreground">
                                          {inv.dueDate ? formatDisplayDate(inv.dueDate) : "—"}
                                        </span>
                                        {!isCleared && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingInvoiceId(inv.invoiceId);
                                              setTempDueDate(inv.dueDate ? formatDateISO(inv.dueDate, "") : "");
                                              setTempDueNote(inv.dueNote || "");
                                            }}
                                            className="text-muted-foreground hover:text-primary p-1 rounded hover:bg-muted/50 cursor-pointer"
                                            title="Update Promised Due Date & Note"
                                          >
                                            <Pencil className="h-3 w-3" />
                                          </button>
                                        )}
                                        {(!isCleared || Boolean(inv.dueNote)) && (
                                          <Popover>
                                            <PopoverTrigger asChild>
                                              <button
                                                type="button"
                                                className={cn(
                                                  "p-1 rounded hover:bg-muted/50 cursor-pointer transition-colors",
                                                  inv.dueNote
                                                    ? "text-blue-600 hover:text-blue-700"
                                                    : "text-muted-foreground hover:text-foreground"
                                                )}
                                                title={inv.dueNote ? "View Due Note" : "View Due Note (No note added)"}
                                              >
                                                <Eye className="h-3.5 w-3.5" />
                                              </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-72 p-3 text-xs space-y-2 shadow-lg" align="start">
                                              <div className="flex items-center justify-between border-b pb-1.5">
                                                <span className="font-bold text-foreground">Due Payment Note</span>
                                                <span className="text-[10px] font-mono text-muted-foreground">
                                                  {inv.invoiceNumber}
                                                </span>
                                              </div>
                                              {inv.dueDate && (
                                                <div className="text-[11px] text-muted-foreground">
                                                  Promised Due Date:{" "}
                                                  <span className="font-semibold text-foreground">
                                                    {formatDisplayDate(inv.dueDate)}
                                                  </span>
                                                </div>
                                              )}
                                              <div className="rounded-md bg-muted/40 border border-border/60 p-2.5 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                                                {inv.dueNote ? (
                                                  inv.dueNote
                                                ) : (
                                                  <span className="italic text-muted-foreground">
                                                    No note added for this due payment.
                                                  </span>
                                                )}
                                              </div>
                                            </PopoverContent>
                                          </Popover>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-right font-semibold">
                                    ₹{inv.grandTotal.toLocaleString("en-IN")}
                                  </td>
                                  <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                                    ₹{inv.amountPaid.toLocaleString("en-IN")}
                                  </td>
                                  <td className={cn("px-4 py-3 text-right font-bold", isCleared ? "text-emerald-600" : "text-destructive")}>
                                    ₹{balance.toLocaleString("en-IN")}
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge tone={getDueBadgeTone(effectiveStatus)}>{effectiveStatus}</StatusBadge>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center justify-center gap-1.5">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 rounded-full hover:bg-muted cursor-pointer shrink-0"
                                        title="View Sales Invoice"
                                        onClick={() => void handleViewSalesInvoice(inv, selectedAccount)}
                                      >
                                        <Receipt className="h-3.5 w-3.5 text-blue-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 rounded-full hover:bg-muted cursor-pointer shrink-0"
                                        title="Payment Receipts & History"
                                        onClick={() =>
                                          setHistoryDrawerInvoice({
                                            id: inv.invoiceId,
                                            invoiceNumber: inv.invoiceNumber,
                                          })
                                        }
                                      >
                                        <History className="h-3.5 w-3.5 text-amber-600" />
                                      </Button>
                                      {!isCleared ? (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 text-[11px] gap-1 border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 hover:border-emerald-500 cursor-pointer font-bold"
                                          onClick={() => {
                                            setCollectTargetInvoiceId(inv.invoiceId);
                                            setCollectModalOpen(true);
                                          }}
                                        >
                                          <CreditCard className="h-3 w-3" />
                                          Pay Due
                                        </Button>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                                          <CheckCircle2 className="h-3 w-3" />
                                          Received
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                        {visibleInvoices.length > 0 && (
                          <tfoot>
                            <tr className="border-t bg-muted/20 font-bold text-xs">
                              <td colSpan={4} className="px-4 py-3 text-muted-foreground uppercase tracking-wide">
                                Total ({visibleInvoices.length} {visibleInvoices.length === 1 ? "invoice" : "invoices"})
                              </td>
                              <td className="px-4 py-3 text-right">
                                ₹{visibleInvoices.reduce((s, i) => s + i.grandTotal, 0).toLocaleString("en-IN")}
                              </td>
                              <td className="px-4 py-3 text-right text-emerald-600">
                                ₹{visibleInvoices.reduce((s, i) => s + i.amountPaid, 0).toLocaleString("en-IN")}
                              </td>
                              <td className="px-4 py-3 text-right text-destructive font-black">
                                ₹{visibleInvoices.reduce((s, i) => s + i.balanceDue, 0).toLocaleString("en-IN")}
                              </td>
                              <td colSpan={2} />
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </Card>
                );
              })()}
            </TabsContent>

            <TabsContent value="ledger">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold">Statement Ledger</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Authoritative chronological invoice charges (Debits) and payment receipts (Credits).
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs gap-1 cursor-pointer"
                    onClick={() => void loadLedger(selectedAccount.customerKey)}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Refresh
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ledgerData?.summary && (
                    <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-muted/20 border text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Invoiced</span>
                        <span className="text-base font-bold text-foreground">
                          ₹{ledgerData.summary.totalInvoiced.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Received</span>
                        <span className="text-base font-bold text-emerald-600">
                          ₹{ledgerData.summary.totalPaid.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold">Current Balance</span>
                        <span className={cn("text-base font-bold", ledgerData.summary.currentOutstanding > 0 ? "text-destructive" : "text-emerald-600")}>
                          ₹{ledgerData.summary.currentOutstanding.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  )}

                  {(Number(ledgerData?.summary?.totalUnallocatedAdvance || 0) > 0 ||
                    Number(ledgerData?.summary?.creditNotes?.availableCreditAmount || 0) > 0 ||
                    Number(ledgerData?.summary?.creditNotes?.totalCreditAmount || 0) > 0) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold">Available Advance &amp; Credit Notes:</span>
                        {Number(ledgerData?.summary?.totalUnallocatedAdvance || 0) > 0 && (
                          <span>
                            Payment Advance:{" "}
                            <strong>
                              ₹{Number(ledgerData?.summary?.totalUnallocatedAdvance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </strong>
                          </span>
                        )}
                        {Number(ledgerData?.summary?.creditNotes?.availableCreditAmount || 0) > 0 && (
                          <span>
                            Credit Notes:{" "}
                            <strong>
                              ₹{Number(ledgerData?.summary?.creditNotes?.availableCreditAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </strong>
                          </span>
                        )}
                      </div>
                      <span className="font-bold">
                        ₹
                        {Number(
                          ledgerData?.summary?.totalAvailableAdvanceAndCredit ??
                            (Number(ledgerData?.summary?.totalUnallocatedAdvance || 0) +
                              Number(ledgerData?.summary?.creditNotes?.availableCreditAmount || 0))
                        ).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  <div className="border rounded-lg overflow-x-auto">
                    {ledgerLoading ? (
                      <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs font-medium">Loading financial ledger...</span>
                      </div>
                    ) : ledgerError ? (
                      <div className="p-10 text-center flex flex-col items-center justify-center gap-3">
                        <AlertTriangle className="h-7 w-7 text-destructive" />
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-destructive">Failed to load customer ledger</p>
                          <p className="text-xs text-muted-foreground max-w-md">{ledgerError}</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5 cursor-pointer"
                          onClick={() => void loadLedger(selectedAccount.customerKey)}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          Retry
                        </Button>
                      </div>
                    ) : (
                      <table className="w-full text-sm min-w-[680px]">
                        <thead>
                          <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Reference #</th>
                            <th className="px-4 py-3">Description</th>
                            <th className="px-4 py-3 text-right text-rose-600">Debit</th>
                            <th className="px-4 py-3 text-right text-emerald-600">Credit</th>
                            <th className="px-4 py-3 text-right">Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(ledgerData?.entries || []).length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-10 text-center text-muted-foreground italic text-xs">
                                No ledger transactions logged yet.
                              </td>
                            </tr>
                          ) : (
                            (ledgerData?.entries || []).map((entry) => (
                              <tr key={entry.id} className="border-b last:border-0 hover:bg-muted/10">
                                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDisplayDate(entry.date)}</td>
                                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">
                                  {entry.referenceNumber.startsWith("REC-") ? (
                                    <button
                                      type="button"
                                      className="inline-flex items-center gap-1 hover:underline text-primary cursor-pointer font-bold"
                                      onClick={() => setActiveReceiptNumber(entry.referenceNumber)}
                                    >
                                      <Receipt className="h-3 w-3" />
                                      {entry.referenceNumber}
                                    </button>
                                  ) : entry.referenceNumber.startsWith("CN-") ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                                      <ReceiptText className="h-3 w-3" />
                                      {entry.referenceNumber}
                                    </span>
                                  ) : (
                                    entry.referenceNumber
                                  )}
                                </td>
                                <td className="px-4 py-3 text-xs text-foreground/80">{entry.description}</td>
                                <td className="px-4 py-3 text-right font-bold text-rose-600">
                                  {entry.debit > 0 ? `₹${entry.debit.toLocaleString("en-IN")}` : "—"}
                                </td>
                                <td className="px-4 py-3 text-right font-bold text-emerald-600">
                                  {entry.credit > 0 ? `₹${entry.credit.toLocaleString("en-IN")}` : "—"}
                                </td>
                                <td className="px-4 py-3 text-right font-extrabold text-foreground">
                                  ₹{entry.runningBalance.toLocaleString("en-IN")}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Top Summary Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Due Payments Accounts"
              value={String(stats.totalDueCustomersCount)}
              icon={Users}
              tone="primary"
            />
            <StatCard
              label="Total Due Amount Value"
              value={`₹${stats.totalDueValue.toLocaleString("en-IN")}`}
              icon={IndianRupee}
              tone="destructive"
              valueClassName="text-destructive"
            />
            <StatCard
              label="Total Overdue Amount Value"
              value={`₹${stats.totalOverdueValue.toLocaleString("en-IN")}`}
              icon={Clock}
              tone="destructive"
              valueClassName="text-destructive"
            />
          </div>

          {/* Search & Filter Toolbar */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-xs shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search customer, walk-in phone, code, or invoice #…"
                  className="h-10 rounded-full border-border/70 pl-9 text-xs"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <Select value={customerTypeFilter} onValueChange={(v) => setCustomerTypeFilter(v as CustomerTypeFilter)}>
                  <SelectTrigger className="h-10 w-44 bg-background text-xs">
                    <SelectValue placeholder="Customer Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Account Types</SelectItem>
                    <SelectItem value="regular">Existing Customers</SelectItem>
                    <SelectItem value="service_guest">Service Guests</SelectItem>
                    <SelectItem value="walkin">Walk-in Billing</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-10 w-44 bg-background text-xs">
                    <SelectValue placeholder="Category Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Product Sale">Product Sales</SelectItem>
                    <SelectItem value="Spare Part Sale">Spare Part Sales</SelectItem>
                    <SelectItem value="Combined Sale">Combined Sales</SelectItem>
                    <SelectItem value="AMC Subscription">AMC Plans</SelectItem>
                    <SelectItem value="Warranty Service">Warranty Services</SelectItem>
                    <SelectItem value="Service Booking">Service Bookings</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                  <SelectTrigger className="h-10 w-40 bg-background text-xs">
                    <SelectValue placeholder="Due Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active Dues</SelectItem>
                    <SelectItem value="overdue">Overdue Only</SelectItem>
                    <SelectItem value="settled">Settled / Cleared</SelectItem>
                    <SelectItem value="all">All (Active + Settled)</SelectItem>
                  </SelectContent>
                </Select>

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
          </div>

          <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

          {loading ? (
            <Card className="p-16 text-center border-border/70 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
              <span className="text-xs font-medium">Loading live due payments across invoices...</span>
            </Card>
          ) : loadError ? (
            <Card className="p-12 text-center border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center gap-3">
              <AlertTriangle className="h-8 w-8 text-destructive" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-destructive">Failed to load due payments</p>
                <p className="text-xs text-muted-foreground max-w-md">{loadError}</p>
              </div>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 cursor-pointer" onClick={() => void loadDueCustomers()}>
                <RotateCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </Card>
          ) : viewMode === "table" ? (
            <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">SL.No.</th>
                      <th className="px-4 py-3 font-semibold">Customer / Buyer</th>
                      <th className="px-4 py-3 font-semibold">Contact Number</th>
                      <th className="px-4 py-3 font-semibold text-center">Invoices Status</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        <TableSortHeader
                          label="Total Due Amount"
                          sortKey="totalDueAmount"
                          variant="amount"
                          align="right"
                          activeSortBy={sortBy}
                          activeSortOrder={sortOrder}
                          onSort={(key, order) => {
                            setSortBy(key as "totalDueAmount" | "earliestDueDate");
                            setSortOrder(order);
                            setCurrentPage(1);
                          }}
                        />
                      </th>
                      <th className="px-4 py-3 font-semibold">
                        <TableSortHeader
                          label="Earliest Due Date"
                          sortKey="earliestDueDate"
                          activeSortBy={sortBy}
                          activeSortOrder={sortOrder}
                          onSort={(key, order) => {
                            setSortBy(key as "totalDueAmount" | "earliestDueDate");
                            setSortOrder(order);
                            setCurrentPage(1);
                          }}
                        />
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedAccounts.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-muted-foreground text-xs italic">
                          No customer or walk-in due payment records match the current filters.
                        </td>
                      </tr>
                    ) : (
                      paginatedAccounts.map((acc, idx) => {
                        const serialNo = String((activePage - 1) * pageSize + idx + 1).padStart(2, "0");
                        const dateDisplay = acc.earliestDueDate ? formatDisplayDate(acc.earliestDueDate) : "—";
                        const hasOverdue = acc.overdueAmount > 0;
                        return (
                          <tr key={acc.customerKey} className="border-b last:border-0 align-middle hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                            <td className="px-4 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">{acc.customerName}</span>
                                {getCustomerTypeBadge(acc)}
                              </div>
                              <div className="text-xs text-muted-foreground font-mono mt-0.5">
                                {acc.customerCode}
                                {acc.city ? ` · ${acc.city}` : ""}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-xs font-mono text-muted-foreground">{acc.phone || "—"}</td>
                            <td className="px-4 py-4 text-center">
                              <div className="flex flex-wrap items-center justify-center gap-1.5">
                                {acc.activeDueInvoicesCount > 0 && (
                                  <Badge variant="secondary" className="font-semibold text-[10px] py-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                                    {acc.activeDueInvoicesCount} Pending
                                  </Badge>
                                )}
                                {acc.clearedDueInvoicesCount > 0 && (
                                  <Badge variant="secondary" className="font-semibold text-[10px] py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                    {acc.clearedDueInvoicesCount} Settled
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <div className={cn("font-semibold", acc.totalDueAmount > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600")}>
                                ₹{acc.totalDueAmount.toLocaleString("en-IN")}
                              </div>
                            </td>
                            <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <span>{acc.totalDueAmount > 0 ? dateDisplay : "Cleared"}</span>
                                {hasOverdue && (
                                  <span className="px-1.5 py-0.5 rounded bg-destructive/10 text-destructive text-[9px] font-bold uppercase tracking-wider">
                                    Overdue
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground ml-auto"
                                onClick={() => setSelectedCustKey(acc.customerKey)}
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
          ) : (
            <div className="space-y-4">
              {paginatedAccounts.length === 0 ? (
                <Card className="p-12 text-center text-muted-foreground border-border/70">
                  No due payment accounts found.
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {paginatedAccounts.map((acc) => {
                    const initials = acc.customerName
                      .split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    return (
                      <Card
                        key={acc.customerKey}
                        className="group overflow-hidden border-border/70 transition-all hover:border-primary/50 hover:shadow-md flex flex-col justify-between"
                      >
                        <CardContent className="p-5 space-y-4">
                          <div className="flex items-start gap-3">
                            <Avatar className="h-10 w-10 shrink-0 border border-border/60">
                              <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                                {initials || "DU"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-xs text-muted-foreground">{acc.customerCode}</span>
                                {getCustomerTypeBadge(acc)}
                              </div>
                              <h4 className="mt-0.5 font-bold text-foreground text-sm truncate" title={acc.customerName}>
                                {acc.customerName}
                              </h4>
                              {acc.city && (
                                <p className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                                  <MapPin className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                                  <span>{acc.city}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="rounded-lg bg-muted/40 p-2.5 text-xs space-y-1">
                            <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                              <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                              <span className="truncate">{acc.phone || "No phone"}</span>
                            </div>
                            {acc.email && (
                              <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                                <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                                <span className="truncate">{acc.email}</span>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/60 p-3 text-xs">
                            <div>
                              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                                Total Due
                              </span>
                              <span className={cn("text-base font-black", acc.totalDueAmount > 0 ? "text-destructive" : "text-emerald-600")}>
                                ₹{acc.totalDueAmount.toLocaleString("en-IN")}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                                Due Date
                              </span>
                              <div className="flex items-center justify-end gap-1 mt-0.5">
                                <span className="font-semibold text-foreground text-xs">
                                  {acc.earliestDueDate ? formatDisplayDate(acc.earliestDueDate) : "Cleared"}
                                </span>
                                {acc.overdueAmount > 0 && (
                                  <span className="px-1.5 py-0.5 rounded bg-destructive/10 text-destructive text-[9px] font-black uppercase">
                                    Overdue
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="border-t pt-3 flex items-center justify-between">
                            <span className="text-[11px] text-muted-foreground">
                              {acc.activeDueInvoicesCount} Pending · {acc.clearedDueInvoicesCount} Settled
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedCustKey(acc.customerKey)}
                              className="h-8 gap-1.5 text-xs font-bold cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View Full Details</span>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Unified Multi-Invoice / Single Invoice Collect Payment Modal */}
      {collectModalOpen && selectedAccount && (
        <CollectPaymentModal
          open={collectModalOpen}
          onOpenChange={setCollectModalOpen}
          customer={{
            id: selectedAccount.customerId,
            ledgerKey: selectedAccount.customerKey,
            name: selectedAccount.customerName,
            phone: selectedAccount.phone,
          }}
          invoices={selectedPendingInvoices}
          preselectedInvoiceId={collectTargetInvoiceId}
          onSuccess={(receiptNumber) => {
            void loadDueCustomers();
            void loadLedger(selectedAccount.customerKey);
            setActiveReceiptNumber(receiptNumber);
          }}
        />
      )}

      {/* Invoice Payment History & Receipts Drawer */}
      {historyDrawerInvoice && (
        <InvoicePaymentHistoryDrawer
          open={!!historyDrawerInvoice}
          onOpenChange={(op) => !op && setHistoryDrawerInvoice(null)}
          invoiceId={historyDrawerInvoice.id}
          invoiceNumber={historyDrawerInvoice.invoiceNumber}
        />
      )}

      {/* Printable Official Payment Receipt Voucher Modal */}
      {activeReceiptNumber && (
        <PaymentReceiptModal
          open={!!activeReceiptNumber}
          onOpenChange={(op) => !op && setActiveReceiptNumber(null)}
          receiptNumberOrId={activeReceiptNumber}
        />
      )}

      {/* Sales Invoice Document Modal (Reusing standard SalesInvoiceDocumentCard) */}
      <Dialog open={isInvoiceOpen} onOpenChange={setIsInvoiceOpen}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] sm:max-w-4xl border-border bg-card max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden shadow-2xl">
          <div className="p-4 pr-12 border-b flex flex-wrap justify-between items-center bg-muted/20 shrink-0 no-print gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <span>Tax Invoice</span>
                  <span className="font-mono text-primary font-bold">
                    {selectedInvoiceOrder?.code || selectedInvoiceOrder?.id}
                  </span>
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Due Payments Statement{selectedAccount ? ` • ${selectedAccount.customerName}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-8 text-xs font-semibold gap-1.5 cursor-pointer shadow-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsInvoiceOpen(false);
                  const targetId = selectedInvoiceOrder?.code || selectedInvoiceOrder?.id;
                  if (targetId) {
                    void router.navigate({ to: "/billing/$id", params: { id: targetId } });
                  }
                }}
                className="h-8 text-xs font-semibold gap-1.5 text-primary hover:text-primary cursor-pointer shadow-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Full Page
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsInvoiceOpen(false)}
                className="h-8 text-xs font-semibold cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 sm:p-5 bg-slate-100/70 dark:bg-slate-950/40">
            {isInvoiceLoading ? (
              <div className="flex flex-col items-center justify-center p-16 space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm font-medium text-muted-foreground">Loading sales invoice statement...</p>
              </div>
            ) : selectedInvoiceOrder ? (
              <div className="max-w-3xl mx-auto shadow-md rounded-xl overflow-hidden bg-white">
                <SalesInvoiceDocumentCard order={selectedInvoiceOrder} branding={branding} />
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground text-sm">
                Invoice details could not be loaded.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <OpeningDuesBulkImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void loadDueCustomers()}
      />
    </AppShell>
  );
}

