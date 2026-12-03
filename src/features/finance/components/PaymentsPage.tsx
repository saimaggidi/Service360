import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { getActiveUser } from "@/lib/permissions";
import { Card, CardContent } from "@/components/ui/card";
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
  IndianRupee,
  Landmark,
  LayoutGrid,
  List,
  Loader2,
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
  const currentUser = getActiveUser();
  const [activeTab, setActiveTab] = useState<ActiveTab>("transactions");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [showFilters, setShowFilters] = useState(false);

  // Date bounds
  const [datePreset, setDatePreset] = useState<PaymentsDatePreset>("all");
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
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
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
        sortOrder: "desc",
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
        `Expense ${saved.code || ""} recorded (${formatInrAmount(saved.amount, true)})`,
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
    setPage(1);
  };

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

  const isAnyRefreshing =
    overviewLoading || txLoading || ledgerLoading || duesLoading;

  return (
    <AppShell
      title="Payments & Unified Ledger"
      subtitle="Live organization cashbook across Sales, Customer Products, Services, AMC, Due Collections, Purchases & Expenses"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={datePreset}
            onValueChange={(val) => {
              setDatePreset(val as PaymentsDatePreset);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[145px] bg-background border-border text-xs font-medium">
              <CalendarDays className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="this_week">This Week</SelectItem>
              <SelectItem value="this_month">This Month</SelectItem>
              <SelectItem value="last_month">Last Month</SelectItem>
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

          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpenseDrawerOpen(true)}
            className="h-9 gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Record Expense
          </Button>

          <Button
            size="sm"
            onClick={() => setActiveTab("dues")}
            className="h-9 gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <IndianRupee className="h-3.5 w-3.5" />
            Collect Due
            {overview && overview.pendingCustomerDueCount > 0 && (
              <Badge className="ml-0.5 bg-primary-foreground/20 text-primary-foreground border-0 px-1.5 py-0 text-[10px] font-bold">
                {overview.pendingCustomerDueCount}
              </Badge>
            )}
          </Button>
        </div>
      }
    >
      {/* Top KPI Cards */}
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
            label="Total Collected (Credits)"
            value={overview ? formatInrAmount(overview.totalCredit, true) : "—"}
            hint={
              overview
                ? `${overview.realizedCreditCount} inflows · This month ${formatInrAmount(overview.monthCollected)}`
                : "Loading realized credits..."
            }
            icon={ArrowDownLeft}
            tone="success"
          />
          <StatCard
            label="Total Paid Out (Debits)"
            value={overview ? formatInrAmount(overview.totalDebit, true) : "—"}
            hint={
              overview
                ? `${overview.realizedDebitCount} outflows · This month ${formatInrAmount(overview.monthOutflow)}`
                : "Loading realized outflows..."
            }
            icon={ArrowUpRight}
            tone="destructive"
          />
          <StatCard
            label="Net Cashflow (Book)"
            value={overview ? formatInrAmount(overview.netCashflow, true) : "—"}
            hint={
              overview
                ? `This month net ${formatInrAmount(overview.monthNetCashflow)} · ${overview.reversedCount} reversed`
                : "Calculating closing balance..."
            }
            icon={Wallet}
            tone={overview && overview.netCashflow < 0 ? "warning" : "primary"}
          />
          <StatCard
            label="Pending Dues & Cleared"
            value={
              overview
                ? formatInrAmount(overview.pendingCustomerDueAmount, true)
                : "—"
            }
            hint={
              overview
                ? `${overview.pendingCustomerDueCount} open · ${overview.overdueCustomerDueCount} overdue · ${overview.dueClearedCount} cleared`
                : "Checking open dues..."
            }
            icon={Clock}
            tone={
              overview && overview.overdueCustomerDueCount > 0
                ? "destructive"
                : "warning"
            }
          />
        </div>
      )}

      {/* Quick Module Breakdown Strip */}
      {overview && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCategoryFilter((prev) =>
                prev === "service" ? "all" : "service",
              );
              setActiveTab("transactions");
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              categoryFilter === "service"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border/70 text-foreground hover:bg-muted/50",
            )}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Service & AMC:</span>
            <span className="font-mono font-bold">
              {formatInrAmount(overview.serviceCollectedAmount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter((prev) =>
                prev === "product" ? "all" : "product",
              );
              setActiveTab("transactions");
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              categoryFilter === "product"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border/70 text-foreground hover:bg-muted/50",
            )}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Products & Sales:</span>
            <span className="font-mono font-bold">
              {formatInrAmount(overview.productCollectedAmount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter((prev) =>
                prev === "due_cleared" ? "all" : "due_cleared",
              );
              setActiveTab("transactions");
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              categoryFilter === "due_cleared"
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-card border-border/70 text-foreground hover:bg-muted/50",
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>Due Cleared ({overview.dueClearedCount}):</span>
            <span className="font-mono font-bold">
              {formatInrAmount(overview.dueClearedAmount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter((prev) =>
                prev === "purchase" ? "all" : "purchase",
              );
              setActiveTab("transactions");
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              categoryFilter === "purchase"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border/70 text-foreground hover:bg-muted/50",
            )}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Stock Purchases:</span>
            <span className="font-mono font-bold">
              {formatInrAmount(overview.purchasePaidAmount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter((prev) =>
                prev === "expenses" ? "all" : "expenses",
              );
              setActiveTab("transactions");
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              categoryFilter === "expenses"
                ? "bg-destructive text-destructive-foreground border-destructive"
                : "bg-card border-border/70 text-foreground hover:bg-muted/50",
            )}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Expenses:</span>
            <span className="font-mono font-bold">
              {formatInrAmount(overview.expensePaidAmount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter((prev) =>
                prev === "referral" ? "all" : "referral",
              );
              setActiveTab("transactions");
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              categoryFilter === "referral"
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-card border-border/70 text-foreground hover:bg-muted/50",
            )}
          >
            <span>Referral Payouts:</span>
            <span className="font-mono font-bold">
              {formatInrAmount(overview.referralPayoutAmount ?? 0)}
            </span>
          </button>

          {overview.pendingSupplierPayableCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setDuesTypeFilter("supplier_payable");
                setDuesStatusFilter("active");
                setActiveTab("dues");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-500/20 cursor-pointer"
            >
              <span>
                Supplier PO Payables ({overview.pendingSupplierPayableCount}):
              </span>
              <span className="font-mono font-bold">
                {formatInrAmount(overview.pendingSupplierPayableAmount)}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Payment Channels Row */}
      {visibleChannels.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {visibleChannels.map((ch) => {
            const Icon = getChannelIcon(ch.channel);
            const isSelected =
              paymentModeFilter.toLowerCase() === ch.channel.toLowerCase();
            return (
              <Card
                key={ch.channel}
                onClick={() => {
                  setPaymentModeFilter((prev) =>
                    prev.toLowerCase() === ch.channel.toLowerCase()
                      ? "all"
                      : ch.channel,
                  );
                  setActiveTab("transactions");
                  setPage(1);
                }}
                className={cn(
                  "cursor-pointer border transition-all hover:shadow-md",
                  isSelected
                    ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                    : "border-border/70 bg-card",
                )}
              >
                <CardContent className="p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground truncate">
                      {ch.channel}
                    </span>
                    <div
                      className={cn(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-md border",
                        CHANNEL_COLOR_MAP[ch.channel],
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div className="mt-2 font-mono text-base font-extrabold text-foreground">
                    {formatInrAmount(ch.netAmount, true)}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      {ch.count} {ch.count === 1 ? "txn" : "txns"}
                    </span>
                    <span className="font-mono text-success">
                      +{formatInrAmount(ch.creditAmount)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Main Ledger Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as ActiveTab)}
        className="mt-5 space-y-4"
      >
        <TabsList className="bg-muted/60 p-1">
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
            value="dues"
            className="text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5" />
            Due & Pending
            {overview && overview.pendingCustomerDueCount > 0 && (
              <Badge className="ml-1 px-1.5 py-0 text-[10px] font-mono bg-amber-500/20 text-amber-700 border-0">
                {overview.pendingCustomerDueCount}
              </Badge>
            )}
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
              <div className="relative min-w-[230px] flex-1">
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
                    <table className="w-full text-sm min-w-[920px]">
                      <thead>
                        <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                          <th className="px-4 py-3">Date & Time</th>
                          <th className="px-4 py-3">Code / Receipt</th>
                          <th className="px-4 py-3">Party</th>
                          <th className="px-4 py-3">Category / Workflow</th>
                          <th className="px-4 py-3">Document #</th>
                          <th className="px-4 py-3">Mode</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {txPage.data.map((tx) => {
                          const isCredit = tx.direction === "Credit";
                          return (
                            <tr
                              key={tx.id}
                              onClick={() => setSelectedTx(tx)}
                              className="cursor-pointer hover:bg-muted/20 transition-colors"
                            >
                              <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                {formatDisplayDateTime(tx.transactionDate)}
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-mono text-xs font-bold text-primary">
                                  {tx.code}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {getSourceLabel(tx.sourceModule)}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-xs font-semibold text-foreground max-w-[180px] truncate">
                                  {tx.partyName}
                                </div>
                                {tx.partyPhone && (
                                  <div className="text-[11px] font-mono text-muted-foreground">
                                    {tx.partyPhone}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap items-center gap-1">
                                  <StatusBadge
                                    tone={getCategoryTone(tx.category)}
                                  >
                                    {tx.category}
                                  </StatusBadge>
                                  {tx.isDueCleared && (
                                    <Badge
                                      variant="outline"
                                      className="bg-emerald-500/10 text-emerald-700 border-emerald-500/25 text-[10px] font-semibold"
                                    >
                                      <CheckCircle2 className="h-3 w-3 mr-0.5" />
                                      Cleared
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-foreground max-w-[150px] truncate">
                                {tx.documentNumber}
                              </td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">
                                <div>{tx.paymentMode}</div>
                                {tx.referenceNo && (
                                  <div className="text-[10px] font-mono text-muted-foreground/80 truncate max-w-[110px]">
                                    {tx.referenceNo}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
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
                                  {formatInrAmount(tx.amount, true)}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge tone={getTxStatusTone(tx.status)}>
                                  {tx.status}
                                </StatusBadge>
                              </td>
                              <td
                                className="px-4 py-3"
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
                                  {tx.receiptNumber &&
                                    tx.sourceModule ===
                                      "payment_transaction" && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                          setActiveReceiptNumber(
                                            tx.receiptNumber,
                                          )
                                        }
                                        className="h-7 px-2 text-xs cursor-pointer"
                                        title="View Official Receipt"
                                      >
                                        <Receipt className="h-3.5 w-3.5 text-primary" />
                                      </Button>
                                    )}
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
                    {txPage.data.map((tx) => {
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
                                {formatInrAmount(tx.amount, true)}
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

        {/* Tab 2: Due & Pending */}
        <TabsContent value="dues" className="mt-0 space-y-3">
          {duesError && (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardContent className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{duesError}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadDues()}
                  className="h-7 text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </CardContent>
            </Card>
          )}
          <PaymentsDuePendingTab
            dues={dues}
            loading={duesLoading}
            dueTypeFilter={duesTypeFilter}
            dueStatusFilter={duesStatusFilter}
            dueSearch={duesSearch}
            onDueTypeChange={setDuesTypeFilter}
            onDueStatusChange={setDuesStatusFilter}
            onDueSearchChange={setDuesSearch}
            onCollectCustomerDue={(item) => setCollectDueItem(item)}
          />
        </TabsContent>

        {/* Tab 3: Day-Wise Cashbook */}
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
          />
        </TabsContent>
      </Tabs>

      {/* Detail Modal */}
      <PaymentsTransactionDetailModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onOpenReceipt={(recNo) => setActiveReceiptNumber(recNo)}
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
