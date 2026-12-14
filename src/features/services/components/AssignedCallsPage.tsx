import { useState, useMemo } from "react";
import { useSearch } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import {
  DataTable,
  EntityCell,
  IdCell,
  ActionCell,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
  ActiveFilterChips,
  type ActiveFilterChipItem,
} from "@/components/shared";
import type { Column } from "@/components/data-primitives";
import { serviceCalls } from "@/lib/mock-data";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  Calendar as CalIcon,
  Map,
  Users,
  PhoneCall,
  Clock,
  MapPin,
  Eye,
  Search,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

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

export function AssignedCallsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (priorityFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("all"),
      });
    }
    if (priorityFilter !== "all") {
      chips.push({
        id: "priorityFilter",
        label: "Priority",
        value: priorityFilter,
        onRemove: () => setPriorityFilter("all"),
      });
    }
    return chips;
  }, [statusFilter, priorityFilter]);

  const filteredCalls = useMemo(() => {
    return serviceCalls.filter((c) => {
      const matchesSearch =
        !searchQuery ||
        c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.tech.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.type.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || c.status.toLowerCase() === statusFilter.toLowerCase();
      const matchesPriority = priorityFilter === "all" || c.priority.toLowerCase() === priorityFilter.toLowerCase();
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [searchQuery, statusFilter, priorityFilter]);

  const columns: Column<(typeof serviceCalls)[0]>[] = [
    {
      key: "id",
      header: "Call #",
      cell: (r) => <IdCell id={r.id} subtitle={r.scheduled} />,
    },
    {
      key: "customer",
      header: "Customer",
      cell: (r) => <EntityCell title={r.customer} subtitle={r.city} />,
    },
    {
      key: "type",
      header: "Service Type",
      cell: (r) => <StatusBadge tone="muted">{r.type}</StatusBadge>,
    },
    {
      key: "priority",
      header: "Priority",
      cell: (r) => <StatusBadge tone={priorityTone(r.priority)}>{r.priority}</StatusBadge>,
    },
    {
      key: "tech",
      header: "Technician",
      cell: (r) => <span className="text-xs font-semibold text-foreground">{r.tech}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge>,
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      cell: () => <ActionCell onView={() => {}} />,
    },
  ];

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
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-xs shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search calls by ID, customer, tech..."
                  className="h-10 rounded-full border-border/70 pl-9 text-xs"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                <FilterToggleButton
                  isOpen={showFilters}
                  onToggle={() => setShowFilters(!showFilters)}
                  activeCount={activeFilterCount}
                />
              </div>
            </div>

            <FilterExpandablePanel
              isOpen={showFilters}
              activeCount={activeFilterCount}
              cols={2}
              onReset={handleResetFilters}
            >
              <FilterField label="Call Status">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>

              <FilterField label="Priority Level">
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="h-9 w-full bg-background text-xs">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </FilterExpandablePanel>
          </div>
          <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />
          <DataTable columns={columns} data={filteredCalls} emptyMessage="No assigned calls found." />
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
