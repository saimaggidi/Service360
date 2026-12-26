import { useCallback, useEffect, useMemo, useState } from "react";
import { hasPermission } from "@/lib/permissions";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { getTransactionEditRoute } from "@/lib/invoice-edit-route";
import { getActiveUser } from "@/lib/permissions";
import { usePersistedViewState } from "@/lib/navigation-history";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyState,
  PaginationBar,
  StatCard,
  StatusBadge,
} from "@/components/data-primitives";
import {
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
  ActiveFilterChips,
  formatFilterDateLabel,
  TableSortHeader,
  getSortChipLabel,
  compareSortValues,
  type TableSortOrder,
  type ActiveFilterChipItem,
} from "@/components/shared";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileCheck2,
  FileText,
  IndianRupee,
  Info,
  Landmark,
  LayoutGrid,
  List,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Smartphone,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-utils";
import { paymentsLedgerService } from "../services/payments-ledger.service";
import { expenseService } from "../services/expense.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { ServiceCompletionClosureModal } from "@/features/services/components/ServiceCompletionClosureModal";
import { CompletedServiceDetailsModal } from "@/features/services/components/CompletedServiceDetailsModal";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import {
  buildCollectModalTarget,
  formatInrAmount,
  resolveDatePresetBounds,
  type PaymentsDatePreset,
} from "../utils/payment-calculations";
import { CollectPaymentModal } from "./CollectPaymentModal";
import { PaymentReceiptModal } from "./PaymentReceiptModal";
import {
  ExpenseClaimDrawer,
  type ExpenseClaimInput,
} from "./ExpenseClaimDrawer";
import { PaymentsTransactionDetailModal } from "./payments/PaymentsTransactionDetailModal";
import { PaymentsDuePendingTab } from "./payments/PaymentsDuePendingTab";
import { PaymentsDayWiseLedgerTab } from "./payments/PaymentsDayWiseLedgerTab";
import {
  CHANNEL_COLOR_MAP,
  getCategoryTone,
  getSourceLabel,
  getTxStatusTone,
} from "./payments/payment-badge-meta";
import type {
  NormalizedPaymentChannel,
  OrgDuesQueryParams,
  OrgLedgerResponse,
  OrgPaymentsOverview,
  OrgPendingDueItem,
  OrgTransactionDirection,
  OrgTransactionSourceModule,
  OrgTransactionsPageResponse,
  OrgUnifiedTransaction,
} from "@/types/payment.types";

type ActiveTab = "transactions" | "dues" | "ledger";
type ViewMode = "table" | "card";

function getChannelIcon(channel: NormalizedPaymentChannel) {
  switch (channel) {
    case "Cash":
      return Banknote;
    case "UPI":
      return Smartphone;
    case "Card":
      return CreditCard;
    case "Bank Transfer":
      return Landmark;
    case "Cheque":
      return FileCheck2;
    default:
      return Wallet;
  }
}

export function PaymentsPage() {
  const router = useRouter();
  const currentUser = getActiveUser();
  const [activeTab, setActiveTab] = usePersistedViewState<ActiveTab>("payments:activeTab", "transactions");
  const [viewMode, setViewMode] = usePersistedViewState<ViewMode>("payments:viewMode", "table");
  const [showFilters, setShowFilters] = useState(false);
  const [todayBreakdownOpen, setTodayBreakdownOpen] = useState(false);

  // Date bounds
  const [datePreset, setDatePreset] = usePersistedViewState<PaymentsDatePreset>("payments:datePreset", "all");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");
  const resolvedDates = useMemo(
    () => resolveDatePresetBounds(datePreset, customFromDate, customToDate),
    [datePreset, customFromDate, customToDate],
  );
  const isCustomDateRangeInvalid =
    datePreset === "custom" &&
    Boolean(customFromDate && customToDate && customFromDate > customToDate);

  // Transactions query filters
  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [searchInput, setSearchInput] = usePersistedViewState("payments:search", "");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const urlSearch = new URLSearchParams(routerSearchStr).get("search");
    if (urlSearch !== null) {
      setSearchInput(urlSearch);
      setDebouncedSearch(urlSearch);
    }
  }, [routerSearchStr, setSearchInput]);
  const [directionFilter, setDirectionFilter] = useState<
    "all" | OrgTransactionDirection
  >("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState<
    "all" | OrgTransactionSourceModule
  >("all");
  const [paymentModeFilter, setPaymentModeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "Completed" | "Reversed" | "Cancelled"
  >("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortOrder, setSortOrder] = useState<TableSortOrder | null>(null);

  // Dues filters
  const [duesStatusFilter, setDuesStatusFilter] =
    useState<NonNullable<OrgDuesQueryParams["status"]>>("active");
  const [duesTypeFilter, setDuesTypeFilter] =
    useState<NonNullable<OrgDuesQueryParams["dueType"]>>("all");
  const [duesSearch, setDuesSearch] = useState("");
  const [debouncedDuesSearch, setDebouncedDuesSearch] = useState("");

  // Live API states
  const [overview, setOverview] = useState<OrgPaymentsOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [staffCashDialogOpen, setStaffCashDialogOpen] = useState(false);

  const [txPage, setTxPage] = useState<OrgTransactionsPageResponse>({
    data: [],
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
  });
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);

  const [ledger, setLedger] = useState<OrgLedgerResponse | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  const [dues, setDues] = useState<OrgPendingDueItem[]>([]);
  const [duesLoading, setDuesLoading] = useState(false);
  const [duesError, setDuesError] = useState<string | null>(null);

  // Interactive modals & drawers
  const [selectedTx, setSelectedTx] = useState<OrgUnifiedTransaction | null>(
    null,
  );
  const [activeReceiptNumber, setActiveReceiptNumber] = useState<string | null>(
    null,
  );
  const [collectDueItem, setCollectDueItem] =
    useState<OrgPendingDueItem | null>(null);
  const [expenseDrawerOpen, setExpenseDrawerOpen] = useState(false);
  const [editingServiceRequest, setEditingServiceRequest] =
    useState<CustomerServiceRequest | null>(null);
  const [viewingServiceInvoiceRequest, setViewingServiceInvoiceRequest] =
    useState<CustomerServiceRequest | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedDuesSearch(duesSearch.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [duesSearch]);

  const loadOverview = useCallback(async () => {
    if (isCustomDateRangeInvalid) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await paymentsLedgerService.getOverview({
        fromDate: resolvedDates.fromDate,
        toDate: resolvedDates.toDate,
      });
      setOverview(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load financial overview";
      setOverviewError(msg);
    } finally {
      setOverviewLoading(false);
    }
  }, [isCustomDateRangeInvalid, resolvedDates.fromDate, resolvedDates.toDate]);

  const loadTransactions = useCallback(async () => {
    if (isCustomDateRangeInvalid) return;
    setTxLoading(true);
    setTxError(null);
    try {
      const res = await paymentsLedgerService.listTransactions({
        search: debouncedSearch || undefined,
        direction: directionFilter,
        category: categoryFilter,
        source: sourceFilter,
        paymentMode: paymentModeFilter,
        status: statusFilter,
        fromDate: resolvedDates.fromDate,
        toDate: resolvedDates.toDate,
        page,
        limit: pageSize,
        sortOrder: sortOrder ?? "desc",
      });
      setTxPage(res);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load transactions";
      setTxError(msg);
    } finally {
      setTxLoading(false);
    }
  }, [
    isCustomDateRangeInvalid,
    debouncedSearch,
    directionFilter,
    categoryFilter,
    sourceFilter,
    paymentModeFilter,
    statusFilter,
    resolvedDates.fromDate,
    resolvedDates.toDate,
    page,
    pageSize,
    sortOrder,
  ]);

  const loadLedger = useCallback(async () => {
    if (isCustomDateRangeInvalid) return;
    setLedgerLoading(true);
    setLedgerError(null);
    try {
      const res = await paymentsLedgerService.getDayWiseLedger({
        fromDate: resolvedDates.fromDate,
        toDate: resolvedDates.toDate,
        direction: directionFilter,
        category: categoryFilter,
      });
      setLedger(res);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load day-wise ledger";
      setLedgerError(msg);
    } finally {
      setLedgerLoading(false);
    }
  }, [
    isCustomDateRangeInvalid,
    resolvedDates.fromDate,
    resolvedDates.toDate,
    directionFilter,
    categoryFilter,
  ]);

  const loadDues = useCallback(async () => {
    setDuesLoading(true);
    setDuesError(null);
    try {
      const list = await paymentsLedgerService.listDues({
        status: duesStatusFilter,
        dueType: duesTypeFilter,
        search: debouncedDuesSearch || undefined,
      });
      setDues(list);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load pending dues";
      setDuesError(msg);
    } finally {
      setDuesLoading(false);
    }
  }, [duesStatusFilter, duesTypeFilter, debouncedDuesSearch]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  useEffect(() => {
    if (activeTab === "ledger") {
      void loadLedger();
    }
  }, [activeTab, loadLedger]);

  useEffect(() => {
    if (activeTab === "dues") {
      void loadDues();
    }
  }, [activeTab, loadDues]);

  const refreshAll = useCallback(() => {
    void loadOverview();
    void loadTransactions();
    if (activeTab === "ledger") void loadLedger();
    if (activeTab === "dues") void loadDues();
  }, [activeTab, loadOverview, loadTransactions, loadLedger, loadDues]);

  const handleDownloadLedgerCsv = async () => {
    if (isCustomDateRangeInvalid) {
      toast.error("Start date cannot be after end date");
      return;
    }
    setExportingCsv(true);
    try {
      const blob = await paymentsLedgerService.downloadLedgerCsv({
        fromDate: resolvedDates.fromDate,
        toDate: resolvedDates.toDate,
        direction: directionFilter,
        category: categoryFilter,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `payments-ledger-${resolvedDates.toDate || resolvedDates.fromDate || "all"}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Cashbook CSV downloaded");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to download CSV";
      toast.error(msg);
    } finally {
      setExportingCsv(false);
    }
  };

  const handleSaveExpense = async (claim: ExpenseClaimInput) => {
    try {
      const saved = await expenseService.create({
        date: claim.date,
        category: claim.category,
        amount: claim.amount,
        submittedBy: claim.submittedBy,
        expenseFor: claim.expenseFor,
        technicianId: claim.technicianId,
        technicianName: claim.technicianName,
        technician: claim.technician,
        paidTo: claim.paidTo,
        paymentMethod: claim.paymentMethod,
        description: claim.description,
        receiptAttached: claim.receiptAttached,
        receiptUrl: claim.receiptUrl,
        notes: claim.description || "Recorded from Payments Ledger",
      });
      toast.success(
        `Expense ${saved.code || ""} recorded (${formatInrAmount(saved.amount)})`,
      );
      refreshAll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save expense";
      toast.error(msg);
      throw err;
    }
  };

  const resetFilters = () => {
    setDirectionFilter("all");
    setCategoryFilter("all");
    setSourceFilter("all");
    setPaymentModeFilter("all");
    setStatusFilter("all");
    setDatePreset("all");
    setCustomFromDate("");
    setCustomToDate("");
    setSortOrder(null);
    setPage(1);
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (directionFilter !== "all") {
      chips.push({
        id: "directionFilter",
        label: "Direction",
        value: directionFilter,
        onRemove: () => {
          setDirectionFilter("all");
          setPage(1);
        },
      });
    }
    if (categoryFilter !== "all") {
      chips.push({
        id: "categoryFilter",
        label: "Workflow",
        value: categoryFilter,
        onRemove: () => {
          setCategoryFilter("all");
          setPage(1);
        },
      });
    }
    if (paymentModeFilter !== "all") {
      chips.push({
        id: "paymentModeFilter",
        label: "Mode",
        value: paymentModeFilter,
        onRemove: () => {
          setPaymentModeFilter("all");
          setPage(1);
        },
      });
    }
    if (sourceFilter !== "all") {
      chips.push({
        id: "sourceFilter",
        label: "Source",
        value: sourceFilter,
        onRemove: () => {
          setSourceFilter("all");
          setPage(1);
        },
      });
    }
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => {
          setStatusFilter("all");
          setPage(1);
        },
      });
    }
    if (datePreset !== "all") {
      chips.push({
        id: "datePreset",
        label: "Date",
        value: formatFilterDateLabel(datePreset, customFromDate, customToDate),
        onRemove: () => {
          setDatePreset("all");
          setCustomFromDate("");
          setCustomToDate("");
          setPage(1);
        },
      });
    }
    if (sortOrder) {
      chips.push({
        id: "sortOrder",
        label: "Date & Time",
        value: getSortChipLabel(sortOrder, "date"),
        onRemove: () => {
          setSortOrder(null);
          setPage(1);
        },
      });
    }
    return chips;
  }, [
    directionFilter,
    categoryFilter,
    paymentModeFilter,
    sourceFilter,
    statusFilter,
    datePreset,
    customFromDate,
    customToDate,
    sortOrder,
  ]);

  const sortedTransactions = useMemo(() => {
    if (!sortOrder) return txPage.data;
    return [...txPage.data].sort((a, b) =>
      compareSortValues(a.transactionDate, b.transactionDate, sortOrder, "date"),
    );
  }, [txPage.data, sortOrder]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (directionFilter !== "all") count += 1;
    if (categoryFilter !== "all") count += 1;
    if (sourceFilter !== "all") count += 1;
    if (paymentModeFilter !== "all") count += 1;
    if (statusFilter !== "all") count += 1;
    if (datePreset !== "all") count += 1;
    return count;
  }, [
    directionFilter,
    categoryFilter,
    sourceFilter,
    paymentModeFilter,
    statusFilter,
    datePreset,
  ]);

  const visibleChannels = useMemo(() => {
    if (!overview) return [];
    return overview.channels.filter(
      (ch) => ch.channel !== "Other" || ch.count > 0,
    );
  }, [overview]);

  const collectModalProps = useMemo(
    () => (collectDueItem ? buildCollectModalTarget(collectDueItem) : null),
    [collectDueItem],
  );

  const resolveServiceRequestFromTx = useCallback(
    async (tx: OrgUnifiedTransaction): Promise<CustomerServiceRequest | null> => {
      let targetServiceRequestId = tx.serviceRequestId || null;
      if (!targetServiceRequestId && tx.documentId) {
        const inv = await unifiedInvoiceService
          .getInvoiceById(tx.documentId)
          .catch(() => null);
        if (inv?.sourceId) {
          targetServiceRequestId = inv.sourceId;
        }
      }
      if (!targetServiceRequestId) {
        toast.error("Could not locate the linked Service Request for this payment.");
        return null;
      }
      const sr = await customerServiceRequestService.getById(targetServiceRequestId);
      if (!sr) {
        toast.error("Linked Service Request not found.");
        return null;
      }
      return sr;
    },
    [],
  );

  const handleEditServicePayment = useCallback(
    async (tx: OrgUnifiedTransaction) => {
      try {
        const sr = await resolveServiceRequestFromTx(tx);
        if (sr) setEditingServiceRequest(sr);
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Failed to load service closure for editing",
        );
      }
    },
    [resolveServiceRequestFromTx],
  );

  const handleOpenServiceInvoice = useCallback(
    async (tx: OrgUnifiedTransaction) => {
      try {
        const sr = await resolveServiceRequestFromTx(tx);
        if (sr) setViewingServiceInvoiceRequest(sr);
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Failed to load service invoice",
        );
      }
    },
    [resolveServiceRequestFromTx],
  );

  const isAnyRefreshing =
    overviewLoading || txLoading || ledgerLoading || duesLoading;

  return (
    <AppShell
      title="Payments & Collections"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={datePreset}
            onValueChange={(val) => {
              setDatePreset(val as PaymentsDatePreset);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[175px] bg-background border-border text-xs font-medium">
              <CalendarDays className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="financial_year">This Financial Year</SelectItem>
              <SelectItem value="this_month">This Month</SelectItem>
              <SelectItem value="this_week">This Week</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="last_month">Last Month</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={refreshAll}
            disabled={isAnyRefreshing}
            className="h-9 gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isAnyRefreshing && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      }
    >
      {/* Top 4 KPI Cards */}
      {overviewError ? (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-destructive font-medium">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
              <span>Unable to load organization overview: {overviewError}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadOverview()}
              className="h-8 text-xs cursor-pointer"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Sales"
            value={
              overview
                ? formatInrAmount(overview.periodSales ?? overview.totalCredit)
                : "—"
            }
            hint={
              overview
                ? `Products ${formatInrAmount(overview.productCollectedAmount)} · Services ${formatInrAmount(overview.serviceCollectedAmount)}`
                : "Loading period sales..."
            }
            icon={Receipt}
            tone="primary"
          />
          <StatCard
            label="Total Collected"
            value={overview ? formatInrAmount(overview.totalCredit) : "—"}
            hint={
              overview
                ? `${overview.realizedCreditCount} inflows · Due cleared ${formatInrAmount(overview.dueClearedAmount)}`
                : "Loading realized collections..."
            }
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            label="Total Due"
            value={
              overview
                ? formatInrAmount(overview.pendingCustomerDueAmount)
                : "—"
            }
            hint={
              overview
                ? `${overview.pendingCustomerDueCount} open · ${overview.overdueCustomerDueCount} overdue · PO payables ${formatInrAmount(overview.pendingSupplierPayableAmount)}`
                : "Checking open dues..."
            }
            icon={Clock}
            tone={
              overview && overview.pendingCustomerDueAmount > 0
                ? "destructive"
                : "warning"
            }
          />
          <StatCard
            label="Total Expenses"
            value={
              overview
                ? formatInrAmount(overview.expensePaidAmount)
                : "—"
            }
            hint={
              overview
                ? `Stock POs ${formatInrAmount(overview.purchasePaidAmount)} · Total outflows ${formatInrAmount(overview.totalDebit)}`
                : "Loading outflows..."
            }
            icon={Wallet}
            tone="warning"
          />
        </div>
      )}

      {/* Today's Sales Summary Bar (Starting with Opening Cash) */}
      {overview?.todaySummary && (
        <Card className="mt-4 border-border/70 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <h2 className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Today&apos;s Sales Summary
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTodayBreakdownOpen(true)}
                className="h-7 px-2.5 text-[11px] font-semibold gap-1 cursor-pointer"
                title="View today's payment mode breakdown (Cash, UPI, Card, Bank Transfer, Cheque)"
              >
                <Info className="h-3.5 w-3.5 text-primary" />
                <span>Mode Breakdown</span>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5 text-primary" />
                  <span>Opening Balance</span>
                </div>
                <div className="font-mono text-base font-extrabold text-foreground">
                  {formatInrAmount(overview.todaySummary.openingCash)}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Receipt className="h-3.5 w-3.5 text-primary" />
                  <span>Total Sales Today</span>
                </div>
                <div className="font-mono text-base font-extrabold text-foreground">
                  {formatInrAmount(overview.todaySummary.salesToday)}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Collected (Cash + Others)</span>
                </div>
                <div className="font-mono text-base font-extrabold text-emerald-600">
                  {formatInrAmount(overview.todaySummary.collectedToday)}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-destructive" />
                  <span>Due Today</span>
                </div>
                <div className="font-mono text-base font-extrabold text-destructive">
                  {formatInrAmount(overview.todaySummary.dueToday)}
                </div>
              </div>

              <div
                className="space-y-0.5"
                title="All realized outflows today: Operating Expenses, Supplier Purchase Order payments, Refunds, and Payouts"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <ArrowUpRight className="h-3.5 w-3.5 text-amber-600" />
                  <span>Outgoing Today</span>
                </div>
                <div className="font-mono text-base font-extrabold text-amber-600">
                  {formatInrAmount(
                    overview.todaySummary.outgoingToday ??
                      overview.todaySummary.expensesToday,
                  )}
                </div>
              </div>

              <div
                className="space-y-0.5"
                title="Opening Balance + Today's Collected - Today's Outflows"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Banknote className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Closing Balance</span>
                </div>
                <div className="font-mono text-base font-extrabold text-emerald-600">
                  {formatInrAmount(overview.todaySummary.closingCash)}
                </div>
              </div>

              <div
                className="space-y-0.5"
                title="Cash collected by field staff today that is still with staff and ready to submit in the office"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5 text-amber-600" />
                  <span>Cash with Staff (To Submit)</span>
                  {(overview.todaySummary.staffCashHoldingList?.length ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => setStaffCashDialogOpen(true)}
                      className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-amber-600 hover:bg-amber-500/15 transition"
                      title="View staff cash submission breakdown"
                      aria-label="View staff cash submission breakdown"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div
                  className={cn(
                    "font-mono text-base font-extrabold flex items-center gap-1.5",
                    (overview.todaySummary.staffCashInHandToday ?? 0) > 0
                      ? "text-amber-600"
                      : "text-muted-foreground",
                  )}
                >
                  <span>
                    {formatInrAmount(
                      overview.todaySummary.staffCashInHandToday ?? 0,
                    )}
                  </span>
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Ready to submit in office
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={staffCashDialogOpen} onOpenChange={setStaffCashDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Wallet className="h-4 w-4 text-amber-600" />
              Staff Cash to Submit Breakdown
            </DialogTitle>
            <DialogDescription className="text-xs">
              Field staff cash collected today and remaining balance to submit in office.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/40 text-[11px] font-semibold uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5">Staff Member</th>
                  <th className="px-3 py-2.5 text-right">Collected</th>
                  <th className="px-3 py-2.5 text-right">Submitted</th>
                  <th className="px-3 py-2.5 text-right">Need to Submit</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(overview?.todaySummary?.staffCashHoldingList ?? []).map((staff) => (
                  <tr key={staff.staffId || staff.staffName} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 font-medium text-foreground">
                      {staff.staffName}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-muted-foreground">
                      {formatInrAmount(staff.collectedAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatInrAmount(staff.submittedAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-amber-600">
                      {formatInrAmount(staff.remainingAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t bg-muted/30 font-semibold">
                <tr>
                  <td className="px-3 py-2">Total</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatInrAmount(
                      (overview?.todaySummary?.staffCashHoldingList ?? []).reduce(
                        (s, st) => s + Number(st.collectedAmount || 0),
                        0,
                      ),
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatInrAmount(
                      (overview?.todaySummary?.staffCashHoldingList ?? []).reduce(
                        (s, st) => s + Number(st.submittedAmount || 0),
                        0,
                      ),
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-bold tabular-nums text-amber-600">
                    {formatInrAmount(overview?.todaySummary?.staffCashInHandToday ?? 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Ledger Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as ActiveTab)}
        className="mt-5 space-y-4"
      >
        <TabsList>
          <TabsTrigger
            value="transactions"
            className="text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <List className="h-3.5 w-3.5" />
            All Transactions
            <Badge
              variant="secondary"
              className="ml-1 px-1.5 py-0 text-[10px] font-mono"
            >
              {txPage.total}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="ledger"
            className="text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Day-Wise Cashbook
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: All Transactions */}
        <TabsContent value="transactions" className="space-y-4 mt-0">
          <div className="rounded-xl border border-border/70 bg-card p-3 shadow-[var(--shadow-elegant)] space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search receipt, invoice, PO, customer, UTR, remarks..."
                  className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <FilterToggleButton
                  isOpen={showFilters}
                  onToggle={() => setShowFilters((s) => !s)}
                  activeCount={activeFilterCount}
                />

                <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                      viewMode === "table"
                        ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                        : "text-muted-foreground hover:bg-muted",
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
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Cards</span>
                  </button>
                </div>
              </div>
            </div>

            <FilterExpandablePanel
              isOpen={showFilters}
              activeCount={activeFilterCount}
              onReset={resetFilters}
              cols={3}
            >
              <FilterField label="Direction">
                <Select
                  value={directionFilter}
                  onValueChange={(val) => {
                    setDirectionFilter(val as "all" | OrgTransactionDirection);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                    <SelectValue placeholder="All Directions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Directions</SelectItem>
                    <SelectItem value="Credit">Credits (Inflows)</SelectItem>
                    <SelectItem value="Debit">Debits (Outflows)</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Category / Workflow">
                <Select
                  value={categoryFilter}
                  onValueChange={(val) => {
                    setCategoryFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Workflows</SelectItem>
                    <SelectItem value="due_cleared">
                      Due Cleared Only
                    </SelectItem>
                    <SelectItem value="due_collection">
                      Due Collections & Cleared
                    </SelectItem>
                    <SelectItem value="service">
                      Service & AMC Payments
                    </SelectItem>
                    <SelectItem value="product">
                      Sales & Product Additions
                    </SelectItem>
                    <SelectItem value="purchase">
                      Stock Purchases (PO)
                    </SelectItem>
                    <SelectItem value="expenses">
                      Operating & Tech Expenses
                    </SelectItem>
                    <SelectItem value="refund">
                      Refunds & Sales Returns
                    </SelectItem>
                    <SelectItem value="referral">
                      Referral Payouts
                    </SelectItem>
                    <SelectItem value="Credit Note Advance">
                      Credit Note Advance
                    </SelectItem>
                    <SelectItem value="Advance Payment">
                      Unallocated Advance
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Payment Mode">
                <Select
                  value={paymentModeFilter}
                  onValueChange={(val) => {
                    setPaymentModeFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                    <SelectValue placeholder="All Modes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Payment Modes</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="Card">Card</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Cheque">Cheque</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Source Ledger">
                <Select
                  value={sourceFilter}
                  onValueChange={(val) => {
                    setSourceFilter(val as "all" | OrgTransactionSourceModule);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                    <SelectValue placeholder="All Sources" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    <SelectItem value="payment_transaction">
                      Receipt Collections
                    </SelectItem>
                    <SelectItem value="invoice_payment">
                      Invoice Settlements
                    </SelectItem>
                    <SelectItem value="sales_order_payment">
                      Sales Order Payments
                    </SelectItem>
                    <SelectItem value="purchase_order_payment">
                      Purchase Order Payments
                    </SelectItem>
                    <SelectItem value="expense">Expense Claims</SelectItem>
                    <SelectItem value="credit_note">Credit Notes</SelectItem>
                    <SelectItem value="customer_refund">
                      Customer Advance Refunds
                    </SelectItem>
                    <SelectItem value="sales_return">
                      Sales Return Refunds
                    </SelectItem>
                    <SelectItem value="referral_commission">
                      Referral Payouts
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Status">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    setStatusFilter(
                      val as "all" | "Completed" | "Reversed" | "Cancelled",
                    );
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Reversed">Reversed</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Custom Date Range">
                <div className="space-y-1">
                  <div className="grid grid-cols-2 gap-1.5">
                    <Input
                      type="date"
                      value={customFromDate}
                      onChange={(e) => {
                        setCustomFromDate(e.target.value);
                        setDatePreset("custom");
                        setPage(1);
                      }}
                      className={cn(
                        "h-9 text-xs bg-background",
                        isCustomDateRangeInvalid && "border-destructive",
                      )}
                      aria-label="From Date"
                    />
                    <Input
                      type="date"
                      value={customToDate}
                      onChange={(e) => {
                        setCustomToDate(e.target.value);
                        setDatePreset("custom");
                        setPage(1);
                      }}
                      className={cn(
                        "h-9 text-xs bg-background",
                        isCustomDateRangeInvalid && "border-destructive",
                      )}
                      aria-label="To Date"
                    />
                  </div>
                  {isCustomDateRangeInvalid && (
                    <p className="text-[11px] text-destructive">
                      From date cannot be after To date
                    </p>
                  )}
                </div>
              </FilterField>
            </FilterExpandablePanel>
          </div>

          <ActiveFilterChips chips={activeFilterChips} onClearAll={resetFilters} />

          <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
            {txLoading ? (
              <div className="flex items-center justify-center py-14 text-xs text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Loading live organization transactions...
              </div>
            ) : txError ? (
              <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                <AlertTriangle className="h-7 w-7 text-destructive mb-2" />
                <div className="text-sm font-semibold text-foreground">
                  Failed to load transactions
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{txError}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadTransactions()}
                  className="mt-3 text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : txPage.data.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={IndianRupee}
                  title="No transactions found"
                  description={
                    activeFilterCount > 0 || debouncedSearch
                      ? "No transactions match your current filters. Try resetting filters or clearing search."
                      : "Transactions from Sales Billing, Product Additions, Service Closures, AMC Contracts, Due Payments, Purchases, Refunds, and Expenses appear here automatically."
                  }
                  action={
                    activeFilterCount > 0 || debouncedSearch ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearchInput("");
                          resetFilters();
                        }}
                      >
                        Reset Filters
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <>
                {viewMode === "table" ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                          <th className="px-4 py-3 font-semibold">
                            <TableSortHeader
                              label="Date & Time"
                              sortKey="transactionDate"
                              activeSortBy={sortOrder ? "transactionDate" : null}
                              activeSortOrder={sortOrder}
                              onSort={(_k, order) => {
                                setSortOrder(order);
                                setPage(1);
                              }}
                            />
                          </th>
                          <th className="px-4 py-3 font-semibold">Ref. / Invoice No.</th>
                          <th className="px-4 py-3 font-semibold">Customer / Supplier</th>
                          <th className="px-4 py-3 font-semibold">Transaction Type</th>
                          <th className="px-4 py-3 text-right font-semibold">Total Amount</th>
                          <th className="px-4 py-3 text-right font-semibold">Received / Paid</th>
                          <th className="px-4 py-3 text-right font-semibold">Remaining Due</th>
                          <th className="px-4 py-3 font-semibold">Status</th>
                          <th className="px-4 py-3 text-center font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {sortedTransactions.map((tx) => {
                          const isCredit = tx.direction === "Credit";
                          const displayStatus = tx.documentStatus ?? tx.status;
                          const docStatusTone =
                            displayStatus === "Paid" || displayStatus === "Completed"
                              ? "success"
                              : displayStatus === "Partially Paid"
                                ? "warning"
                                : displayStatus === "Due" || displayStatus === "Reversed"
                                  ? "destructive"
                                  : getTxStatusTone(tx.status);
                          const hasRemainingDue =
                            tx.remainingDue !== undefined &&
                            tx.remainingDue !== null &&
                            tx.remainingDue > 0;
                          const datePart = formatDisplayDate(tx.transactionDate);
                          return (
                            <tr
                              key={tx.id}
                              onClick={() => setSelectedTx(tx)}
                              className="cursor-pointer hover:bg-muted/20 transition-colors"
                            >
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <div className="text-xs font-medium text-foreground">
                                  {datePart}
                                </div>
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="font-mono text-xs font-bold text-primary max-w-[140px] truncate">
                                  {tx.documentNumber}
                                </div>
                                <div className="font-mono text-[10px] text-muted-foreground">
                                  {tx.code}
                                </div>
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="text-xs font-semibold text-foreground max-w-[160px] truncate">
                                  {tx.partyName}
                                </div>
                                {tx.partyPhone && (
                                  <div className="text-[11px] font-mono text-muted-foreground">
                                    {tx.partyPhone}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5">
                                <StatusBadge tone={getCategoryTone(tx.category)}>
                                  {tx.category}
                                </StatusBadge>
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-foreground whitespace-nowrap">
                                {tx.documentTotal !== undefined && tx.documentTotal !== null
                                  ? formatInrAmount(tx.documentTotal)
                                  : formatInrAmount(tx.amount)}
                              </td>
                              <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                <span
                                  className={cn(
                                    "font-mono text-xs font-extrabold",
                                    tx.status === "Reversed"
                                      ? "line-through text-muted-foreground"
                                      : isCredit
                                        ? "text-success"
                                        : "text-destructive",
                                  )}
                                >
                                  {isCredit ? "+" : "-"}
                                  {formatInrAmount(tx.amount)}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono text-xs whitespace-nowrap">
                                {tx.remainingDue !== undefined && tx.remainingDue !== null ? (
                                  <span
                                    className={cn(
                                      "font-bold",
                                      hasRemainingDue
                                        ? "text-destructive"
                                        : "text-muted-foreground",
                                    )}
                                  >
                                    {formatInrAmount(tx.remainingDue)}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge tone={docStatusTone}>
                                  {displayStatus}
                                </StatusBadge>
                              </td>
                              <td
                                className="px-3 py-2.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex items-center justify-center gap-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setSelectedTx(tx)}
                                    className="h-7 px-2 text-xs cursor-pointer"
                                    title="View Transaction Details"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                  {(() => {
                                    const canReceipt = Boolean(
                                      tx.receiptNumber &&
                                        tx.sourceModule === "payment_transaction",
                                    );
                                    const isServicePaymentEdit =
                                      tx.category === "Service Payment" &&
                                      Boolean(tx.serviceRequestId || tx.documentId);
                                    const editTarget = !isServicePaymentEdit
                                      ? getTransactionEditRoute(tx)
                                      : null;
                                    if (!canReceipt && !editTarget && !isServicePaymentEdit)
                                      return null;
                                    return (
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-7 w-7 p-0 text-xs cursor-pointer"
                                            title="More actions"
                                          >
                                            <MoreVertical className="h-3.5 w-3.5" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-44">
                                          {canReceipt && (
                                            <DropdownMenuItem
                                              onClick={() =>
                                                setActiveReceiptNumber(tx.receiptNumber)
                                              }
                                              className="text-xs gap-2 cursor-pointer"
                                            >
                                              <Receipt className="h-3.5 w-3.5 text-primary" />
                                              <span>View Receipt</span>
                                            </DropdownMenuItem>
                                          )}
                                          {isServicePaymentEdit && (
                                            <>
                                              <DropdownMenuItem
                                                onClick={() => void handleOpenServiceInvoice(tx)}
                                                className="text-xs gap-2 cursor-pointer"
                                              >
                                                <FileText className="h-3.5 w-3.5 text-primary" />
                                                <span>View Service Invoice</span>
                                              </DropdownMenuItem>
                                              {hasPermission("services:edit") && (
                                                <DropdownMenuItem
                                                  onClick={() => void handleEditServicePayment(tx)}
                                                  className="text-xs gap-2 cursor-pointer"
                                                >
                                                  <Pencil className="h-3.5 w-3.5 text-primary" />
                                                  <span>Edit Service Payment</span>
                                                </DropdownMenuItem>
                                              )}
                                            </>
                                          )}
                                          {editTarget &&
                                            ((editTarget.to === "/billing/new" &&
                                              (hasPermission("billing:edit") ||
                                                hasPermission("sales:edit"))) ||
                                              (editTarget.to === "/purchase/new" &&
                                                hasPermission("purchase:edit")) ||
                                              (editTarget.to === "/expenses" &&
                                                hasPermission("expenses:edit")) ||
                                              (editTarget.to === "/credit-notes" &&
                                                hasPermission("billing:edit"))) && (
                                            <DropdownMenuItem
                                              onClick={() =>
                                                router.navigate({
                                                  to: editTarget.to,
                                                  search: editTarget.search,
                                                })
                                              }
                                              className="text-xs gap-2 cursor-pointer"
                                            >
                                              <Pencil className="h-3.5 w-3.5" />
                                              <span>{editTarget.label || "Edit"}</span>
                                            </DropdownMenuItem>
                                          )}
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    );
                                  })()}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
                    {sortedTransactions.map((tx) => {
                      const isCredit = tx.direction === "Credit";
                      return (
                        <Card
                          key={tx.id}
                          onClick={() => setSelectedTx(tx)}
                          className="cursor-pointer border-border/70 hover:border-primary/40 hover:shadow-md transition-all"
                        >
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-mono text-xs font-bold text-primary truncate">
                                  {tx.code}
                                </div>
                                <div className="text-[11px] text-muted-foreground mt-0.5">
                                  {formatDisplayDate(tx.transactionDate)}
                                </div>
                              </div>
                              <StatusBadge tone={getCategoryTone(tx.category)}>
                                {tx.category}
                              </StatusBadge>
                            </div>

                            <div className="flex items-baseline justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-foreground truncate">
                                  {tx.partyName}
                                </div>
                                <div className="text-[11px] font-mono text-muted-foreground truncate">
                                  {tx.documentNumber}
                                </div>
                              </div>
                              <div
                                className={cn(
                                  "font-mono text-base font-extrabold shrink-0",
                                  tx.status === "Reversed"
                                    ? "line-through text-muted-foreground"
                                    : isCredit
                                      ? "text-success"
                                      : "text-destructive",
                                )}
                              >
                                {isCredit ? "+" : "-"}
                                {formatInrAmount(tx.amount)}
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-border/50 pt-2.5 text-[11px] text-muted-foreground">
                              <span>
                                {tx.paymentMode} •{" "}
                                {getSourceLabel(tx.sourceModule)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {tx.isDueCleared && (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                )}
                                <StatusBadge tone={getTxStatusTone(tx.status)}>
                                  {tx.status}
                                </StatusBadge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}

                <PaginationBar
                  currentPage={page}
                  pageSize={pageSize}
                  totalItems={txPage.total}
                  onPageChange={setPage}
                  onPageSizeChange={(nextSize) => {
                    setPageSize(nextSize);
                    setPage(1);
                  }}
                />
              </>
            )}
          </Card>
        </TabsContent>

        {/* Tab 2: Day-Wise Cashbook */}
        <TabsContent value="ledger" className="mt-0 space-y-3">
          {ledgerError && (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardContent className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{ledgerError}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadLedger()}
                  className="h-7 text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </CardContent>
            </Card>
          )}
          <PaymentsDayWiseLedgerTab
            ledger={ledger}
            loading={ledgerLoading}
            exportingCsv={exportingCsv}
            onExportCsv={() => void handleDownloadLedgerCsv()}
            onInspectTransaction={(tx) => setSelectedTx(tx)}
            onOpenReceipt={(recNo) => setActiveReceiptNumber(recNo)}
            onOpenServiceInvoice={(tx) => void handleOpenServiceInvoice(tx)}
            onEditTransaction={(tx) => {
              if (tx.category === "Service Payment") {
                void handleEditServicePayment(tx);
                return;
              }
              const target = getTransactionEditRoute(tx);
              if (target) {
                router.navigate({ to: target.to, search: target.search });
              }
            }}
          />
        </TabsContent>
      </Tabs>

      {/* Detail Modal */}
      <PaymentsTransactionDetailModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onOpenReceipt={(recNo) => setActiveReceiptNumber(recNo)}
        onOpenServiceInvoice={(tx) => void handleOpenServiceInvoice(tx)}
      />

      {/* Official Receipt Voucher Modal */}
      {activeReceiptNumber && (
        <PaymentReceiptModal
          open={!!activeReceiptNumber}
          onOpenChange={(open) => {
            if (!open) setActiveReceiptNumber(null);
          }}
          receiptNumberOrId={activeReceiptNumber}
        />
      )}

      {/* Collect Due Payment Modal */}
      {collectDueItem && collectModalProps && (
        <CollectPaymentModal
          open={!!collectDueItem}
          onOpenChange={(open) => {
            if (!open) setCollectDueItem(null);
          }}
          customer={collectModalProps.customer}
          invoices={collectModalProps.invoices}
          preselectedInvoiceId={collectModalProps.preselectedInvoiceId}
          onSuccess={(receiptNumber) => {
            setCollectDueItem(null);
            setActiveReceiptNumber(receiptNumber);
            refreshAll();
          }}
        />
      )}

      {/* Edit Service Payment / Closure Modal */}
      <ServiceCompletionClosureModal
        open={!!editingServiceRequest}
        onOpenChange={(open) => {
          if (!open) setEditingServiceRequest(null);
        }}
        serviceRequest={editingServiceRequest}
        mode="edit"
        onSuccess={() => {
          setEditingServiceRequest(null);
          refreshAll();
        }}
      />

      {/* Dedicated Service & Maintenance Invoice Modal */}
      <CompletedServiceDetailsModal
        open={!!viewingServiceInvoiceRequest}
        onOpenChange={(open) => {
          if (!open) setViewingServiceInvoiceRequest(null);
        }}
        serviceRequest={viewingServiceInvoiceRequest}
        initialMode="invoice"
      />

      {/* Today's Payment Mode Breakdown Dialog */}
      <Dialog open={todayBreakdownOpen} onOpenChange={setTodayBreakdownOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              <span>Today&apos;s Payment Mode Breakdown</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Realized collections and outflows today across Cash, UPI, Card, Bank Transfer, and Cheque.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-[11px] uppercase text-muted-foreground font-semibold">
                  <th className="px-3 py-2">Payment Mode</th>
                  <th className="px-3 py-2 text-right">Received (+)</th>
                  <th className="px-3 py-2 text-right">Paid Out (-)</th>
                  <th className="px-3 py-2 text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {(overview?.todayChannels ?? []).map((ch) => (
                  <tr key={ch.channel}>
                    <td className="px-3 py-2 font-semibold text-foreground">
                      {ch.channel}
                      <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                        ({ch.count})
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">
                      +{formatInrAmount(ch.creditAmount)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                      -{formatInrAmount(ch.debitAmount)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-foreground">
                      {formatInrAmount(ch.netAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              {(() => {
                const list = overview?.todayChannels ?? [];
                const totCount = list.reduce((s, c) => s + Number(c.count || 0), 0);
                const totCredit = list.reduce((s, c) => s + Number(c.creditAmount || 0), 0);
                const totDebit = list.reduce((s, c) => s + Number(c.debitAmount || 0), 0);
                const totNet = list.reduce((s, c) => s + Number(c.netAmount || 0), 0);
                return (
                  <tfoot>
                    <tr className="border-t-2 bg-muted/40 font-bold text-foreground">
                      <td className="px-3 py-2.5">
                        Total
                        <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                          ({totCount})
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-emerald-600">
                        +{formatInrAmount(totCredit)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-destructive">
                        -{formatInrAmount(totDebit)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">
                        {formatInrAmount(totNet)}
                      </td>
                    </tr>
                  </tfoot>
                );
              })()}
            </table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Expense Claim Drawer */}
      <ExpenseClaimDrawer
        open={expenseDrawerOpen}
        onOpenChange={setExpenseDrawerOpen}
        onSubmitClaim={handleSaveExpense}
        defaultSubmittedBy={currentUser?.name || "Administrator"}
      />
    </AppShell>
  );
}
