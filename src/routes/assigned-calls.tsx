import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { DataTable, FilterBar, StatCard, StatusBadge } from "@/components/data-primitives";
import { serviceCalls } from "@/lib/mock-data";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  Calendar as CalIcon,
  Map,
  Users,
  PhoneCall,
  Clock,
  MapPin,
  User,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export const Route = createFileRoute("/assigned-calls")({
  head: () => ({
    meta: [
      { title: "Assigned Calls — Service360" },
      {
        name: "description",
        content: "Table, calendar, map and technician views for all assigned service calls.",
      },
      { property: "og:title", content: "Assigned Calls — Service360" },
      { property: "og:description", content: "Multi-view dispatch board." },
    ],
  }),
  component: AssignedPage,
});

function statusTone(s: string): any {
  return s === "Completed"
    ? "success"
    : s === "In Progress"
      ? "info"
      : s === "Pending"
        ? "muted"
        : "warning";
}
function priorityTone(p: string): any {
  return p === "Critical" ? "destructive" : p === "High" ? "warning" : "info";
}

function AssignedPage() {
  return (
    <AppShell title="Assigned Calls" subtitle="Multi-view dispatch board">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Assigned" value="87" icon={PhoneCall} tone="primary" />
        <StatCard label="In Progress" value="34" icon={Clock} tone="info" />
        <StatCard label="Today" value="52" icon={CalIcon} tone="success" />
        <StatCard label="Technicians Active" value="18" icon={Users} tone="warning" />
      </div>

      <Tabs defaultValue="table" className="mt-4">
        <TabsList>
          <TabsTrigger value="table">
            <Table className="h-4 w-4" />
            Table
          </TabsTrigger>
          <TabsTrigger value="cal">
            <CalIcon className="h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="map">
            <Map className="h-4 w-4" />
            Map
          </TabsTrigger>
          <TabsTrigger value="tech">
            <Users className="h-4 w-4" />
            Technician
          </TabsTrigger>
        </TabsList>

        <TabsContent value="table" className="mt-3 space-y-3">
          <FilterBar placeholder="Search calls…" />
          <DataTable
            rows={serviceCalls}
            columns={[
              {
                key: "id",
                header: "SR #",
                cell: (r) => <span className="font-mono text-primary">{r.id}</span>,
              },
              { key: "customer", header: "Customer", cell: (r) => r.customer },
              {
                key: "type",
                header: "Type",
                cell: (r) => <StatusBadge tone="muted">{r.type}</StatusBadge>,
              },
              {
                key: "priority",
                header: "Priority",
                cell: (r) => (
                  <StatusBadge tone={priorityTone(r.priority)}>{r.priority}</StatusBadge>
                ),
              },
              { key: "tech", header: "Technician", cell: (r) => r.tech },
              { key: "scheduled", header: "Scheduled", cell: (r) => r.scheduled },
              { key: "city", header: "City", cell: (r) => r.city },
              {
                key: "status",
                header: "Status",
                cell: (r) => <StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge>,
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="cal" className="mt-3">
          <Card className="border-border/70">
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium uppercase text-muted-foreground">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d} className="p-2">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <div
                    key={d}
                    className="min-h-[92px] rounded-md border bg-background p-1.5 text-left"
                  >
                    <div className="text-xs font-medium">{d}</div>
                    {d % 4 === 0 && (
                      <div className="mt-1 truncate rounded bg-info/15 px-1.5 py-0.5 text-[10px] text-info">
                        3 calls
                      </div>
                    )}
                    {d % 5 === 0 && (
                      <div className="mt-1 truncate rounded bg-warning/25 px-1.5 py-0.5 text-[10px] text-warning-foreground">
                        AMC
                      </div>
                    )}
                    {d === 22 && (
                      <div className="mt-1 truncate rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] text-destructive">
                        Critical
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="map" className="mt-3">
          <Card className="border-border/70 overflow-hidden">
            <div className="relative aspect-[16/8] w-full bg-[radial-gradient(circle_at_30%_40%,oklch(0.9_0.06_240)_0,transparent_50%),radial-gradient(circle_at_70%_60%,oklch(0.88_0.05_180)_0,transparent_50%)] bg-muted">
              <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:32px_32px]" />
              {serviceCalls.slice(0, 6).map((s, i) => (
                <div
                  key={s.id}
                  className="absolute"
                  style={{ left: `${15 + i * 13}%`, top: `${25 + (i % 3) * 20}%` }}
                >
                  <div className="relative">
                    <div
                      className={`h-8 w-8 rounded-full border-2 border-background shadow-lg grid place-items-center text-white text-xs font-bold ${s.priority === "Critical" ? "bg-destructive" : s.priority === "High" ? "bg-warning" : "bg-primary"}`}
                    >
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="absolute left-9 top-0 whitespace-nowrap rounded-md border bg-card px-2 py-1 text-xs shadow-md">
                      {s.customer.slice(0, 18)} · {s.tech}
                    </div>
                  </div>
                </div>
              ))}
              <div className="absolute bottom-3 right-3 flex flex-col gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card">
                  +
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card">
                  −
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="tech" className="mt-3">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[
              "Rahul Sharma",
              "Priya Nair",
              "Ahmed Khan",
              "Sneha Iyer",
              "Vikram Rao",
              "Anita Desai",
            ].map((t) => (
              <Card key={t} className="border-border/70">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                        {t
                          .split(" ")
                          .map((w: string) => w[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-sm">{t}</div>
                      <div className="text-xs text-muted-foreground">3 assigned today</div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {serviceCalls.slice(0, 3).map((c) => (
                      <div key={c.id} className="rounded border p-2 text-xs">
                        <div className="font-medium">{c.customer}</div>
                        <div className="text-muted-foreground">
                          {c.scheduled} · {c.type}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
