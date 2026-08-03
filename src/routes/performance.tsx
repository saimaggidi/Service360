import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  DataTable, StatCard, StatusBadge, type Column, type StatusTone,
} from "@/components/data-primitives";
import {
  Target, TrendingUp, Wrench, Star, Search, Download, Trophy, Clock, CheckCircle2,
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
  role: "Field Technician" | "Sales Executive" | "Support Agent";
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
  { id: "EMP-101", name: "Rahul Sharma", role: "Field Technician", zone: "Bengaluru South", target: 60, achieved: 57, calls: 62, completed: 57, slaPct: 94, csat: 4.7, revenue: 486000 },
  { id: "EMP-102", name: "Priya Nair", role: "Field Technician", zone: "Pune West", target: 55, achieved: 58, calls: 61, completed: 58, slaPct: 97, csat: 4.9, revenue: 512000 },
  { id: "EMP-103", name: "Imran Qureshi", role: "Field Technician", zone: "Hyderabad", target: 50, achieved: 38, calls: 44, completed: 38, slaPct: 81, csat: 4.1, revenue: 298000 },
  { id: "EMP-104", name: "Anita Desai", role: "Sales Executive", zone: "Mumbai", target: 1200000, achieved: 1385000, calls: 34, completed: 30, slaPct: 92, csat: 4.6, revenue: 1385000 },
  { id: "EMP-105", name: "Vikram Rao", role: "Sales Executive", zone: "Chennai", target: 1000000, achieved: 742000, calls: 28, completed: 21, slaPct: 76, csat: 4.2, revenue: 742000 },
  { id: "EMP-106", name: "Sneha Kulkarni", role: "Support Agent", zone: "Central Desk", target: 300, achieved: 288, calls: 302, completed: 288, slaPct: 89, csat: 4.5, revenue: 0 },
  { id: "EMP-107", name: "Manoj Pillai", role: "Field Technician", zone: "Kochi", target: 45, achieved: 47, calls: 49, completed: 47, slaPct: 95, csat: 4.8, revenue: 356000 },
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
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [period, setPeriod] = useState("Jul 2026");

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

        <Tabs defaultValue="team">
          <TabsList>
            <TabsTrigger value="team">Team Scorecard</TabsTrigger>
            <TabsTrigger value="targets">Target vs Achieved</TabsTrigger>
            <TabsTrigger value="leaders">Leaderboard</TabsTrigger>
          </TabsList>

          <TabsContent value="team" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-full border bg-card p-1.5 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search staff, ID or zone…"
                  className="h-9 rounded-full border-transparent bg-muted/40 pl-9 border-none focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="h-9 w-[180px] rounded-full"><SelectValue placeholder="Role" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="Field Technician">Field Technician</SelectItem>
                  <SelectItem value="Sales Executive">Sales Executive</SelectItem>
                  <SelectItem value="Support Agent">Support Agent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DataTable columns={columns} rows={rows} empty="No staff match your filters" hideCheckbox={true} showSlNo={true} />
          </TabsContent>

          <TabsContent value="targets" className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2 border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Monthly Target vs Achieved — Field Service</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex h-56 items-end gap-4 pt-2">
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
                      <div className="text-xs text-muted-foreground">{m.m}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-muted" />Target</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Achieved</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success" />Target exceeded</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader className="pb-2"><CardTitle className="text-base">Individual Progress</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {staff.map((s) => {
                  const p = pct(s.achieved, s.target);
                  return (
                    <div key={s.id}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="truncate font-medium">{s.name}</span>
                        <StatusBadge tone={toneFor(p)}>{p}%</StatusBadge>
                      </div>
                      <Progress value={Math.min(p, 100)} className="mt-1.5 h-1.5" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leaders" className="mt-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {[...staff].sort((a, b) => pct(b.achieved, b.target) - pct(a.achieved, a.target)).map((s, i) => {
                const p = pct(s.achieved, s.target);
                return (
                  <Card key={s.id} className="border-border/70 shadow-[var(--shadow-elegant)]">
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
                        <Button variant="outline" size="sm" className="flex-1"><Wrench className="h-4 w-4" />Calls</Button>
                        <Button size="sm" className="flex-1"><Trophy className="h-4 w-4" />Reward</Button>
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
