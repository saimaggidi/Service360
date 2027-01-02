import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Info,
  Loader2,
  MoreVertical,
  Pencil,
  Printer,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { getTransactionEditRoute } from "@/lib/invoice-edit-route";
import { hasPermission } from "@/lib/permissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { PaginationBar, StatusBadge } from "@/components/data-primitives";
import { formatDateTimeParts, formatDisplayDate, formatDisplayDateTime } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import {
  getCategoryTone,
  getCoverageBadgeClass,
  getCoverageBadgeLabel,
  getTxStatusTone,
} from "./payment-badge-meta";
import type {
  NormalizedPaymentChannel,
  OrgDayWiseLedgerRow,
  OrgLedgerResponse,
  OrgUnifiedTransaction,
} from "@/types/payment.types";
import { formatInrAmount } from "../../utils/payment-calculations";

interface PaymentsDayWiseLedgerTabProps {
  ledger: OrgLedgerResponse | null;
  loading: boolean;
  error?: string | null;
  exportingCsv: boolean;
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  onLoadDayTransactions?: (dateKey: string) => Promise<OrgUnifiedTransaction[]>;
  onExportCsv: () => void;
  onRetry?: () => void;
  onInspectTransaction: (tx: OrgUnifiedTransaction) => void;
  onOpenReceipt: (receiptNumberOrId: string) => void;
  onEditTransaction?: (tx: OrgUnifiedTransaction) => void;
  onOpenServiceInvoice?: (tx: OrgUnifiedTransaction) => void;
}

export function PaymentsDayWiseLedgerTab({
  ledger,
  loading,
  error,
  exportingCsv,
  page,
  pageSize: externalPageSize,
  onPageChange,
  onPageSizeChange,
  onLoadDayTransactions,
  onExportCsv,
  onRetry,
  onInspectTransaction,
  onOpenReceipt,
  onEditTransaction,
  onOpenServiceInvoice,
}: PaymentsDayWiseLedgerTabProps) {
  const [expandedDateKey, setExpandedDateKey] = useState<string | null>(null);
  const [infoDay, setInfoDay] = useState<OrgDayWiseLedgerRow | null>(null);
  const [daySearch, setDaySearch] = useState("");
  const [dayTypeFilter, setDayTypeFilter] = useState("all");
  const [dayModeFilter, setDayModeFilter] = useState("all");
  const [dayStatusFilter, setDayStatusFilter] = useState("all");
  const [localPage, setLocalPage] = useState(1);
  const [localPageSize, setLocalPageSize] = useState(25);
  const [loadedDayTxns, setLoadedDayTxns] = useState<Record<string, OrgUnifiedTransaction[]>>({});
  const [loadingDayKey, setLoadingDayKey] = useState<string | null>(null);

  const isServerPaged = Boolean(onPageChange && onPageSizeChange);
  const currentPage = isServerPaged ? (page ?? ledger?.page ?? 1) : localPage;
  const pageSize = isServerPaged ? (externalPageSize ?? ledger?.limit ?? 25) : localPageSize;

  useEffect(() => {
    setDaySearch("");
    setDayTypeFilter("all");
    setDayModeFilter("all");
    setDayStatusFilter("all");
  }, [expandedDateKey]);

  // Clear lazy-loaded day cache whenever the parent ledger filter/period changes
  useEffect(() => {
    setLoadedDayTxns({});
    setExpandedDateKey(null);
  }, [ledger?.totalCredit, ledger?.totalDebit, ledger?.openingBalanceBeforeRange]);

  const days = ledger?.days ?? [];
  const totalDays = isServerPaged ? (ledger?.totalElements ?? ledger?.total ?? days.length) : days.length;

  useEffect(() => {
    if (!isServerPaged) setLocalPage(1);
  }, [days.length, isServerPaged]);

  const paginatedDays = useMemo(() => {
    if (isServerPaged) return days;
    const totalPages = Math.ceil(days.length / pageSize) || 1;
    const activePage = Math.min(currentPage, totalPages);
    const start = (activePage - 1) * pageSize;
    return days.slice(start, start + pageSize);
  }, [days, currentPage, pageSize, isServerPaged]);

  const handleToggleDay = (day: OrgDayWiseLedgerRow) => {
    const isExpanded = expandedDateKey === day.dateKey;
    if (isExpanded) {
      setExpandedDateKey(null);
      return;
    }
    setExpandedDateKey(day.dateKey);
    const alreadyHas =
      (day.transactions && day.transactions.length > 0) ||
      Boolean(loadedDayTxns[day.dateKey]);
    if (!alreadyHas && onLoadDayTransactions && day.transactionCount > 0) {
      setLoadingDayKey(day.dateKey);
      onLoadDayTransactions(day.dateKey)
        .then((txns) => {
          setLoadedDayTxns((prev) => ({ ...prev, [day.dateKey]: txns }));
        })
        .catch(() => {
          setLoadedDayTxns((prev) => ({ ...prev, [day.dateKey]: [] }));
        })
        .finally(() => {
          setLoadingDayKey((prev) => (prev === day.dateKey ? null : prev));
        });
    }
  };

  return (
    <Card className="border-border/70 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b bg-muted/20 pb-4">
        <div>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Wallet className="h-4.5 w-4.5 text-primary" />
            <span>Organization Day-Wise Cashbook &amp; Running Ledger</span>
          </CardTitle>
          <CardDescription className="text-xs mt-0.5">
            Realized Credits &minus; Realized Debits starting chronologically
            from ₹0 opening balance
            {ledger
              ? ` (Opening before period: ${formatInrAmount(ledger.openingBalanceBeforeRange, true)})`
              : ""}
            . Click any day to inspect entries.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={exportingCsv || loading}
          onClick={onExportCsv}
          className="h-9 text-xs font-semibold gap-1.5 cursor-pointer shrink-0 bg-background"
        >
          {exportingCsv ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5 text-primary" />
          )}
          <span>Download Cashbook CSV</span>
        </Button>
      </CardHeader>

      {ledger && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 px-4 py-3 bg-muted/10 border-b text-xs">
          <div>
            <div className="text-muted-foreground text-[11px]">
              Opening Balance
            </div>
            <div className="font-mono font-bold text-foreground mt-0.5">
              {formatInrAmount(ledger.openingBalanceBeforeRange, true)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-[11px]">
              Period Credits (+)
            </div>
            <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              +{formatInrAmount(ledger.totalCredit, true)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-[11px]">
              Period Debits (-)
            </div>
            <div className="font-mono font-bold text-destructive mt-0.5">
              -{formatInrAmount(ledger.totalDebit, true)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-[11px]">
              Period Net Movement
            </div>
            <div
              className={cn(
                "font-mono font-bold mt-0.5",
                ledger.netChange >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive",
              )}
            >
              {ledger.netChange >= 0 ? "+" : ""}
              {formatInrAmount(ledger.netChange, true)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-[11px]">
              Final Closing Balance
            </div>
            <div className="font-mono font-bold text-primary text-sm mt-0.5">
              {formatInrAmount(ledger.finalClosingBalance, true)}
            </div>
          </div>
        </div>
      )}

      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[760px]">
          <thead className="bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground border-b">
            <tr>
              <th className="w-10 px-4 py-3 font-semibold" />
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold text-right">
                Opening Balance
              </th>
              <th className="px-4 py-3 font-semibold text-right">
                Credits (+)
              </th>
              <th className="px-4 py-3 font-semibold text-right">Debits (-)</th>
              <th className="px-4 py-3 font-semibold text-right">
                Net Day Flow
              </th>
              <th className="px-4 py-3 font-semibold text-right">
                Closing Balance
              </th>
              <th className="px-4 py-3 font-semibold text-center">Entries</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-12 text-center text-muted-foreground text-xs"
                >
                  <Loader2 className="h-5 w-5 animate-spin inline-block mr-2 text-primary" />
                  Building chronological cashbook...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-xs">
                  <div className="inline-flex flex-col items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    <span className="text-destructive font-medium">
                      {error}
                    </span>
                    {onRetry && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onRetry}
                        className="h-7 text-xs cursor-pointer"
                      >
                        Retry
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ) : days.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-12 text-center text-muted-foreground text-xs"
                >
                  No realized cashflow entries match the active date range or
                  filter.
                </td>
              </tr>
            ) : (
              paginatedDays.map((day) => {
                const isExpanded = expandedDateKey === day.dateKey;
                return (
                  <Fragment key={day.dateKey}>
                    <tr
                      onClick={() => handleToggleDay(day)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 text-muted-foreground">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-primary" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground text-xs">
                        {formatDisplayDate(day.dateKey)}
                        <span className="ml-2 text-[10px] font-mono text-muted-foreground">
                          {day.dateKey}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                        {formatInrAmount(day.openingBalance, true)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        +{formatInrAmount(day.totalCredit, true)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-destructive">
                        {day.totalDebit > 0
                          ? `-${formatInrAmount(day.totalDebit, true)}`
                          : "₹0"}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3 text-right font-mono text-xs font-semibold",
                          day.netChange >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-destructive",
                        )}
                      >
                        {day.netChange >= 0 ? "+" : ""}
                        {formatInrAmount(day.netChange, true)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold text-foreground">
                        {formatInrAmount(day.closingBalance, true)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex items-center gap-1">
                          <Badge
                            variant="secondary"
                            className="text-[11px] font-mono"
                          >
                            {day.transactionCount}
                          </Badge>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (() => {
                      const dayTxns =
                        day.transactions && day.transactions.length > 0
                          ? day.transactions
                          : (loadedDayTxns[day.dateKey] ?? []);
                      const isDayLoading = loadingDayKey === day.dateKey;
                      if (isDayLoading) {
                        return (
                          <tr className="bg-muted/15">
                            <td colSpan={8} className="px-4 py-6 text-center text-xs text-muted-foreground border-t border-border/50">
                              <Loader2 className="h-4 w-4 animate-spin inline-block mr-2 text-primary" />
                              Loading entries for {formatDisplayDate(day.dateKey)}…
                            </td>
                          </tr>
                        );
                      }
                      const availableTypes = Array.from(
                        new Set(dayTxns.map((t) => t.category)),
                      );
                      const availableModes = Array.from(
                        new Set(dayTxns.map((t) => t.channel || t.paymentMode)),
                      );
                      const availableStatuses = Array.from(
                        new Set(dayTxns.map((t) => t.documentStatus ?? t.status)),
                      );
                      const needle = daySearch.trim().toLowerCase();
                      const filteredTransactions = dayTxns.filter((t) => {
                        if (dayTypeFilter !== "all" && t.category !== dayTypeFilter) {
                          return false;
                        }
                        if (
                          dayModeFilter !== "all" &&
                          (t.channel || t.paymentMode) !== dayModeFilter
                        ) {
                          return false;
                        }
                        const effStatus = t.documentStatus ?? t.status;
                        if (dayStatusFilter !== "all" && effStatus !== dayStatusFilter) {
                          return false;
                        }
                        if (needle) {
                          const hay = [
                            t.documentNumber,
                            t.code,
                            t.partyName,
                            t.partyPhone,
                            t.category,
                            t.paymentMode,
                          ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase();
                          if (!hay.includes(needle)) return false;
                        }
                        return true;
                      });
                      const totalDocsCount = new Set(
                        dayTxns.map((t) => t.documentNumber || t.id),
                      ).size;
                      const filteredDocsCount = new Set(
                        filteredTransactions.map((t) => t.documentNumber || t.id),
                      ).size;
                      const hasDayFilters =
                        Boolean(daySearch.trim()) ||
                        dayTypeFilter !== "all" ||
                        dayModeFilter !== "all" ||
                        dayStatusFilter !== "all";

                      return (
                      <tr className="bg-muted/15">
                        <td colSpan={8} className="p-0">
                          <div className="px-4 py-3 space-y-2.5 border-t border-border/50">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                  Transactions on {formatDisplayDate(day.dateKey)}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="text-[11px] font-mono font-semibold"
                                >
                                  Showing {filteredTransactions.length} of {day.transactions.length} txns ·{" "}
                                  {filteredDocsCount} of {totalDocsCount} invoices/docs
                                </Badge>
                              </div>
                              {hasDayFilters && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setDaySearch("");
                                    setDayTypeFilter("all");
                                    setDayModeFilter("all");
                                    setDayStatusFilter("all");
                                  }}
                                  className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>Reset</span>
                                </Button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                              <div className="relative">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  value={daySearch}
                                  onChange={(e) => setDaySearch(e.target.value)}
                                  placeholder="Search invoice, party, code..."
                                  className="h-8 pl-8 text-xs bg-background"
                                />
                              </div>

                              <Select
                                value={dayTypeFilter}
                                onValueChange={setDayTypeFilter}
                              >
                                <SelectTrigger className="h-8 text-xs bg-background">
                                  <SelectValue placeholder="Transaction Type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="all">All Transaction Types</SelectItem>
                                  {availableTypes.map((type) => (
                                    <SelectItem key={type} value={type}>
                                      {type}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={dayModeFilter}
                                onValueChange={setDayModeFilter}
                              >
                                <SelectTrigger className="h-8 text-xs bg-background">
                                  <SelectValue placeholder="Payment Mode" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="all">All Modes</SelectItem>
                                  {availableModes.map((mode) => (
                                    <SelectItem key={mode} value={mode}>
                                      {mode}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={dayStatusFilter}
                                onValueChange={setDayStatusFilter}
                              >
                                <SelectTrigger className="h-8 text-xs bg-background">
                                  <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="all">All Statuses</SelectItem>
                                  {availableStatuses.map((st) => (
                                    <SelectItem key={st} value={st}>
                                      {st}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="overflow-x-auto rounded-lg border bg-background">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                                    <th className="px-3 py-2.5 font-semibold">Date &amp; Time</th>
                                    <th className="px-3 py-2.5 font-semibold">Ref. / Invoice No.</th>
                                    <th className="px-3 py-2.5 font-semibold">Customer / Supplier</th>
                                    <th className="px-3 py-2.5 font-semibold">Transaction Type</th>
                                    <th className="px-3 py-2.5 text-right font-semibold">Total Amount</th>
                                    <th className="px-3 py-2.5 text-right font-semibold">Received / Paid</th>
                                    <th className="px-3 py-2.5 text-right font-semibold">Remaining Due</th>
                                    <th className="px-3 py-2.5 font-semibold">Status</th>
                                    <th className="px-3 py-2.5 text-center font-semibold">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border/50">
                                  {filteredTransactions.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={9}
                                        className="px-3 py-6 text-center text-sm text-muted-foreground"
                                      >
                                        No transactions match the selected filters for this day.
                                      </td>
                                    </tr>
                                  ) : (
                                    filteredTransactions.map((tx) => {
                                    const isCr = tx.direction === "Credit";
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
                                    const { date: datePart, time: timePart } = formatDateTimeParts(tx.transactionDate);
                                    return (
                                      <tr
                                        key={tx.id}
                                        onClick={() => onInspectTransaction(tx)}
                                        className="cursor-pointer hover:bg-muted/20 transition-colors"
                                      >
                                        <td className="px-3 py-2 whitespace-nowrap">
                                          <div className="text-xs font-medium text-foreground">
                                            {datePart}
                                          </div>
                                          {timePart && (
                                            <div className="text-[11px] text-muted-foreground/80 mt-0.5 tabular-nums">
                                              {timePart}
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-3 py-2">
                                          <div className="font-mono text-xs font-bold text-primary max-w-[140px] truncate">
                                            {tx.documentNumber}
                                          </div>
                                          <div className="font-mono text-[10px] text-muted-foreground">
                                            {tx.code}
                                          </div>
                                        </td>
                                        <td className="px-3 py-2">
                                          <div className="flex items-center gap-1.5 max-w-[180px]">
                                            <span className="text-xs font-semibold text-foreground truncate">
                                              {tx.partyName}
                                            </span>
                                            {tx.customerSegment === "B2B" && (
                                              <span className="inline-flex shrink-0 items-center rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0 text-[10px] font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                                                B2B
                                              </span>
                                            )}
                                          </div>
                                          {tx.partyPhone && (
                                            <div className="text-[11px] font-mono text-muted-foreground">
                                              {tx.partyPhone}
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-3 py-2">
                                          <div className="flex flex-wrap items-center gap-1">
                                            <StatusBadge tone={getCategoryTone(tx.category)}>
                                              {tx.category}
                                            </StatusBadge>
                                            {getCoverageBadgeLabel(tx.coverageType) && (
                                              <span
                                                className={cn(
                                                  "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none whitespace-nowrap",
                                                  getCoverageBadgeClass(tx.coverageType),
                                                )}
                                              >
                                                {getCoverageBadgeLabel(tx.coverageType)}
                                              </span>
                                            )}
                                            {tx.complaintNumber && (
                                              <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold leading-none text-rose-700 whitespace-nowrap">
                                                Complaint · {tx.complaintNumber}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-foreground whitespace-nowrap">
                                          <div>
                                            {tx.documentTotal !== undefined && tx.documentTotal !== null
                                              ? formatInrAmount(tx.documentTotal, true)
                                              : formatInrAmount(tx.amount, true)}
                                          </div>
                                          {tx.coverageType && (tx.coverageWaiverAmount ?? 0) > 0 && (
                                            <div
                                              className={cn(
                                                "text-[10px] font-medium",
                                                tx.coverageType === "AMC"
                                                  ? "text-indigo-600 dark:text-indigo-400"
                                                  : "text-emerald-600 dark:text-emerald-400",
                                              )}
                                            >
                                              Covered: {formatInrAmount(tx.coverageWaiverAmount ?? 0, true)}
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-right whitespace-nowrap">
                                          <span
                                            className={cn(
                                              "font-mono text-xs font-extrabold",
                                              tx.status === "Reversed"
                                                ? "line-through text-muted-foreground"
                                                : isCr
                                                  ? "text-emerald-600 dark:text-emerald-400"
                                                  : "text-destructive",
                                            )}
                                          >
                                            {isCr ? "+" : "-"}
                                            {formatInrAmount(tx.amount, true)}
                                          </span>
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono text-xs whitespace-nowrap">
                                          {tx.remainingDue !== undefined && tx.remainingDue !== null ? (
                                            <span
                                              className={cn(
                                                "font-bold",
                                                hasRemainingDue
                                                  ? "text-destructive"
                                                  : "text-muted-foreground",
                                              )}
                                            >
                                              {formatInrAmount(tx.remainingDue, true)}
                                            </span>
                                          ) : (
                                            <span className="text-muted-foreground">—</span>
                                          )}
                                        </td>
                                        <td className="px-3 py-2.5">
                                          <StatusBadge tone={docStatusTone}>
                                            {displayStatus}
                                          </StatusBadge>
                                        </td>
                                        <td
                                          className="px-3 py-2"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <div className="flex items-center justify-center gap-1">
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="sm"
                                              onClick={() => onInspectTransaction(tx)}
                                              className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
                                              title="View Transaction Details"
                                            >
                                              <Eye className="h-3.5 w-3.5" />
                                              View
                                            </Button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  }))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                      );
                    })()}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </CardContent>
      <PaginationBar
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalDays}
        disabled={loading}
        pageSizeOptions={[10, 25, 50, 100]}
        onPageChange={(next) => {
          if (onPageChange) onPageChange(next);
          else setLocalPage(next);
        }}
        onPageSizeChange={(next) => {
          if (onPageSizeChange) onPageSizeChange(next);
          else {
            setLocalPageSize(next);
            setLocalPage(1);
          }
        }}
      />

      <Dialog open={Boolean(infoDay)} onOpenChange={(open) => !open && setInfoDay(null)}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              <span>
                {infoDay ? `${formatDisplayDate(infoDay.dateKey)} — Mode Breakdown` : "Mode Breakdown"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Payment mode summary (Cash, UPI, Card, Bank Transfer, Cheque) for this day.
            </DialogDescription>
          </DialogHeader>
          {infoDay && (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-[11px] uppercase text-muted-foreground font-semibold">
                    <th className="px-3 py-2">Mode</th>
                    <th className="px-3 py-2 text-right">Inflow (+)</th>
                    <th className="px-3 py-2 text-right">Outflow (-)</th>
                    <th className="px-3 py-2 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {(
                    ["Cash", "UPI", "Card", "Bank Transfer", "Cheque", "Other"] as NormalizedPaymentChannel[]
                  ).map((ch) => {
                    const matching = infoDay.transactions.filter((t) => t.channel === ch);
                    const cr = matching
                      .filter((t) => t.direction === "Credit")
                      .reduce((s, t) => s + Number(t.amount || 0), 0);
                    const dr = matching
                      .filter((t) => t.direction === "Debit")
                      .reduce((s, t) => s + Number(t.amount || 0), 0);
                    return (
                      <tr key={ch}>
                        <td className="px-3 py-2 font-semibold text-foreground">
                          {ch}
                          <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                            ({matching.length})
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">
                          +{formatInrAmount(cr, true)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                          -{formatInrAmount(dr, true)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-foreground">
                          {formatInrAmount(cr - dr, true)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {(() => {
                  const totCount = infoDay.transactions.length;
                  const totCr = infoDay.transactions
                    .filter((t) => t.direction === "Credit")
                    .reduce((s, t) => s + Number(t.amount || 0), 0);
                  const totDr = infoDay.transactions
                    .filter((t) => t.direction === "Debit")
                    .reduce((s, t) => s + Number(t.amount || 0), 0);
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
                          +{formatInrAmount(totCr, true)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-destructive">
                          -{formatInrAmount(totDr, true)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          {formatInrAmount(totCr - totDr, true)}
                        </td>
                      </tr>
                    </tfoot>
                  );
                })()}
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
