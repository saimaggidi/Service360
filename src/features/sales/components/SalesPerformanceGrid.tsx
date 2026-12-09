import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/data-primitives";
import type {
  SalesStatusBreakdownDto,
  SalesTopCustomerDto,
  SalesTopExecutiveDto,
  SalesTopProductDto,
} from "@/types/sales.types";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CreditCard,
  FileText,
  Package,
  Receipt,
  Users,
} from "lucide-react";
import { formatInrCurrency } from "../utils/sales-analytics";

interface SalesPerformanceGridProps {
  periodLabel: string;
  topProducts: SalesTopProductDto[];
  topExecutives: SalesTopExecutiveDto[];
  topCustomers: SalesTopCustomerDto[];
  statusBreakdown: SalesStatusBreakdownDto[];
}

const MODULE_SHORTCUTS = [
  {
    title: "Quotations",
    subtitle: "Create, revise & convert quotes",
    to: "/quotations" as const,
    icon: FileText,
    colorClass: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10",
  },
  {
    title: "Billing & Invoices",
    subtitle: "Full invoice register & returns",
    to: "/billing" as const,
    icon: Receipt,
    colorClass: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
  },
  {
    title: "Payments Ledger",
    subtitle: "Receipts, modes & day-wise cash",
    to: "/payments" as const,
    icon: CreditCard,
    colorClass: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  },
  {
    title: "Due Payments",
    subtitle: "Overdue follow-ups & reminders",
    to: "/due-payments" as const,
    icon: AlertCircle,
    colorClass: "text-rose-600 dark:text-rose-400 bg-rose-500/10",
  },
];

function formatItemTypeLabel(itemType: string): string {
  if (itemType === "spare_part") return "Spare Part";
  if (itemType === "service") return "Service";
  return "Product";
}

/**
 * Displays Top Products, Top Sales Executives, Top Customers, Order Status Mix, and ERP shortcuts.
 */
export function SalesPerformanceGrid({
  periodLabel,
  topProducts,
  topExecutives,
  topCustomers,
  statusBreakdown,
}: SalesPerformanceGridProps) {
  const totalStatusAmount = statusBreakdown.reduce((sum, s) => sum + s.amount, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Package className="h-4 w-4 text-primary" />
              Top Selling Products & Services ({periodLabel})
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Best-performing items ranked by billed revenue
            </p>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                No product or service lines billed in {periodLabel}.
              </div>
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border/60">
                {topProducts.map((prod, idx) => (
                  <div
                    key={`${prod.itemName}-${prod.itemType}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-semibold text-muted-foreground">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">
                          {prod.itemName}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatItemTypeLabel(prod.itemType)} · Qty {prod.quantity}
                        </div>
                      </div>
                    </div>
                    <div className="font-semibold text-foreground">
                      {formatInrCurrency(prod.revenue)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Top Sales Executives ({periodLabel})
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Team members ranked by billed & collected revenue
            </p>
          </CardHeader>
          <CardContent>
            {topExecutives.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                No executive billing activity recorded in {periodLabel}.
              </div>
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border/60">
                {topExecutives.map((exec, idx) => (
                  <div
                    key={`${exec.userId || exec.name}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-semibold text-muted-foreground">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">
                          {exec.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {exec.ordersCount} {exec.ordersCount === 1 ? "order" : "orders"}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-foreground">
                        {formatInrCurrency(exec.invoiced)}
                      </div>
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        {formatInrCurrency(exec.collected)} collected
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Users className="h-4 w-4 text-primary" />
              Top Customers ({periodLabel})
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Ranked by billed revenue in the selected period
            </p>
          </CardHeader>
          <CardContent>
            {topCustomers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                No customer billing activity recorded in {periodLabel}.
              </div>
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border/60">
                {topCustomers.map((cust, index) => (
                  <div
                    key={`${cust.customerId || cust.customerName}-${index}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">
                          {cust.customerName}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {cust.ordersCount} {cust.ordersCount === 1 ? "order" : "orders"}
                          {cust.customerPhone ? ` · ${cust.customerPhone}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-foreground">
                        {formatInrCurrency(cust.invoiced)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Paid {formatInrCurrency(cust.collected)}
                        {cust.outstanding > 0 && (
                          <span className="ml-1.5 font-medium text-amber-600 dark:text-amber-400">
                            · {formatInrCurrency(cust.outstanding)} due
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Order Status Mix</CardTitle>
              <p className="text-xs text-muted-foreground">
                Distribution of sales orders in {periodLabel}
              </p>
            </CardHeader>
            <CardContent>
              {statusBreakdown.length === 0 ? (
                <p className="text-xs text-muted-foreground">No orders in this period.</p>
              ) : (
                <div className="space-y-2.5">
                  {statusBreakdown.map((item) => {
                    const pct =
                      totalStatusAmount > 0
                        ? Math.round((item.amount / totalStatusAmount) * 100)
                        : 0;
                    return (
                      <div key={item.status} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <StatusBadge
                              tone={
                                item.status === "Completed"
                                  ? "success"
                                  : item.status === "Draft"
                                    ? "muted"
                                    : "info"
                              }
                            >
                              {item.status}
                            </StatusBadge>
                            <span className="text-muted-foreground">{item.count} orders</span>
                          </div>
                          <span className="font-semibold text-foreground">
                            {formatInrCurrency(item.amount, true)} ({pct}% of value)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary/80"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Dedicated Workspaces</CardTitle>
              <p className="text-xs text-muted-foreground">
                Jump directly to detailed operational registers
              </p>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5">
              {MODULE_SHORTCUTS.map((mod) => {
                const Icon = mod.icon;
                return (
                  <Link
                    key={mod.to}
                    to={mod.to}
                    className="group rounded-lg border border-border/60 bg-background p-2.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-md p-1.5 ${mod.colorClass}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                    </div>
                    <div className="mt-2 text-xs font-semibold text-foreground">{mod.title}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{mod.subtitle}</div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
