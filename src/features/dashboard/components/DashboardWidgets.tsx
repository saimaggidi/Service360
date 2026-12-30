import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Gift,
  IndianRupee,
  MessageSquareWarning,
  Package,
  PhoneCall,
  Receipt,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

import { StatusBadge } from "@/components/data-primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getPaceTone } from "@/features/staff/utils/staff-performance";
import { hasPermission, type PermissionKey } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { ExecutiveDashboardDto, RevenueWindow } from "@/types/dashboard.types";
import type { PermittedDashboardView } from "../utils/dashboard-registry";

const CHART_COLORS = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#6366f1",
  "#0ea5e9",
  "#64748b",
];

export function formatCompactInr(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function PermittedLink({
  to,
  permission,
  className,
  children,
}: {
  to: string;
  permission: PermissionKey;
  className?: string;
  children: ReactNode;
}) {
  if (!hasPermission(permission)) {
    return <div className={className}>{children}</div>;
  }
  return (
    <Link to={to as never} className={className}>
      {children}
    </Link>
  );
}

/* ─────────────────── ZONE 2: NEEDS ATTENTION STRIP ─────────────────── */
export function AttentionStrip({
  data,
  view,
}: {
  data: ExecutiveDashboardDto;
  view?: PermittedDashboardView;
}) {
  const alerts = data.actionAlerts;
  const pulse = data.pulse;
  const totalFollowUps =
    alerts.pendingFollowUpsToday + (pulse?.overdueFollowUpsCount ?? 0);
  const totalComplaints = pulse?.openComplaintsCount ?? 0;
  const remarksCount = pulse?.pendingRemarksCount ?? 0;
  const stockAndAmc = alerts.lowStockCount + alerts.amcExpiring30d;

  const items: Array<{
    key: string;
    label: string;
    value: string;
    sub: string;
    to: string;
    permission: PermissionKey;
    icon: typeof AlertCircle;
    tone: "red" | "amber" | "blue" | "neutral";
  }> = [
    {
      key: "dues",
      label: "Overdue Dues",
      value:
        alerts.overdueDuesCount > 0
          ? formatCompactInr(alerts.overdueDuesAmount)
          : "All clear",
      sub:
        alerts.overdueDuesCount > 0
          ? `${alerts.overdueDuesCount} unpaid invoices`
          : "No overdue receivables",
      to: "/due-payments",
      permission: "payments:view",
      icon: AlertCircle,
      tone: alerts.overdueDuesCount > 0 ? "red" : "neutral",
    },
    {
      key: "followups",
      label: "Follow-Ups Due",
      value: totalFollowUps > 0 ? String(totalFollowUps) : "All clear",
      sub:
        totalFollowUps > 0
          ? `${alerts.pendingFollowUpsToday} today · ${pulse?.overdueFollowUpsCount ?? 0} overdue`
          : "No callbacks pending",
      to: "/follow-ups",
      permission: "leads:view",
      icon: PhoneCall,
      tone:
        (pulse?.overdueFollowUpsCount ?? 0) > 0
          ? "red"
          : totalFollowUps > 0
            ? "amber"
            : "neutral",
    },
    {
      key: "complaints",
      label: "Complaints & Remarks",
      value: totalComplaints > 0 ? String(totalComplaints) : "All clear",
      sub:
        totalComplaints > 0
          ? `${remarksCount} recall remarks pending`
          : "Zero open complaints",
      to: "/complaints",
      permission: "complaints:view",
      icon: MessageSquareWarning,
      tone: totalComplaints > 0 ? "amber" : "neutral",
    },
    {
      key: "stock-amc",
      label: "Stock & AMC Renewals",
      value: stockAndAmc > 0 ? String(stockAndAmc) : "All clear",
      sub:
        stockAndAmc > 0
          ? `${alerts.lowStockCount} low stock · ${alerts.amcExpiring30d} AMC (30d)`
          : "Inventory & AMCs healthy",
      to: alerts.lowStockCount > 0 ? "/inventory" : "/amc",
      permission: alerts.lowStockCount > 0 ? "inventory:view" : "amc:view",
      icon: alerts.lowStockCount > 0 ? Package : ShieldCheck,
      tone: stockAndAmc > 0 ? "blue" : "neutral",
    },
  ];

  const toneClasses = {
    red: "border-red-200/80 border-l-red-500 bg-red-50/60 dark:bg-red-950/25 dark:border-red-900/60",
    amber:
      "border-amber-200/80 border-l-amber-500 bg-amber-50/60 dark:bg-amber-950/25 dark:border-amber-900/60",
    blue: "border-blue-200/80 border-l-blue-500 bg-blue-50/60 dark:bg-blue-950/25 dark:border-blue-900/60",
    neutral:
      "border-border/70 border-l-emerald-500/70 bg-card hover:bg-muted/30",
  };
  const iconClasses = {
    red: "text-red-600 bg-red-100/80 dark:bg-red-900/40 dark:text-red-300",
    amber:
      "text-amber-700 bg-amber-100/80 dark:bg-amber-900/40 dark:text-amber-300",
    blue: "text-blue-600 bg-blue-100/80 dark:bg-blue-900/40 dark:text-blue-300",
    neutral:
      "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400",
  };

  const visibleItems = view
    ? items.filter((it) => {
        if (it.key === "dues") return view.showOverdueDues;
        if (it.key === "followups") return view.showFollowUps;
        if (it.key === "complaints") return view.showComplaints;
        if (it.key === "stock-amc") return view.showStockOrAmc;
        return true;
      })
    : items;

  if (visibleItems.length === 0) return null;

  const gridCols =
    visibleItems.length === 1
      ? "grid-cols-1"
      : visibleItems.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : visibleItems.length === 3
          ? "grid-cols-1 sm:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <section className={cn("grid gap-3", gridCols)}>
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <PermittedLink
            key={item.key}
            to={item.to}
            permission={item.permission}
            className={cn(
              "group flex items-start justify-between gap-3 rounded-xl border border-l-[3px] px-4 py-3 transition-all hover:shadow-sm",
              toneClasses[item.tone],
            )}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-muted-foreground">
                {item.label}
              </div>
              <div className="mt-1 text-lg font-semibold tracking-tight text-foreground tabular-nums">
                {item.value}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                {item.sub}
              </div>
            </div>
            <div
              className={cn(
                "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                iconClasses[item.tone],
              )}
            >
              {item.tone === "neutral" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
            </div>
          </PermittedLink>
        );
      })}
    </section>
  );
}

/* ─────────────────── ZONE 3: 4 NORTH-STAR FINANCIAL KPIs ─────────────────── */
function DeltaBadge({ delta }: { delta: number | null }) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return (
      <span className="text-[11px] text-muted-foreground">vs prev period</span>
    );
  }
  const positive = delta >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums",
        positive
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
      )}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {Math.abs(delta).toFixed(1)}%
    </span>
  );
}

export function FinancialHeroRow({
  data,
  view,
}: {
  data: ExecutiveDashboardDto;
  view?: PermittedDashboardView;
}) {
  const k = data.kpis;
  const collectionRate =
    k.revenue.value > 0
      ? Math.min(100, Math.round((k.collections.value / k.revenue.value) * 100))
      : 0;
  const marginPct =
    k.revenue.value > 0
      ? ((k.netProfit.value / k.revenue.value) * 100).toFixed(1)
      : "0.0";

  const showRev = view ? view.showRevenueKpi : true;
  const showCol = view ? view.showCollectionsKpi : true;
  const showExp = view ? view.showExpensesKpi : true;
  const showProfit = view ? view.showProfitKpi : true;
  const count = [showRev, showCol, showExp, showProfit].filter(Boolean).length;
  if (count === 0) return null;

  const gridCols =
    count === 1
      ? "grid-cols-1"
      : count === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : count === 3
          ? "grid-cols-1 sm:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <section className={cn("grid gap-3", gridCols)}>
      {showRev && (
      <PermittedLink to="/sales" permission="sales:view" className="block">
        <Card className="h-full border-border/70 bg-card transition-shadow hover:shadow-md">
          <CardContent className="p-4 flex flex-col justify-between h-full gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Revenue (Incl. GST)
              </span>
              <IndianRupee className="h-4 w-4 text-blue-600" />
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCompactInr(k.revenue.value)}
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <DeltaBadge delta={k.revenue.deltaPct} />
              <span className="text-muted-foreground tabular-nums">
                {k.salesOrders.value} orders
              </span>
            </div>
          </CardContent>
        </Card>
      </PermittedLink>
      )}

      {showCol && (
      <PermittedLink to="/payments" permission="payments:view" className="block">
        <Card className="h-full border-border/70 bg-card transition-shadow hover:shadow-md">
          <CardContent className="p-4 flex flex-col justify-between h-full gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Collections Received
              </span>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCompactInr(k.collections.value)}
            </div>
            <div className="space-y-1">
              <Progress value={collectionRate} className="h-1.5" />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                <span>Collection rate</span>
                <span className="font-medium text-foreground">
                  {collectionRate}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </PermittedLink>
      )}

      {showExp && (
      <PermittedLink to="/expenses" permission="expenses:view" className="block">
        <Card className="h-full border-border/70 bg-card transition-shadow hover:shadow-md">
          <CardContent className="p-4 flex flex-col justify-between h-full gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Expenses &amp; Outflows
              </span>
              <TrendingDown className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCompactInr(k.expenses.value)}
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <DeltaBadge delta={k.expenses.deltaPct} />
              <span className="text-muted-foreground">{data.periodLabel}</span>
            </div>
          </CardContent>
        </Card>
      </PermittedLink>
      )}

      {showProfit && (
      <PermittedLink to="/summary" permission="summary:view" className="block">
        <Card className="h-full border-border/70 bg-card transition-shadow hover:shadow-md">
          <CardContent className="p-4 flex flex-col justify-between h-full gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Net Operating Profit
              </span>
              <TrendingUp
                className={cn(
                  "h-4 w-4",
                  k.netProfit.value >= 0 ? "text-emerald-600" : "text-red-600",
                )}
              />
            </div>
            <div
              className={cn(
                "text-2xl font-semibold tracking-tight tabular-nums",
                k.netProfit.value >= 0
                  ? "text-foreground"
                  : "text-red-600 dark:text-red-400",
              )}
            >
              {formatCompactInr(k.netProfit.value)}
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <DeltaBadge delta={k.netProfit.deltaPct} />
              <Badge
                variant="outline"
                className="text-[10px] font-medium tabular-nums bg-muted/40"
              >
                {marginPct}% margin
              </Badge>
            </div>
          </CardContent>
        </Card>
      </PermittedLink>
      )}
    </section>
  );
}

/* ─────────────────── ZONE 4: REVENUE & PIPELINE INTELLIGENCE ─────────────────── */
export function RevenueAndFunnelRow({
  data,
  revenueWindow,
  onRevenueWindowChange,
  view,
}: {
  data: ExecutiveDashboardDto;
  revenueWindow: RevenueWindow;
  onRevenueWindowChange: (w: RevenueWindow) => void;
  view?: PermittedDashboardView;
}) {
  const maxStage = Math.max(
    1,
    ...data.salesPipeline.stages.map((s) => s.count),
  );
  const pulse = data.pulse;
  const showTrend = view ? view.showRevenueTrend : true;
  const showPipeline = view ? view.showSalesPipeline : true;
  if (!showTrend && !showPipeline) return null;

  return (
    <section
      className={cn(
        "grid grid-cols-1 gap-4",
        showTrend && showPipeline ? "lg:grid-cols-3" : "lg:grid-cols-1",
      )}
    >
      {/* Left 2/3: Trend Chart */}
      {showTrend && (
      <Card
        className={cn(
          "border-border/70 bg-card",
          showPipeline && "lg:col-span-2",
        )}
      >
        <CardHeader className="pb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Revenue, Collections &amp; Expenses
            </CardTitle>
            <CardDescription className="text-xs">
              Monthly financial trajectory across your selected window
            </CardDescription>
          </div>
          <Tabs
            value={revenueWindow}
            onValueChange={(v) => onRevenueWindowChange(v as RevenueWindow)}
          >
            <TabsList className="h-8 bg-muted/50">
              <TabsTrigger value="3m" className="text-xs h-6 px-2.5">
                3M
              </TabsTrigger>
              <TabsTrigger value="6m" className="text-xs h-6 px-2.5">
                6M
              </TabsTrigger>
              <TabsTrigger value="12m" className="text-xs h-6 px-2.5">
                12M
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.revenueSeries}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="colGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactInr(Number(v))}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatCompactInr(Number(value)),
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="collections"
                  name="Collections"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#colGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#f59e0b"
                  strokeWidth={1.75}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-center gap-5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Collections
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Expenses
            </span>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Right 1/3: Sales Pipeline & Open Quotations */}
      {showPipeline && (
      <Card className="border-border/70 bg-card flex flex-col">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">
              Lead &amp; Sales Pipeline
            </CardTitle>
            {hasPermission("leads:view") && (
              <Link
                to="/leads"
                className="text-[11px] font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
              >
                View <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
          <CardDescription className="text-xs">
            Weighted pipeline:{" "}
            <strong className="text-foreground tabular-nums">
              {formatCompactInr(data.salesPipeline.totalWeightedValue)}
            </strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col justify-between gap-4 pt-2">
          <div className="space-y-3">
            {data.salesPipeline.stages.map((s) => {
              const pct = Math.max(4, Math.round((s.count / maxStage) * 100));
              return (
                <div key={s.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground truncate">
                      {s.stage}
                    </span>
                    <span className="text-muted-foreground tabular-nums shrink-0 ml-2">
                      {s.count} · {formatCompactInr(s.value)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500/80 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {pulse && (view ? view.showOpenQuotations : true) && (
            <PermittedLink
              to="/quotations"
              permission="quotations:view"
              className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3 py-2.5 text-xs hover:bg-muted/60 transition-colors"
            >
              <div>
                <div className="font-medium text-foreground">
                  Open Quotations
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {pulse.openQuotationsCount} awaiting decision
                </div>
              </div>
              <span className="font-semibold text-foreground tabular-nums">
                {formatCompactInr(pulse.openQuotationsValue)}
              </span>
            </PermittedLink>
          )}
        </CardContent>
      </Card>
      )}
    </section>
  );
}

/* ─────────────────── ZONE 5A: OPERATIONS TAB ─────────────────── */
export function OperationsTabPanel({ data }: { data: ExecutiveDashboardDto }) {
  const k = data.kpis;
  const pulse = data.pulse;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Today's Service Calls */}
      <Card className="lg:col-span-2 border-border/70 bg-card">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Today&apos;s Service Calls
            </CardTitle>
            <CardDescription className="text-xs">
              {k.completedCalls.value} completed · {k.pendingCalls.value} pending
            </CardDescription>
          </div>
          {hasPermission("services:view") && (
            <Link
              to="/services"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              All calls <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </CardHeader>
        <CardContent className="pt-1">
          {data.todaysServiceCalls.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No service calls scheduled for today.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {data.todaysServiceCalls.slice(0, 6).map((call) => (
                <div
                  key={call.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-muted-foreground">
                        {call.requestNumber}
                      </span>
                      <span className="font-medium text-foreground truncate">
                        {call.customerName}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {call.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="h-3 w-3" />
                        {call.technicianName || "Unassigned"}
                      </span>
                      <span>{call.serviceCategory}</span>
                    </div>
                  </div>
                  <StatusBadge
                    tone={
                      call.status.toLowerCase().includes("complete")
                        ? "success"
                        : call.status.toLowerCase().includes("progress")
                          ? "info"
                          : "warning"
                    }
                  >
                    {call.status}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Right Column: 7-Day Service Trend + Inventory & Complaints Snapshot */}
      <div className="space-y-4">
        <Card className="border-border/70 bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              7-Day Service Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="h-[150px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.serviceTrends}
                  margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      fontSize: 11,
                    }}
                  />
                  <Bar dataKey="installs" name="Installs" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="repairs" name="Repairs" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="amc" name="AMC" stackId="a" fill="#10b981" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card">
          <CardContent className="p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground inline-flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                Inventory Valuation
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatCompactInr(k.inventoryValue.value)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground inline-flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                Low Stock Items
              </span>
              <Badge variant="outline" className="tabular-nums font-medium">
                {k.lowStockItems.value}
              </Badge>
            </div>
            {pulse && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground inline-flex items-center gap-1.5">
                    <MessageSquareWarning className="h-3.5 w-3.5 text-amber-600" />
                    Open Complaints
                  </span>
                  <Badge variant="outline" className="tabular-nums font-medium">
                    {pulse.openComplaintsCount}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground inline-flex items-center gap-1.5">
                    <PhoneCall className="h-3.5 w-3.5 text-blue-600" />
                    Recall Remarks
                  </span>
                  <Badge variant="outline" className="tabular-nums font-medium">
                    {pulse.pendingRemarksCount}
                  </Badge>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ─────────────────── ZONE 5B: FINANCE & CONTRACTS TAB ─────────────────── */
export function FinanceContractsTabPanel({
  data,
}: {
  data: ExecutiveDashboardDto;
}) {
  const k = data.kpis;
  const pulse = data.pulse;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Category Revenue Mix */}
      <Card className="lg:col-span-2 border-border/70 bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">
            Category Revenue Mix
          </CardTitle>
          <CardDescription className="text-xs">
            Distribution of billed revenue across product &amp; service categories
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          {data.categoryMix.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No category revenue data for this period.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryMix}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {data.categoryMix.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => formatCompactInr(Number(val))}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid var(--border)",
                        background: "var(--card)",
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {data.categoryMix.slice(0, 6).map((item, idx) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{
                          background: CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      />
                      <span className="truncate font-medium text-foreground">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-muted-foreground tabular-nums shrink-0 ml-2">
                      {formatCompactInr(item.value)} ({item.sharePct.toFixed(0)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cash-in-Hand & Contract Renewals */}
      <div className="space-y-4">
        <PermittedLink
          to="/payments"
          permission="payments:view"
          className="block"
        >
          <Card className="border-border/70 bg-card hover:shadow-sm transition-shadow">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Staff Cash-in-Hand (To Submit)</span>
                <Receipt className="h-4 w-4 text-amber-600" />
              </div>
              <div className="text-xl font-semibold text-foreground tabular-nums">
                {formatCompactInr(pulse?.staffCashInHandAmount ?? 0)}
              </div>
              <div className="text-[11px] text-muted-foreground">
                Collected by field staff awaiting office handover
              </div>
            </CardContent>
          </Card>
        </PermittedLink>

        <Card className="border-border/70 bg-card">
          <CardContent className="p-4 space-y-3 text-xs">
            <PermittedLink
              to="/amc"
              permission="amc:view"
              className="flex items-center justify-between hover:text-primary"
            >
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                AMC Renewals Due (30d)
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {k.amcRenewalsDue.value}
              </span>
            </PermittedLink>
            <PermittedLink
              to="/warranty"
              permission="warranty:view"
              className="flex items-center justify-between hover:text-primary"
            >
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                Warranties Expiring (15d)
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {k.warrantyExpiring.value}
              </span>
            </PermittedLink>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ─────────────────── ZONE 5C: TEAM & REFERRALS TAB ─────────────────── */
export function TeamReferralsTabPanel({
  data,
}: {
  data: ExecutiveDashboardDto;
}) {
  const topReferrals = data.pulse?.topReferrals ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Top Staff Performance */}
      <Card className="border-border/70 bg-card">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Top Staff Performance
            </CardTitle>
            <CardDescription className="text-xs">
              Attainment, SLA &amp; revenue contribution
            </CardDescription>
          </div>
          {hasPermission("staff:view") && (
            <Link
              to="/performance"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </CardHeader>
        <CardContent className="pt-1">
          {data.topStaff.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No staff performance data for this period.
            </div>
          ) : (
            <div className="space-y-3">
              {data.topStaff.map((m) => (
                <div key={m.staffMemberId} className="flex items-center gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="text-[11px] font-semibold bg-muted text-foreground">
                      {initials(m.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground truncate">
                        {m.name}
                      </span>
                      <span className="text-muted-foreground tabular-nums shrink-0">
                        {Math.round(m.attainmentPct)}% · {formatCompactInr(m.revenue)}
                      </span>
                    </div>
                    <Progress
                      value={Math.min(100, Math.max(0, m.attainmentPct))}
                      className="h-1.5"
                    />
                  </div>
                  <StatusBadge tone={getPaceTone(m.paceStatus)}>
                    {m.paceStatus}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Referral Partners */}
      <Card className="border-border/70 bg-card">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Top Referral Partners
            </CardTitle>
            <CardDescription className="text-xs">
              Leads, quotations &amp; billed business (incl. staff)
            </CardDescription>
          </div>
          {hasPermission("referrals:view") && (
            <Link
              to="/referrals"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </CardHeader>
        <CardContent className="pt-1">
          {topReferrals.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No referral activity recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {topReferrals.map((r) => (
                <PermittedLink
                  key={r.referralId}
                  to={`/referrals/${r.referralId}`}
                  permission="referrals:view"
                  className="flex items-center justify-between gap-3 py-2.5 text-xs hover:bg-muted/30 px-1 rounded-md transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <Gift className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {r.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {r.referralCategory} · {r.leadsCount} leads · {r.quotesCount} quotes
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-semibold text-foreground tabular-nums">
                      {formatCompactInr(r.businessGenerated)}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-mono">
                      {r.code}
                    </div>
                  </div>
                </PermittedLink>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
