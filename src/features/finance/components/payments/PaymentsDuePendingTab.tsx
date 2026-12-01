import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  HandCoins,
  Loader2,
  Search,
  UserCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PaginationBar,
  StatusBadge,
  type StatusTone,
} from "@/components/data-primitives";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import type { OrgPendingDueItem } from "@/types/payment.types";
import { formatInrAmount } from "../../utils/payment-calculations";

interface PaymentsDuePendingTabProps {
  dues: OrgPendingDueItem[];
  loading: boolean;
  error?: string | null;
  dueTypeFilter: "all" | "customer_due" | "supplier_payable";
  dueStatusFilter: "active" | "overdue" | "settled" | "all";
  dueSearch: string;
  onDueTypeChange: (val: "all" | "customer_due" | "supplier_payable") => void;
  onDueStatusChange: (val: "active" | "overdue" | "settled" | "all") => void;
  onDueSearchChange: (val: string) => void;
  onRetry?: () => void;
  onCollectCustomerDue: (item: OrgPendingDueItem) => void;
}

const DUE_STATUS_TONE: Record<OrgPendingDueItem["status"], StatusTone> = {
  Overdue: "destructive",
  Pending: "warning",
  "Partially Paid": "info",
  Settled: "success",
};

function parseDueType(
  val: string,
): "all" | "customer_due" | "supplier_payable" {
  if (val === "customer_due" || val === "supplier_payable") return val;
  return "all";
}

function parseDueStatus(val: string): "active" | "overdue" | "settled" | "all" {
  if (
    val === "active" ||
    val === "overdue" ||
    val === "settled" ||
    val === "all"
  )
    return val;
  return "active";
}

export function PaymentsDuePendingTab({
  dues,
  loading,
  error,
  dueTypeFilter,
  dueStatusFilter,
  dueSearch,
  onDueTypeChange,
  onDueStatusChange,
  onDueSearchChange,
  onRetry,
  onCollectCustomerDue,
}: PaymentsDuePendingTabProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const summaryStats = useMemo(() => {
    let customerDueTotal = 0;
    let overdueTotal = 0;
    let supplierPayableTotal = 0;
    let settledCount = 0;

    for (const d of dues) {
      if (d.dueType === "customer_due") {
        customerDueTotal += d.outstandingAmount;
        if (d.status === "Overdue") overdueTotal += d.outstandingAmount;
      } else {
        supplierPayableTotal += d.outstandingAmount;
      }
      if (d.outstandingAmount <= 0) settledCount += 1;
    }

    return {
      customerDueTotal,
      overdueTotal,
      supplierPayableTotal,
      settledCount,
    };
  }, [dues]);

  const totalPages = Math.ceil(dues.length / pageSize) || 1;
  const activePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (activePage - 1) * pageSize;
    return dues.slice(start, start + pageSize);
  }, [dues, activePage, pageSize]);

  return (
    <div className="space-y-4">
      {/* Live Exposure Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-amber-500/30 bg-amber-500/5 shadow-xs">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Customer Receivables (View)
            </div>
            <div className="mt-1 text-lg font-bold font-mono text-foreground">
              {formatInrAmount(summaryStats.customerDueTotal)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Unpaid Sales, Products, Services & AMC
            </div>
          </CardContent>
        </Card>

        <Card className="border-destructive/30 bg-destructive/5 shadow-xs">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-destructive flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              Overdue Customer Dues
            </div>
            <div className="mt-1 text-lg font-bold font-mono text-destructive">
              {formatInrAmount(summaryStats.overdueTotal)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Past due date and requiring follow-up
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card shadow-xs">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              Supplier PO Payables
            </div>
            <div className="mt-1 text-lg font-bold font-mono text-foreground">
              {formatInrAmount(summaryStats.supplierPayableTotal)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Outstanding balance on stock purchases
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/30 bg-emerald-500/5 shadow-xs">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Settled / Cleared Items
            </div>
            <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400">
              {summaryStats.settledCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Switch status to &ldquo;Settled&rdquo; to inspect cleared dues
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Toolbar */}
      <Card className="border-border/70 shadow-xs">
        <CardContent className="p-3 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={dueSearch}
              onChange={(e) => {
                setPage(1);
                onDueSearchChange(e.target.value);
              }}
              placeholder="Search customer, supplier, invoice or PO #..."
              className="h-9 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={dueTypeFilter}
              onValueChange={(v) => {
                setPage(1);
                onDueTypeChange(parseDueType(v));
              }}
            >
              <SelectTrigger className="h-9 w-[205px] text-xs bg-background">
                <SelectValue placeholder="Account Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Receivables & Payables</SelectItem>
                <SelectItem value="customer_due">Customer Dues Only</SelectItem>
                <SelectItem value="supplier_payable">
                  Supplier POs Only
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={dueStatusFilter}
              onValueChange={(v) => {
                setPage(1);
                onDueStatusChange(parseDueStatus(v));
              }}
            >
              <SelectTrigger className="h-9 w-[150px] text-xs bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active & Open</SelectItem>
                <SelectItem value="overdue">Overdue Only</SelectItem>
                <SelectItem value="settled">Cleared / Settled</SelectItem>
                <SelectItem value="all">All (Open + Cleared)</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-9 text-xs gap-1.5"
            >
              <Link to="/due-payments">
                <UserCheck className="h-3.5 w-3.5" />
                Account Grouping
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Due Items Table */}
      <Card className="border-border/70 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground border-b">
              <tr>
                <th className="px-4 py-3 font-semibold">Document #</th>
                <th className="px-4 py-3 font-semibold">Type & Category</th>
                <th className="px-4 py-3 font-semibold">Customer / Supplier</th>
                <th className="px-4 py-3 font-semibold">Due Date</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold text-right">Paid</th>
                <th className="px-4 py-3 font-semibold text-right">
                  Outstanding
                </th>
                <th className="px-4 py-3 font-semibold text-center">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center text-muted-foreground text-xs"
                  >
                    <Loader2 className="h-5 w-5 animate-spin inline-block mr-2 text-primary" />
                    Loading receivables and payables...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-xs">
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
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center text-muted-foreground text-xs"
                  >
                    No matching due payments or supplier payables found for this
                    filter.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((item) => {
                  const isCustomer = item.dueType === "customer_due";
                  const canCollect = isCustomer && item.outstandingAmount > 0;
                  return (
                    <tr
                      key={`${item.dueType}-${item.id}`}
                      className={cn(
                        "hover:bg-muted/30 transition-colors",
                        item.status === "Overdue" && "bg-destructive/[0.02]",
                      )}
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={isCustomer ? "/billing/$id" : "/purchase/$id"}
                          params={{
                            id: isCustomer
                              ? item.documentNumber
                              : item.documentId,
                          }}
                          className="font-mono font-bold text-primary text-xs hover:underline inline-flex items-center gap-1"
                        >
                          {item.documentNumber}
                          <ExternalLink className="h-3 w-3 opacity-60" />
                        </Link>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          Issued {formatDisplayDate(item.issueDate)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-semibold",
                            isCustomer
                              ? "border-primary/25 text-primary bg-primary/5"
                              : "border-amber-500/30 text-amber-700 dark:text-amber-300 bg-amber-500/5",
                          )}
                        >
                          {isCustomer ? "Receivable" : "Supplier Payable"}
                        </Badge>
                        <div className="text-xs text-muted-foreground mt-1">
                          {item.category}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground text-xs">
                          {item.partyName}
                        </div>
                        {item.partyPhone && (
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {item.partyPhone}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {item.dueDate
                          ? formatDisplayDate(item.dueDate)
                          : "On Delivery / Terms"}
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-xs text-foreground">
                        {formatInrAmount(item.originalAmount)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">
                        {formatInrAmount(item.paidAmount)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-xs text-foreground">
                        {formatInrAmount(item.outstandingAmount)}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <StatusBadge tone={DUE_STATUS_TONE[item.status]}>
                          {item.status}
                        </StatusBadge>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {canCollect ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => onCollectCustomerDue(item)}
                            className="h-8 gap-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <HandCoins className="h-3.5 w-3.5" />
                            Collect
                          </Button>
                        ) : !isCustomer ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            asChild
                            className="h-8 gap-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <Link
                              to="/purchase/$id"
                              params={{ id: item.documentId }}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {item.outstandingAmount > 0
                                ? "Record PO Pay"
                                : "View PO"}
                            </Link>
                          </Button>
                        ) : (
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            Cleared
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {dues.length > 0 && (
          <PaginationBar
            currentPage={activePage}
            pageSize={pageSize}
            totalItems={dues.length}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        )}
      </Card>
    </div>
  );
}
