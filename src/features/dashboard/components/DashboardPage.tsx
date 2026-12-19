import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { hasPermission, type PermissionKey } from "@/lib/permissions";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Loader2,
  Package,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { BackgroundPushPromptBanner } from "@/components/navigation/BackgroundPushPromptBanner";
import { KpiCard } from "@/components/kpi-card";
import { StatusBadge } from "@/components/data-primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getPaceTone } from "@/features/staff/utils/staff-performance";
import { getActiveUser } from "@/lib/permissions";
import type { DashboardPeriod, RevenueWindow } from "@/types/dashboard.types";
import { useDashboard } from "../hooks/useDashboard";

const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: "today", label: "Today" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_fy", label: "This FY" },
  { value: "all", label: "All Time" },
];

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
];

function formatCompactInr(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

function getTimeGreeting(): string {
  const istHour = new Date(Date.now() + 19800 * 1000).getUTCHours();
  if (istHour < 12) return "Good morning";
  if (istHour < 17) return "Good afternoon";
  return "Good evening";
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

function getCallBadgeClass(category: string, status: string): string {
  const c = category.toLowerCase();
  const s = status.toLowerCase();
  if (s === "completed") return "bg-success/15 text-success border-transparent";
  if (c.includes("complaint")) return "bg-destructive/15 text-destructive border-transparent";
  if (c.includes("install")) return "bg-primary/10 text-primary border-transparent";
  if (c.includes("amc")) return "bg-info/15 text-info border-transparent";
  return "bg-warning/25 text-warning-foreground border-transparent";
}

function PermittedCardLink({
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
    return <div className="block">{children}</div>;
  }
  return (
    <Link to={to as never} className={className}>
      {children}
    </Link>
  );
}

export function DashboardPage() {
  const {
    period,
    setPeriod,
    revenueWindow,
    setRevenueWindow,
    data,
    loading,
    error,
    refresh,
  } = useDashboard();

  const activeUser = getActiveUser();
  const firstName = activeUser?.name?.split(" ")[0] || "Team";

  const handleExportBrief = () => {
    if (!data) {
      toast.info("Dashboard data is still loading.");
      return;
    }
    const rows: Array<[string, string | number]> = [
      ["Period", data.periodLabel],
      ["Revenue (INR)", data.kpis.revenue.value],
      ["Sales Orders", data.kpis.salesOrders.value],
      ["Collections (INR)", data.kpis.collections.value],
      ["Expenses (INR)", data.kpis.expenses.value],
      ["Net Operating Profit (INR)", data.kpis.netProfit.value],
      ["Services Completed", data.kpis.servicesDone.value],
      ["Pending Calls", data.kpis.pendingCalls.value],
      ["AMC Renewals Due (30d)", data.kpis.amcRenewalsDue.value],
      ["Warranties Expiring (15d)", data.kpis.warrantyExpiring.value],
      ["Inventory Valuation (INR)", data.kpis.inventoryValue.value],
      ["Low Stock Items", data.kpis.lowStockItems.value],
      ["Overdue Dues (INR)", data.actionAlerts.overdueDuesAmount],
    ];
    const csv = [
      "Metric,Value",
      ...rows.map(([k, v]) => `"${k}","${String(v).replace(/"/g, '""')}"`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `executive-dashboard-${data.period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported executive summary CSV.");
  };

  const k = data?.kpis;
  const maxPipelineCount = Math.max(
    1,
    ...(data?.salesPipeline.stages.map((s) => s.count) ?? [1]),
  );

  return (
    <AppShell
      title="Executive Dashboard"
      subtitle={`${getTimeGreeting()}, ${firstName}. Live business command center (${data?.periodLabel ?? "This Month"}).`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as DashboardPeriod)}>
            <SelectTrigger className="h-9 w-[145px] cursor-pointer text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            disabled={loading}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportBrief}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>

          {hasPermission("services:create") && (
            <Button size="sm" asChild className="h-9 cursor-pointer gap-1.5 text-xs">
              <Link to="/services/new">
                <Plus className="h-3.5 w-3.5" />
                New Service Call
              </Link>
            </Button>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            className="h-7 text-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border bg-card py-24 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span>Loading live Executive Dashboard…</span>
        </div>
      ) : (
        <>
          <BackgroundPushPromptBanner />
          {/* KPI grid */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
            <PermittedCardLink to="/sales" permission="sales:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label={`Revenue (${data?.periodLabel ?? "Period"})`}
                value={formatCompactInr(k?.revenue.value ?? 0)}
                delta={k?.revenue.deltaPct ?? undefined}
                icon={IndianRupee}
                tone="primary"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/sales" permission="sales:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Sales Orders"
                value={String(k?.salesOrders.value ?? 0)}
                delta={k?.salesOrders.deltaPct ?? undefined}
                icon={ShoppingBag}
                tone="info"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/services" permission="services:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Services Done"
                value={String(k?.servicesDone.value ?? 0)}
                delta={k?.servicesDone.deltaPct ?? undefined}
                icon={Wrench}
                tone="success"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/services" permission="services:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Pending Calls"
                value={String(k?.pendingCalls.value ?? 0)}
                delta={k?.pendingCalls.deltaPct ?? undefined}
                icon={PhoneCall}
                tone="warning"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/amc" permission="amc:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="AMC Renewals"
                value={String(k?.amcRenewalsDue.value ?? 0)}
                icon={ShieldCheck}
                tone="info"
                hint="Due in 30 days"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/customers" permission="customers:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Warranty Expiry"
                value={String(k?.warrantyExpiring.value ?? 0)}
                icon={BadgeCheck}
                tone="destructive"
                hint="Next 15 days"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/services" permission="services:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Completed Calls"
                value={String(k?.completedCalls.value ?? 0)}
                delta={k?.completedCalls.deltaPct ?? undefined}
                icon={CheckCircle2}
                tone="success"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/inventory" permission="inventory:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Inventory Value"
                value={formatCompactInr(k?.inventoryValue.value ?? 0)}
                icon={Package}
                tone="primary"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/inventory" permission="inventory:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Low Stock Items"
                value={String(k?.lowStockItems.value ?? 0)}
                icon={AlertTriangle}
                tone="warning"
                hint="At/below reorder level"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/payments" permission="payments:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Collections"
                value={formatCompactInr(k?.collections.value ?? 0)}
                delta={k?.collections.deltaPct ?? undefined}
                icon={Wallet}
                tone="success"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/expenses" permission="expenses:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Expenses"
                value={formatCompactInr(k?.expenses.value ?? 0)}
                delta={k?.expenses.deltaPct ?? undefined}
                icon={TrendingDown}
                tone="destructive"
              />
            </PermittedCardLink>
            <PermittedCardLink to="/reports" permission="reports:view" className="block transition-transform hover:-translate-y-0.5">
              <KpiCard
                label="Net Operating"
                value={formatCompactInr(k?.netProfit.value ?? 0)}
                delta={k?.netProfit.deltaPct ?? undefined}
                icon={TrendingUp}
                tone="primary"
              />
            </PermittedCardLink>
          </section>

          {/* Charts row 1 */}
          <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Revenue, Collections & Expenses</CardTitle>
                  <CardDescription>Live monthly cash & billing trends (₹)</CardDescription>
                </div>
                <Tabs
                  value={revenueWindow}
                  onValueChange={(v) => setRevenueWindow(v as RevenueWindow)}
                >
                  <TabsList className="h-8">
                    <TabsTrigger value="3m" className="cursor-pointer text-xs">
                      3M
                    </TabsTrigger>
                    <TabsTrigger value="6m" className="cursor-pointer text-xs">
                      6M
                    </TabsTrigger>
                    <TabsTrigger value="12m" className="cursor-pointer text-xs">
                      12M
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    revenue: { label: "Invoiced Revenue", color: "var(--chart-1)" },
                    collections: { label: "Collections", color: "var(--chart-2)" },
                    expenses: { label: "Expenses", color: "var(--chart-4)" },
                  }}
                  className="h-[280px] w-full"
                >
                  <AreaChart data={data?.revenueSeries ?? []}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => formatCompactInr(Number(v))}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="var(--chart-1)"
                      strokeWidth={2.5}
                      fill="url(#revGrad)"
                    />
                    <Line
                      type="monotone"
                      dataKey="collections"
                      stroke="var(--chart-2)"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      stroke="var(--chart-4)"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </AreaChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader className="pb-2">
                <CardTitle>Lead & Sales Pipeline</CardTitle>
                <CardDescription>Active leads grouped by stage</CardDescription>
              </CardHeader>
              <CardContent>
                {(data?.salesPipeline.stages ?? []).length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    No active leads found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data?.salesPipeline.stages.map((s, idx) => (
                      <div key={s.stage}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="truncate text-foreground">{s.stage}</span>
                          <span className="font-semibold tabular-nums">{s.count}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${(s.count / maxPipelineCount) * 100}%`,
                              background: CHART_COLORS[idx % CHART_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <Separator className="my-4" />
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground">Pipeline Estimated Value</div>
                    <div className="font-semibold tabular-nums">
                      {formatCompactInr(data?.salesPipeline.totalWeightedValue ?? 0)}
                    </div>
                  </div>
                  {hasPermission("leads:view") && (
                    <Button variant="ghost" size="sm" className="text-primary" asChild>
                      <Link to="/leads">
                        View pipeline <ArrowRight className="ml-1 h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Charts row 2 */}
          <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle>Service Operations Trend (Last 7 Days)</CardTitle>
                <CardDescription>Daily installations, repairs & AMC visits</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    installs: { label: "Installations", color: "var(--chart-1)" },
                    repairs: { label: "Service & Repairs", color: "var(--chart-4)" },
                    amc: { label: "AMC Visits", color: "var(--chart-5)" },
                  }}
                  className="h-[260px] w-full"
                >
                  <BarChart data={data?.serviceTrends ?? []} barCategoryGap="24%">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="dayLabel"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="installs" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="repairs" fill="var(--chart-4)" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="amc" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader className="pb-2">
                <CardTitle>Category Revenue Mix</CardTitle>
                <CardDescription>Sales share by product category</CardDescription>
              </CardHeader>
              <CardContent>
                {(data?.categoryMix ?? []).length === 0 ? (
                  <div className="py-14 text-center text-xs text-muted-foreground">
                    No category sales recorded in this period.
                  </div>
                ) : (
                  <>
                    <div className="h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data?.categoryMix ?? []}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                            stroke="var(--card)"
                          >
                            {data?.categoryMix.map((c, idx) => (
                              <Cell
                                key={c.name}
                                fill={CHART_COLORS[idx % CHART_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val) => formatCompactInr(Number(val))}
                            contentStyle={{
                              background: "var(--popover)",
                              border: "1px solid var(--border)",
                              borderRadius: 8,
                              fontSize: 12,
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {data?.categoryMix.map((c, idx) => (
                        <div key={c.name} className="flex items-center justify-between text-sm">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-sm"
                              style={{
                                background: CHART_COLORS[idx % CHART_COLORS.length],
                              }}
                            />
                            <span className="truncate">{c.name}</span>
                          </div>
                          <span className="font-medium tabular-nums text-muted-foreground">
                            {c.sharePct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </section>

          {/* Row 3: Staff Performance + Today's Service Calls */}
          <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-3">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Top Staff Performance</CardTitle>
                  <CardDescription>Live monthly target attainment across team</CardDescription>
                </div>
                {hasPermission("staff:view") && (
                  <Button variant="ghost" size="sm" className="text-primary" asChild>
                    <Link to="/performance">
                      View all <ArrowRight className="ml-1 h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-0">
                {(data?.topStaff ?? []).length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    No active staff performance records yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                          <th className="px-4 py-2 font-medium">Staff Member</th>
                          <th className="px-4 py-2 font-medium">Type</th>
                          <th className="px-4 py-2 text-right font-medium">Done</th>
                          <th className="px-4 py-2 font-medium">Pace</th>
                          <th className="w-[150px] px-4 py-2 font-medium">Attainment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data?.topStaff.map((t) => (
                          <tr
                            key={t.staffMemberId}
                            className="border-b transition-colors last:border-0 hover:bg-muted/40"
                          >
                            <td className="px-4 py-3">
                              {hasPermission("staff:view") ? (
                                <Link
                                  to="/staff-list/$staffId"
                                  params={{ staffId: t.staffMemberId }}
                                  className="flex min-w-0 items-center gap-2.5 hover:text-primary"
                                >
                                  <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                      {initials(t.name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="min-w-0">
                                    <div className="truncate font-medium">{t.name}</div>
                                    <div className="text-xs text-muted-foreground">{t.roleName}</div>
                                  </div>
                                </Link>
                              ) : (
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                      {initials(t.name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="min-w-0">
                                    <div className="truncate font-medium">{t.name}</div>
                                    <div className="text-xs text-muted-foreground">{t.roleName}</div>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="outline" className="text-[11px]">
                                {t.staffType}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums">
                              {t.jobsOrQuotes}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge tone={getPaceTone(t.paceStatus)}>
                                {t.paceStatus}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Progress value={Math.min(t.attainmentPct, 100)} className="h-1.5" />
                                <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">
                                  {t.attainmentPct}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Today&apos;s Service Calls</CardTitle>
                  <CardDescription>
                    {(data?.todaysServiceCalls ?? []).length} scheduled today
                  </CardDescription>
                </div>
                {hasPermission("services:assign") && (
                  <Button variant="ghost" size="sm" className="text-primary" asChild>
                    <Link to="/calendar">
                      Calendar <ArrowRight className="ml-1 h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(data?.todaysServiceCalls ?? []).length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    No service calls scheduled for today.
                  </div>
                ) : (
                  data?.todaysServiceCalls.map((c) => {
                    const rowContent = (
                      <>
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                          <Clock className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium">{c.customerName}</span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${getCallBadgeClass(c.serviceCategory, c.status)}`}
                            >
                              {c.serviceCategory}
                            </Badge>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="truncate tabular-nums">{c.timeSlot}</span>
                            <span>•</span>
                            <span className="truncate">{c.requestNumber}</span>
                            <span>•</span>
                            <span className="truncate">{c.technicianName}</span>
                          </div>
                        </div>
                      </>
                    );

                    return hasPermission("services:view") ? (
                      <Link
                        key={c.id}
                        to="/services"
                        className="group flex items-center gap-3 rounded-lg border border-transparent p-2.5 transition-all hover:border-border hover:bg-muted/40"
                      >
                        {rowContent}
                      </Link>
                    ) : (
                      <div
                        key={c.id}
                        className="flex items-center gap-3 rounded-lg border border-transparent p-2.5"
                      >
                        {rowContent}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </section>

          {/* Row 4: Executive Action Alerts Strip */}
          <section className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <PermittedCardLink
              to="/due-payments"
              permission="payments:view"
              className="block rounded-xl transition-opacity hover:opacity-90"
            >
              <div className="flex items-center justify-between rounded-xl border border-destructive/25 bg-destructive/5 p-3.5">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-destructive">
                    Overdue Receivables
                  </div>
                  <div className="mt-1 text-lg font-bold tabular-nums">
                    {formatCompactInr(data?.actionAlerts.overdueDuesAmount ?? 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {data?.actionAlerts.overdueDuesCount ?? 0} pending invoices
                  </div>
                </div>
                <Wallet className="h-6 w-6 text-destructive/70" />
              </div>
            </PermittedCardLink>

            <PermittedCardLink
              to="/amc"
              permission="amc:view"
              className="block rounded-xl transition-opacity hover:opacity-90"
            >
              <div className="flex items-center justify-between rounded-xl border border-info/25 bg-info/5 p-3.5">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-info">
                    AMC Renewals (30d)
                  </div>
                  <div className="mt-1 text-lg font-bold tabular-nums">
                    {data?.actionAlerts.amcExpiring30d ?? 0} Contracts
                  </div>
                  <div className="text-xs text-muted-foreground">Expiring in next 30 days</div>
                </div>
                <ShieldCheck className="h-6 w-6 text-info/70" />
              </div>
            </PermittedCardLink>

            <PermittedCardLink
              to="/inventory"
              permission="inventory:view"
              className="block rounded-xl transition-opacity hover:opacity-90"
            >
              <div className="flex items-center justify-between rounded-xl border border-warning/30 bg-warning/10 p-3.5">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-warning-foreground">
                    Low Stock Alerts
                  </div>
                  <div className="mt-1 text-lg font-bold tabular-nums">
                    {data?.actionAlerts.lowStockCount ?? 0} Items
                  </div>
                  <div className="text-xs text-muted-foreground">At or below reorder level</div>
                </div>
                <AlertTriangle className="h-6 w-6 text-warning-foreground/70" />
              </div>
            </PermittedCardLink>

            <PermittedCardLink
              to="/follow-ups"
              permission="leads:view"
              className="block rounded-xl transition-opacity hover:opacity-90"
            >
              <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Follow-ups Today
                  </div>
                  <div className="mt-1 text-lg font-bold tabular-nums">
                    {data?.actionAlerts.pendingFollowUpsToday ?? 0} Pending
                  </div>
                  <div className="text-xs text-muted-foreground">Scheduled for today</div>
                </div>
                <BellRing className="h-6 w-6 text-primary/70" />
              </div>
            </PermittedCardLink>
          </section>
        </>
      )}

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Service360 • Live Sales, Service & Operations Command Center
      </p>
    </AppShell>
  );
}
