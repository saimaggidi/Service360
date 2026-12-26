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
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { getCategoryTone, getTxStatusTone } from "./payment-badge-meta";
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
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setDaySearch("");
    setDayTypeFilter("all");
    setDayModeFilter("all");
    setDayStatusFilter("all");
  }, [expandedDateKey]);

  const days = ledger?.days ?? [];

  useEffect(() => {
    setCurrentPage(1);
  }, [days.length]);

  const paginatedDays = useMemo(() => {
    const totalPages = Math.ceil(days.length / pageSize) || 1;
    const activePage = Math.min(currentPage, totalPages);
    const start = (activePage - 1) * pageSize;
    return days.slice(start, start + pageSize);
  }, [days, currentPage, pageSize]);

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
                      onClick={() =>
                        setExpandedDateKey(isExpanded ? null : day.dateKey)
                      }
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
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInfoDay(day);
                            }}
                            className="h-6 w-6 p-0 text-primary hover:bg-primary/10 cursor-pointer"
                            title="View Cash / UPI / Card / Bank breakdown for this day"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (() => {
                      const availableTypes = Array.from(
                        new Set(day.transactions.map((t) => t.category)),
                      );
                      const availableModes = Array.from(
                        new Set(day.transactions.map((t) => t.channel || t.paymentMode)),
                      );
                      const availableStatuses = Array.from(
                        new Set(day.transactions.map((t) => t.documentStatus ?? t.status)),
                      );
                      const needle = daySearch.trim().toLowerCase();
                      const filteredTransactions = day.transactions.filter((t) => {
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
                        day.transactions.map((t) => t.documentNumber || t.id),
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
                                    const datePart = formatDisplayDate(tx.transactionDate);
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
                                          <div className="text-xs font-semibold text-foreground max-w-[160px] truncate">
                                            {tx.partyName}
                                          </div>
                                          {tx.partyPhone && (
                                            <div className="text-[11px] font-mono text-muted-foreground">
                                              {tx.partyPhone}
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-3 py-2">
                                          <StatusBadge tone={getCategoryTone(tx.category)}>
                                            {tx.category}
                                          </StatusBadge>
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-foreground whitespace-nowrap">
                                          {tx.documentTotal !== undefined && tx.documentTotal !== null
                                            ? formatInrAmount(tx.documentTotal, true)
                                            : formatInrAmount(tx.amount, true)}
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
                                              const editTarget =
                                                !isServicePaymentEdit &&
                                                onEditTransaction &&
                                                getTransactionEditRoute(tx);
                                              if (!canReceipt && !editTarget && !isServicePaymentEdit)
                                                return null;
                                              return (
                                                <DropdownMenu>
                                                  <DropdownMenuTrigger asChild>
                                                    <Button
                                                      type="button"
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
                                                          onOpenReceipt(tx.receiptNumber || tx.id)
                                                        }
                                                        className="text-xs gap-2 cursor-pointer"
                                                      >
                                                        <Printer className="h-3.5 w-3.5 text-primary" />
                                                        <span>View Receipt</span>
                                                      </DropdownMenuItem>
                                                    )}
                                                    {isServicePaymentEdit && onOpenServiceInvoice && (
                                                      <DropdownMenuItem
                                                        onClick={() => onOpenServiceInvoice(tx)}
                                                        className="text-xs gap-2 cursor-pointer"
                                                      >
                                                        <FileText className="h-3.5 w-3.5 text-primary" />
                                                        <span>View Service Invoice</span>
                                                      </DropdownMenuItem>
                                                    )}
                                                    {isServicePaymentEdit && onEditTransaction && hasPermission("services:edit") && (
                                                      <DropdownMenuItem
                                                        onClick={() => onEditTransaction(tx)}
                                                        className="text-xs gap-2 cursor-pointer"
                                                      >
                                                        <Pencil className="h-3.5 w-3.5 text-primary" />
                                                        <span>Edit Service Payment</span>
                                                      </DropdownMenuItem>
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
                                                        onClick={() => onEditTransaction(tx)}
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
        totalItems={days.length}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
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
