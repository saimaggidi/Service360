import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  IndianRupee,
  ShoppingBag,
  Wrench,
  PhoneCall,
  CheckCircle2,
  ShieldCheck,
  BadgeCheck,
  Package,
  AlertTriangle,
  Wallet,
  TrendingDown,
  TrendingUp,
  Download,
  Filter,
  Plus,
  ArrowRight,
  Clock,
  MapPin,
  Star,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard — Service360" },
      {
        name: "description",
        content:
          "Real-time KPIs, sales pipeline, service operations, technician performance and inventory analytics for multi-branch service businesses.",
      },
      { property: "og:title", content: "Service360 — Sales & Service Command Center" },
      {
        property: "og:description",
        content:
          "Modern enterprise ERP for water purifiers, solar, HVAC, CCTV, medical equipment and multi-branch service companies.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const revenueData = [
  { m: "Jan", revenue: 42, target: 40 },
  { m: "Feb", revenue: 48, target: 44 },
  { m: "Mar", revenue: 55, target: 48 },
  { m: "Apr", revenue: 51, target: 52 },
  { m: "May", revenue: 63, target: 56 },
  { m: "Jun", revenue: 71, target: 60 },
  { m: "Jul", revenue: 68, target: 64 },
  { m: "Aug", revenue: 79, target: 68 },
  { m: "Sep", revenue: 86, target: 72 },
  { m: "Oct", revenue: 92, target: 76 },
  { m: "Nov", revenue: 88, target: 80 },
  { m: "Dec", revenue: 104, target: 84 },
];

const pipelineData = [
  { stage: "New", value: 128, color: "var(--chart-1)" },
  { stage: "Qualified", value: 86, color: "var(--chart-2)" },
  { stage: "Proposal", value: 54, color: "var(--chart-3)" },
  { stage: "Negotiation", value: 31, color: "var(--chart-4)" },
  { stage: "Won", value: 22, color: "var(--chart-5)" },
];

const serviceTrend = [
  { d: "Mon", installs: 18, repairs: 24, amc: 12 },
  { d: "Tue", installs: 22, repairs: 19, amc: 16 },
  { d: "Wed", installs: 26, repairs: 28, amc: 14 },
  { d: "Thu", installs: 21, repairs: 32, amc: 18 },
  { d: "Fri", installs: 30, repairs: 27, amc: 22 },
  { d: "Sat", installs: 34, repairs: 35, amc: 26 },
  { d: "Sun", installs: 12, repairs: 14, amc: 8 },
];

const categoryMix = [
  { name: "Water Purifier", value: 34, color: "var(--chart-1)" },
  { name: "Solar", value: 22, color: "var(--chart-2)" },
  { name: "HVAC", value: 18, color: "var(--chart-3)" },
  { name: "CCTV", value: 14, color: "var(--chart-4)" },
  { name: "Medical", value: 12, color: "var(--chart-5)" },
];

const technicians = [
  { name: "Rahul Sharma", zone: "Bengaluru South", jobs: 42, rating: 4.9, load: 86 },
  { name: "Priya Nair", zone: "Chennai Central", jobs: 38, rating: 4.8, load: 74 },
  { name: "Ahmed Khan", zone: "Hyderabad East", jobs: 35, rating: 4.7, load: 68 },
  { name: "Sneha Iyer", zone: "Pune West", jobs: 31, rating: 4.9, load: 62 },
  { name: "Vikram Rao", zone: "Mumbai North", jobs: 28, rating: 4.6, load: 55 },
];

const upcomingCalls = [
  {
    id: "SR-10284",
    customer: "Acme Manufacturing",
    type: "AMC Visit",
    time: "10:30 AM",
    tech: "Rahul S.",
    tone: "info" as const,
  },
  {
    id: "SR-10285",
    customer: "Green Valley Apts",
    type: "Installation",
    time: "11:15 AM",
    tech: "Priya N.",
    tone: "primary" as const,
  },
  {
    id: "SR-10286",
    customer: "Sunrise Hospital",
    type: "Complaint",
    time: "12:00 PM",
    tech: "Ahmed K.",
    tone: "destructive" as const,
  },
  {
    id: "SR-10287",
    customer: "Blue Star Hotels",
    type: "Warranty",
    time: "02:30 PM",
    tech: "Sneha I.",
    tone: "success" as const,
  },
  {
    id: "SR-10288",
    customer: "Metro Residency",
    type: "Service",
    time: "04:00 PM",
    tech: "Vikram R.",
    tone: "warning" as const,
  },
];

const toneBadge: Record<string, string> = {
  info: "bg-info/15 text-info border-transparent",
  primary: "bg-primary/10 text-primary border-transparent",
  destructive: "bg-destructive/15 text-destructive border-transparent",
  success: "bg-success/15 text-success border-transparent",
  warning: "bg-warning/25 text-warning-foreground border-transparent",
};

function Dashboard() {
  return (
    <AppShell
      title="Executive Dashboard"
      subtitle="Good morning, Arjun. Here's what's happening across your business."
      actions={
        <>
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4" />
            This Month
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New Service Call
          </Button>
        </>
      }
    >
      {/* KPI grid */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Revenue (MTD)"
          value="₹1.24 Cr"
          delta={12.4}
          icon={IndianRupee}
          tone="primary"
        />
        <KpiCard label="Sales Orders" value="486" delta={8.2} icon={ShoppingBag} tone="info" />
        <KpiCard label="Services Done" value="1,342" delta={5.6} icon={Wrench} tone="success" />
        <KpiCard label="Pending Calls" value="87" delta={-3.1} icon={PhoneCall} tone="warning" />
        <KpiCard
          label="AMC Renewals"
          value="42"
          delta={18.9}
          icon={ShieldCheck}
          tone="info"
          hint="Due in 30 days"
        />
        <KpiCard
          label="Warranty Expiry"
          value="63"
          delta={-2.4}
          icon={BadgeCheck}
          tone="destructive"
          hint="Next 15 days"
        />
        <KpiCard
          label="Completed Calls"
          value="1,255"
          delta={6.8}
          icon={CheckCircle2}
          tone="success"
        />
        <KpiCard
          label="Inventory Value"
          value="₹78.4 L"
          delta={2.1}
          icon={Package}
          tone="primary"
        />
        <KpiCard
          label="Low Stock Items"
          value="24"
          delta={9.5}
          icon={AlertTriangle}
          tone="warning"
        />
        <KpiCard label="Collections" value="₹96.2 L" delta={11.3} icon={Wallet} tone="success" />
        <KpiCard
          label="Expenses"
          value="₹32.8 L"
          delta={4.4}
          icon={TrendingDown}
          tone="destructive"
        />
        <KpiCard label="Net Profit" value="₹63.4 L" delta={14.7} icon={TrendingUp} tone="primary" />
      </section>

      {/* Charts row 1 */}
      <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Revenue Analytics</CardTitle>
              <CardDescription>Monthly revenue vs target (₹ Lakhs)</CardDescription>
            </div>
            <Tabs defaultValue="12m">
              <TabsList className="h-8">
                <TabsTrigger value="3m" className="text-xs">
                  3M
                </TabsTrigger>
                <TabsTrigger value="6m" className="text-xs">
                  6M
                </TabsTrigger>
                <TabsTrigger value="12m" className="text-xs">
                  12M
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                revenue: { label: "Revenue", color: "var(--chart-1)" },
                target: { label: "Target", color: "var(--chart-3)" },
              }}
              className="h-[280px] w-full"
            >
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="m"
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
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  fill="url(#rev)"
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  stroke="var(--chart-3)"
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
            <CardTitle>Sales Pipeline</CardTitle>
            <CardDescription>Deals by stage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pipelineData.map((s) => {
                const max = Math.max(...pipelineData.map((x) => x.value));
                return (
                  <div key={s.stage}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="text-foreground">{s.stage}</span>
                      <span className="font-semibold tabular-nums">{s.value}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${(s.value / max) * 100}%`, background: s.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <Separator className="my-4" />
            <div className="flex items-center justify-between text-sm">
              <div>
                <div className="text-muted-foreground text-xs">Weighted Value</div>
                <div className="font-semibold">₹3.82 Cr</div>
              </div>
              <Button variant="ghost" size="sm" className="text-primary">
                View pipeline <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Charts row 2 */}
      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardHeader className="pb-2">
            <CardTitle>Service Trends</CardTitle>
            <CardDescription>Installations, repairs & AMC visits this week</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                installs: { label: "Installations", color: "var(--chart-1)" },
                repairs: { label: "Repairs", color: "var(--chart-4)" },
                amc: { label: "AMC", color: "var(--chart-5)" },
              }}
              className="h-[260px] w-full"
            >
              <BarChart data={serviceTrend} barCategoryGap="24%">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="d"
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
            <CardTitle>Category Mix</CardTitle>
            <CardDescription>Revenue share by product line</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryMix}
                    dataKey="value"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    stroke="var(--card)"
                  >
                    {categoryMix.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip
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
              {categoryMix.map((c) => (
                <div key={c.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ background: c.color }}
                    />
                    <span className="truncate">{c.name}</span>
                  </div>
                  <span className="font-medium tabular-nums text-muted-foreground">{c.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Row 3: Technicians + Upcoming */}
      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Staff Performance</CardTitle>
              <CardDescription>Top performers this month</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="text-primary" asChild>
              <Link to="/technicians">
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Staff Member</th>
                    <th className="px-4 py-2 font-medium">Zone</th>
                    <th className="px-4 py-2 font-medium text-right">Jobs</th>
                    <th className="px-4 py-2 font-medium">Rating</th>
                    <th className="px-4 py-2 font-medium w-[160px]">Load</th>
                  </tr>
                </thead>
                <tbody>
                  {technicians.map((t) => (
                    <tr
                      key={t.name}
                      className="border-b last:border-0 hover:bg-muted/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                              {t.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="truncate font-medium">{t.name}</div>
                            <div className="text-xs text-muted-foreground">Field Service Agent</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" />
                          {t.zone}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{t.jobs}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                          {t.rating}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Progress value={t.load} className="h-1.5" />
                          <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">
                            {t.load}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Today's Service Calls</CardTitle>
              <CardDescription>{upcomingCalls.length} scheduled</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="text-primary">
              Calendar <ArrowRight className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingCalls.map((c) => (
              <div
                key={c.id}
                className="group flex items-center gap-3 rounded-lg border border-transparent p-2.5 transition-all hover:border-border hover:bg-muted/40"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                  <div className="flex flex-col items-center leading-tight">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{c.customer}</span>
                    <Badge variant="outline" className={`text-[10px] ${toneBadge[c.tone]}`}>
                      {c.type}
                    </Badge>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="tabular-nums">{c.time}</span>
                    <span>•</span>
                    <span className="truncate">{c.id}</span>
                    <span>•</span>
                    <span className="truncate">{c.tech}</span>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Service360 • Multi-branch Sales & Service Command Center
      </p>
    </AppShell>
  );
}
