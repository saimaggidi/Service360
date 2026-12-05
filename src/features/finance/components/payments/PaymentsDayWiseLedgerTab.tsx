import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  Loader2,
  Printer,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PaginationBar, StatusBadge } from "@/components/data-primitives";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type {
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
}: PaymentsDayWiseLedgerTabProps) {
  const [expandedDateKey, setExpandedDateKey] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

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
          <thead className="bg-muted/30 text-xs uppercase text-muted-foreground border-b">
            <tr>
              <th className="w-10 px-4 py-3" />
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
                      <td className="px-4 py-3 text-center">
                        <Badge
                          variant="secondary"
                          className="text-[11px] font-mono"
                        >
                          {day.transactionCount}
                        </Badge>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-muted/15">
                        <td colSpan={8} className="p-0">
                          <div className="px-6 py-3 space-y-2 border-t border-border/50">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Transactions on {formatDisplayDate(day.dateKey)}
                            </div>
                            <div className="divide-y divide-border/40 rounded-lg border bg-background">
                              {day.transactions.map((tx) => {
                                const isCr = tx.direction === "Credit";
                                return (
                                  <div
                                    key={tx.id}
                                    onClick={() => onInspectTransaction(tx)}
                                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-muted/30 cursor-pointer text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="font-mono font-bold text-primary">
                                        {tx.code}
                                      </span>
                                      <StatusBadge
                                        tone={
                                          tx.isDueCleared ? "success" : "muted"
                                        }
                                      >
                                        {tx.category}
                                      </StatusBadge>
                                      <span className="font-medium text-foreground truncate">
                                        {tx.partyName}
                                      </span>
                                      <span className="text-muted-foreground">
                                        ({tx.documentNumber})
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      <span className="text-[11px] text-muted-foreground">
                                        {tx.paymentMode}
                                      </span>
                                      <span
                                        className={cn(
                                          "font-mono font-bold",
                                          isCr
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : "text-destructive",
                                        )}
                                      >
                                        {isCr ? "+" : "-"}
                                        {formatInrAmount(tx.amount, true)}
                                      </span>
                                      {tx.receiptNumber &&
                                        tx.sourceModule ===
                                          "payment_transaction" && (
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onOpenReceipt(
                                                tx.receiptNumber || tx.id,
                                              );
                                            }}
                                            className="h-7 px-2 text-xs text-primary"
                                          >
                                            <Printer className="h-3.5 w-3.5" />
                                          </Button>
                                        )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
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
    </Card>
  );
}
