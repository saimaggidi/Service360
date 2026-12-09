import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/data-primitives";
import { formatDisplayDate } from "@/lib/date-utils";
import type {
  SalesActionInvoiceDto,
  SalesActionQuotationDto,
} from "@/types/sales.types";
import { ArrowRight, Clock, FileCheck2, IndianRupee } from "lucide-react";
import { formatInrCurrency } from "../utils/sales-analytics";

interface SalesActionCenterProps {
  pendingQuotations: SalesActionQuotationDto[];
  unpaidInvoices: SalesActionInvoiceDto[];
}

function getQuoteTone(statusName?: string): "success" | "info" | "muted" | "warning" {
  const s = (statusName || "").toLowerCase();
  if (s.includes("accept") || s.includes("approv")) return "success";
  if (s.includes("draft")) return "muted";
  return "info";
}

/**
 * Two-column actionable revenue queue powered by GET /api/sales-orders/analytics.
 */
export function SalesActionCenter({
  pendingQuotations,
  unpaidInvoices,
}: SalesActionCenterProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <FileCheck2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Quotations Ready to Close
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Highest-value open quotes awaiting conversion to billing
            </p>
          </div>
          <Link
            to="/quotations"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            All Quotations
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {pendingQuotations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center text-xs text-muted-foreground">
              No open quotations pending conversion.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingQuotations.filter((q) => Boolean(q.id)).map((q) => (
                <Link
                  key={q.id}
                  to="/quotations/$id"
                  params={{ id: q.id }}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background p-3 transition-colors hover:border-primary/40 hover:bg-muted/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {q.code}
                      </span>
                      <StatusBadge tone={getQuoteTone(q.statusName)}>
                        {q.statusName || "Open"}
                      </StatusBadge>
                    </div>
                    <div className="mt-1 truncate text-sm font-medium text-foreground">
                      {q.customerName}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        Valid until {q.validUntil ? formatDisplayDate(q.validUntil * 1000) : "—"}
                      </span>
                      <span>·</span>
                      <span>{q.itemsCount} items</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-foreground">
                      {formatInrCurrency(q.grandTotal)}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-primary">
                      Open Quote →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <IndianRupee className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Open Receivables to Follow Up
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Highest-balance billed orders awaiting collection
            </p>
          </div>
          <Link
            to="/due-payments"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Due Payments
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {unpaidInvoices.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center text-xs text-muted-foreground">
              All billed orders are fully collected.
            </div>
          ) : (
            <div className="space-y-2">
              {unpaidInvoices.filter((inv) => Boolean(inv.id)).map((inv) => (
                <Link
                  key={inv.id}
                  to="/billing/$id"
                  params={{ id: inv.id }}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background p-3 transition-colors hover:border-primary/40 hover:bg-muted/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {inv.code}
                      </span>
                      <StatusBadge tone={inv.status === "Draft" ? "muted" : "warning"}>
                        {inv.balanceDue > 0 ? "Due" : inv.status}
                      </StatusBadge>
                    </div>
                    <div className="mt-1 truncate text-sm font-medium text-foreground">
                      {inv.customerName}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      Billed {inv.orderDate ? formatDisplayDate(inv.orderDate * 1000) : "—"} · Total{" "}
                      {formatInrCurrency(inv.grandTotal)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {formatInrCurrency(inv.balanceDue)} due
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-primary">
                      View Bill →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
