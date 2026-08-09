import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  DataTable, StatCard, StatusBadge, type Column, type StatusTone,
} from "@/components/data-primitives";
import {
  Target, TrendingUp, Wrench, Star, Search, Download, Trophy, Clock, CheckCircle2, Users,
} from "lucide-react";

export const Route = createFileRoute("/performance")({
  head: () => ({
    meta: [
      { title: "Staff Performance — Service360" },
      { name: "description", content: "Track monthly targets vs achievement for field service technicians, sales staff and support teams with SLA, CSAT and productivity scores." },
      { property: "og:title", content: "Staff Performance — Service360" },
      { property: "og:description", content: "Monthly target vs achievement tracking for field service and sales teams." },
    ],
  }),
  component: PerformancePage,
});

type Staff = {
  id: string;
  name: string;
  role: string;
  zone: string;
  target: number;
  achieved: number;
  calls: number;
  completed: number;
  slaPct: number;
  csat: number;
  revenue: number;
};

const staff: Staff[] = [
  { id: "USR-001", name: "Anand Krishnan", role: "Administrator", zone: "Bengaluru South", target: 60, achieved: 57, calls: 62, completed: 57, slaPct: 94, csat: 4.7, revenue: 486000 },
  { id: "USR-002", name: "Rajesh Gupta", role: "Branch Manager", zone: "Pune West", target: 55, achieved: 58, calls: 61, completed: 58, slaPct: 97, csat: 4.9, revenue: 512000 },
  { id: "USR-003", name: "Meera Nair", role: "Sales Executive", zone: "Hyderabad", target: 50, achieved: 38, calls: 44, completed: 38, slaPct: 81, csat: 4.1, revenue: 298000 },
  { id: "USR-004", name: "Vikram Malhotra", role: "Service Technician", zone: "Mumbai", target: 1200000, achieved: 1385000, calls: 34, completed: 30, slaPct: 92, csat: 4.6, revenue: 1385000 },
  { id: "USR-005", name: "Priya Sharma", role: "Accounts", zone: "Chennai", target: 1000000, achieved: 742000, calls: 28, completed: 21, slaPct: 76, csat: 4.2, revenue: 742000 },
  { id: "USR-006", name: "Suresh Pillai", role: "Support Agent", zone: "Central Desk", target: 300, achieved: 288, calls: 302, completed: 288, slaPct: 89, csat: 4.5, revenue: 0 },
  { id: "USR-007", name: "Kiran Patil", role: "Sales Executive", zone: "Kochi", target: 45, achieved: 47, calls: 49, completed: 47, slaPct: 95, csat: 4.8, revenue: 356000 },
];

const monthly = [
  { m: "Feb", target: 240, achieved: 214 },
  { m: "Mar", target: 250, achieved: 242 },
  { m: "Apr", target: 260, achieved: 271 },
  { m: "May", target: 260, achieved: 238 },
  { m: "Jun", target: 275, achieved: 268 },
  { m: "Jul", target: 280, achieved: 293 },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const pct = (a: number, t: number) => Math.round((a / t) * 100);

function toneFor(p: number): StatusTone {
  if (p >= 100) return "success";
  if (p >= 85) return "info";
  if (p >= 70) return "warning";
  return "destructive";
}

function initials(n: string) {
  return n.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

function PerformancePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [period, setPeriod] = useState("Jul 2026");
  const [progressMonth, setProgressMonth] = useState("Jul 2026");

  const getStaffProgress = (s: Staff, monthStr: string) => {
    if (monthStr === "Jul 2026" || monthStr === "This Month") {
      return { achieved: s.achieved, target: s.target };
    }
    const seed = s.name.length + monthStr.length;
    let multiplier = 0.85;
    if (monthStr === "June 2026") multiplier = 0.92;
    else if (monthStr === "May 2026") multiplier = 0.88;
    else if (monthStr === "April 2026") multiplier = 1.05;
    else if (monthStr === "March 2026") multiplier = 0.96;
    else if (monthStr === "February 2026") multiplier = 0.78;

    const offset = (seed % 15) - 7;
    const simulatedAchieved = Math.round(s.achieved * multiplier * (1 + offset / 100));
    if (s.role === "Sales Executive") {
      return { achieved: Math.round(s.target * multiplier * (1 + offset / 100)), target: s.target };
    }
    return { achieved: simulatedAchieved, target: s.target };
  };

  const rows = staff.filter((s) => {
    const q = query.trim().toLowerCase();
    const okQ = !q || [s.name, s.id, s.zone, s.role].some((v) => v.toLowerCase().includes(q));
    return okQ && (role === "all" || s.role === role);
  });

  const techs = staff.filter((s) => s.role === "Field Technician");
  const techTarget = techs.reduce((a, s) => a + s.target, 0);
  const techAchieved = techs.reduce((a, s) => a + s.achieved, 0);
  const avgSla = Math.round(staff.reduce((a, s) => a + s.slaPct, 0) / staff.length);
  const avgCsat = (staff.reduce((a, s) => a + s.csat, 0) / staff.length).toFixed(1);

  const columns: Column<Staff>[] = [
    {
      key: "staff", header: "Staff", sortable: true,
      cell: (s) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-semibold">{initials(s.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="font-medium truncate">{s.name}</div>
            <div className="text-xs text-muted-foreground">{s.id} · {s.role}</div>
          </div>
        </div>
      ),
    },
    { key: "zone", header: "Zone", cell: (s) => <span className="text-muted-foreground">{s.zone}</span> },
    {
      key: "target", header: "Monthly Target",
      cell: (s) => (
        <span className="text-muted-foreground">
          {s.role === "Sales Executive" ? inr(s.target) : `${s.target} calls`}
        </span>
      ),
    },
    {
      key: "progress", header: "Achievement", sortable: true,
      cell: (s) => {
        const p = pct(s.achieved, s.target);
        return (
          <div className="min-w-[150px]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">
                {s.role === "Sales Executive" ? inr(s.achieved) : s.achieved}
              </span>
              <span className="text-muted-foreground">{p}%</span>
            </div>
            <Progress value={Math.min(p, 100)} className="mt-1.5 h-1.5" />
          </div>
        );
      },
    },
    { key: "sla", header: "SLA", align: "right", cell: (s) => <StatusBadge tone={toneFor(s.slaPct)}>{s.slaPct}%</StatusBadge> },
    {
      key: "csat", header: "CSAT", align: "right",
      cell: (s) => (
        <span className="inline-flex items-center gap-1 font-medium">
          <Star className="h-3.5 w-3.5 fill-warning text-warning" />{s.csat}
        </span>
      ),
    },
    { key: "revenue", header: "Revenue", align: "right", sortable: true, cell: (s) => (s.revenue ? inr(s.revenue) : <span className="text-muted-foreground">—</span>) },
    { key: "action", header: "", align: "right", cell: () => <Button variant="outline" size="sm">View</Button> },
  ];

  const maxBar = Math.max(...monthly.flatMap((m) => [m.target, m.achieved]));

  return (
    <AppShell
      title="Staff Performance"
      subtitle="Monthly targets vs achievement across field service, sales & support"
      actions={
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Jul 2026", "Jun 2026", "May 2026", "Q3 2026"].map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline"><Download className="h-4 w-4" />Export</Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Team Target Achieved" value={`${pct(techAchieved, techTarget)}%`} hint={`${techAchieved} of ${techTarget} service calls`} icon={Target} tone="primary" />
          <StatCard label="Avg SLA Compliance" value={`${avgSla}%`} hint="Across all staff" icon={Clock} tone={toneFor(avgSla)} />
          <StatCard label="Avg CSAT" value={`${avgCsat} / 5`} hint="Customer rating" icon={Star} tone="warning" />
          <StatCard label="Revenue Contribution" value={inr(staff.reduce((a, s) => a + s.revenue, 0))} hint={period} icon={TrendingUp} tone="success" />
        </div>

        <Tabs defaultValue="leaders" className="mt-4">
          <TabsList>
            <TabsTrigger value="leaders">Leaderboard</TabsTrigger>
            <TabsTrigger value="targets">Target vs Achieved</TabsTrigger>
          </TabsList>

          <TabsContent value="targets" className="mt-4 space-y-4">
            {/* Year-Wise Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] p-4 bg-gradient-to-br from-card to-emerald-500/5">
                <div className="text-xs uppercase tracking-wide text-muted-foreground font-bold">Year 2026 Summary (YTD)</div>
                <div className="mt-2 text-2xl font-black text-foreground">₹28.4 Lakhs Achieved</div>
                <p className="text-xs text-muted-foreground mt-1">Overall Target: ₹30 Lakhs | SLA: <span className="text-emerald-600 font-bold">95.4%</span></p>
                <Progress value={pct(28.4, 30)} className="h-1.5 mt-3" />
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)] p-4 bg-gradient-to-br from-card to-primary/5">
                <div className="text-xs uppercase tracking-wide text-muted-foreground font-bold">Year 2025 Summary (FY)</div>
                <div className="mt-2 text-2xl font-black text-foreground">₹54.2 Lakhs Achieved</div>
                <p className="text-xs text-muted-foreground mt-1">Overall Target: ₹50 Lakhs | SLA: <span className="text-primary font-bold">92.8%</span></p>
                <Progress value={100} className="h-1.5 mt-3" />
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)] p-4 bg-gradient-to-br from-card to-amber-500/5">
                <div className="text-xs uppercase tracking-wide text-muted-foreground font-bold">Quarterly Target (Q3 2026)</div>
                <div className="mt-2 text-2xl font-black text-foreground">₹15.0 Lakhs Target</div>
                <p className="text-xs text-muted-foreground mt-1">Current Progress: ₹6.8 Lakhs (45.3% achieved)</p>
                <Progress value={45.3} className="h-1.5 mt-3" />
              </Card>
            </div>

            {/* Redesigned Month-Wise Target vs Achieved Table */}
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card overflow-hidden">
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-base font-bold text-slate-800">Month-Wise Achievement & SLA Compliance Logs</CardTitle>
                <CardDescription>Comprehensive historical target versus actual results tabulated month-by-month.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-3">Month & Year</th>
                        <th className="px-4 py-3 text-right">Target Calls / Sales</th>
                        <th className="px-4 py-3 text-right">Achieved Calls / Sales</th>
                        <th className="px-4 py-3 text-center">Achievement Rate</th>
                        <th className="px-4 py-3 text-center">SLA Compliance</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { month: "July 2026", target: "280 calls / ₹12.0L", achieved: "293 calls / ₹13.8L", pct: 104, sla: "95.6%", status: "Exceeded" },
                        { month: "June 2026", target: "275 calls / ₹11.5L", achieved: "268 calls / ₹11.2L", pct: 97, sla: "94.2%", status: "On Target" },
                        { month: "May 2026", target: "260 calls / ₹11.0L", achieved: "238 calls / ₹10.1L", pct: 91, sla: "92.8%", status: "On Target" },
                        { month: "April 2026", target: "260 calls / ₹11.0L", achieved: "271 calls / ₹11.6L", pct: 104, sla: "95.1%", status: "Exceeded" },
                        { month: "March 2026", target: "250 calls / ₹10.5L", achieved: "242 calls / ₹10.2L", pct: 96, sla: "93.5%", status: "On Target" },
                        { month: "February 2026", target: "240 calls / ₹10.0L", achieved: "214 calls / ₹8.9L", pct: 89, sla: "91.0%", status: "Behind Target" }
                      ].map((row, idx) => (
                        <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                          <td className="px-4 py-3.5 font-bold text-slate-800">{row.month}</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground">{row.target}</td>
                          <td className="px-4 py-3.5 text-right font-bold text-slate-800 font-mono text-xs">{row.achieved}</td>
                          <td className="px-4 py-3.5">
                            <div className="min-w-[120px] max-w-[200px] mx-auto">
                              <div className="flex justify-between items-center text-xs mb-1 font-semibold text-slate-700">
                                <span>{row.pct}%</span>
                              </div>
                              <Progress value={Math.min(row.pct, 100)} className="h-1.5" />
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center font-bold text-emerald-600 font-mono text-xs">{row.sla}</td>
                          <td className="px-4 py-3.5 text-center">
                            <StatusBadge tone={row.status === "Exceeded" ? "success" : row.status === "On Target" ? "info" : "warning"}>
                              {row.status}
                            </StatusBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Individual Progress Section */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base font-bold">Individual Progress</CardTitle>
                  <Select value={progressMonth} onValueChange={setProgressMonth}>
                    <SelectTrigger className="h-8 w-[140px] text-xs cursor-pointer"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Jul 2026">July 2026</SelectItem>
                      <SelectItem value="June 2026">June 2026</SelectItem>
                      <SelectItem value="May 2026">May 2026</SelectItem>
                      <SelectItem value="April 2026">April 2026</SelectItem>
                      <SelectItem value="March 2026">March 2026</SelectItem>
                      <SelectItem value="February 2026">February 2026</SelectItem>
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent className="space-y-4">
                  {staff.map((s) => {
                    const prog = getStaffProgress(s, progressMonth);
                    const p = pct(prog.achieved, prog.target);
                    return (
                      <div key={s.id}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="truncate font-semibold text-slate-700">{s.name} ({s.role})</span>
                          <StatusBadge tone={toneFor(p)}>{p}%</StatusBadge>
                        </div>
                        <Progress value={Math.min(p, 100)} className="mt-1.5 h-1.5" />
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Redesigned Monthly Trend Visual Bar chart */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold">Monthly Trend Chart Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex h-52 items-end gap-4 pt-2">
                    {monthly.map((m) => (
                      <div key={m.m} className="flex flex-1 flex-col items-center gap-2">
                        <div className="flex h-full w-full items-end justify-center gap-1.5">
                          <div className="w-1/3 rounded-t bg-muted" style={{ height: `${(m.target / maxBar) * 100}%` }} title={`Target ${m.target}`} />
                          <div
                            className={`w-1/3 rounded-t ${m.achieved >= m.target ? "bg-success" : "bg-primary"}`}
                            style={{ height: `${(m.achieved / maxBar) * 100}%` }}
                            title={`Achieved ${m.achieved}`}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground font-semibold">{m.m}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground font-semibold">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-muted" />Target</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Achieved</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success" />Exceeded</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="leaders" className="mt-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {[...staff].sort((a, b) => pct(b.achieved, b.target) - pct(a.achieved, a.target)).map((s, i) => {
                const p = pct(s.achieved, s.target);
                return (
                  <Card
                    key={s.id}
                    className="border-border/70 shadow-[var(--shadow-elegant)] cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                    onClick={() => router.navigate({ to: `/users/${s.id}` })}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="relative">
                          <Avatar className="h-11 w-11">
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">{initials(s.name)}</AvatarFallback>
                          </Avatar>
                          {i < 3 && (
                            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                              {i + 1}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <div className="truncate font-semibold">{s.name}</div>
                            <StatusBadge tone={toneFor(p)}>{p}%</StatusBadge>
                          </div>
                          <div className="text-xs text-muted-foreground">{s.role} · {s.zone}</div>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                        {[
                          { l: "Target", v: s.role === "Sales Executive" ? inr(s.target) : String(s.target), i: Target },
                          { l: "Done", v: s.role === "Sales Executive" ? inr(s.achieved) : String(s.completed), i: CheckCircle2 },
                          { l: "CSAT", v: String(s.csat), i: Star },
                        ].map((m) => (
                          <div key={m.l} className="rounded-md border bg-muted/30 p-2">
                            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.l}</div>
                            <div className="mt-0.5 truncate text-sm font-semibold">{m.v}</div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.navigate({ to: `/users/${s.id}` });
                          }}
                        >
                          <Users className="h-4 w-4 mr-1.5" />
                          View Profile
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            toast.success(`Reward successfully generated for ${s.name}!`);
                          }}
                        >
                          <Trophy className="h-4 w-4 mr-1.5" />
                          Reward
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
