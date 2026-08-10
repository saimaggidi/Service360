import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { serviceCalls as initialServiceCalls, customers } from "@/lib/mock-data";
import {
  Wrench,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  MapPin,
  User,
  Phone,
  Search,
  List,
  LayoutGrid,
  Table,
  Calendar as CalIcon,
  Map,
  Users,
  CheckCircle2,
  UserRound,
  CalendarClock,
  ExternalLink,
} from "lucide-react";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Service Management — Service360" },
      {
        name: "description",
        content: "Field service queue with dispatch, timeline tracking and customer signatures.",
      },
      { property: "og:title", content: "Service Management — Service360" },
      { property: "og:description", content: "ServeWell-inspired service operations." },
    ],
  }),
  component: ServicesPage,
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
  return p === "Critical"
    ? "destructive"
    : p === "High"
      ? "warning"
      : p === "Medium"
        ? "info"
        : "muted";
}

function ServicesPage() {
  const router = useRouter();

  // State
  const [calls, setCalls] = useState<any[]>([]);
  const [viewType, setViewType] = useState<"cards" | "table">("cards");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Popup Detail State
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedCall, setSelectedCall] = useState<any>(null);

  // Popup Action States (Reschedule, Reassign, Cancel)
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isChangingTech, setIsChangingTech] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [tempScheduleVal, setTempScheduleVal] = useState("");
  const [tempTechVal, setTempTechVal] = useState("");

  useEffect(() => {
    if (!isPopupOpen) {
      setIsRescheduling(false);
      setIsChangingTech(false);
      setIsCancelling(false);
      setTempScheduleVal("");
      setTempTechVal("");
    }
  }, [isPopupOpen]);

  const handleSaveReschedule = () => {
    if (!tempScheduleVal.trim()) {
      toast.error("Please enter a valid schedule date/time");
      return;
    }
    setCalls((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== selectedCall.id) return c;
        return { ...c, scheduled: tempScheduleVal.trim() };
      });
      localStorage.setItem("service_calls_list", JSON.stringify(updated));
      setSelectedCall((prevCall: any) => prevCall ? { ...prevCall, scheduled: tempScheduleVal.trim() } : null);
      return updated;
    });
    toast.success("Service call rescheduled successfully");
    setIsRescheduling(false);
  };

  const handleSaveTechChange = () => {
    setCalls((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== selectedCall.id) return c;
        const newTech = tempTechVal || "—";
        const newStatus = newTech === "—" ? "Pending" : "Assigned";
        return { ...c, tech: newTech, status: newStatus };
      });
      localStorage.setItem("service_calls_list", JSON.stringify(updated));
      setSelectedCall((prevCall: any) => {
        if (!prevCall) return null;
        const newTech = tempTechVal || "—";
        const newStatus = newTech === "—" ? "Pending" : "Assigned";
        return { ...prevCall, tech: newTech, status: newStatus };
      });
      return updated;
    });
    toast.success("Service technician updated successfully");
    setIsChangingTech(false);
  };

  const handleConfirmCancellation = () => {
    setCalls((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== selectedCall.id) return c;
        return { ...c, status: "Cancelled" };
      });
      localStorage.setItem("service_calls_list", JSON.stringify(updated));
      setSelectedCall((prevCall: any) => prevCall ? { ...prevCall, status: "Cancelled" } : null);
      return updated;
    });
    toast.success("Service call has been cancelled");
    setIsCancelling(false);
  };

  // Load from localStorage statefully
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("service_calls_list");
      if (saved) {
        setCalls(JSON.parse(saved));
      } else {
        localStorage.setItem("service_calls_list", JSON.stringify(initialServiceCalls));
        setCalls(initialServiceCalls);
      }
    }
  }, []);

  // Filter logic
  const filteredCalls = useMemo(() => {
    return calls.filter((c) => {
      const matchSearch =
        c.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.tech && c.tech.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchPriority = priorityFilter === "all" || c.priority === priorityFilter;
      const matchStatus = statusFilter === "all" || c.status === statusFilter;

      return matchSearch && matchPriority && matchStatus;
    });
  }, [calls, searchQuery, priorityFilter, statusFilter]);

  // SLA breach status calculation
  const slaBreachCount = useMemo(() => {
    return calls.filter(c => c.priority === "Critical" && c.status !== "Completed").length;
  }, [calls]);

  const inProgressCount = useMemo(() => {
    return calls.filter(c => c.status === "In Progress").length;
  }, [calls]);

  const completedCount = useMemo(() => {
    return calls.filter(c => c.status === "Completed").length;
  }, [calls]);

  return (
    <AppShell
      title="Service Management"
      subtitle="Field service queue, dispatch and completion tracking"
      actions={
        <Button size="sm" onClick={() => router.navigate({ to: "/services/new" })} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" />
          Schedule Service
        </Button>
      }
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Active Calls" value={String(calls.length)} hint={`${calls.filter(c => c.status === "Pending").length} pending`} icon={Wrench} tone="primary" />
        <StatCard label="In Progress" value={String(inProgressCount)} hint="Avg 2.4 hrs" icon={Clock} tone="info" />
        <StatCard
          label="Completed"
          value={String(completedCount)}
          hint="+8 vs yesterday"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          label="SLA Breach Risk"
          value={String(slaBreachCount)}
          hint="Critical attention"
          icon={AlertCircle}
          tone="destructive"
        />
      </div>

      <Tabs defaultValue="list" className="mt-4">
        <TabsList className="bg-muted/30 border border-border/60 w-full md:w-auto justify-start md:justify-center overflow-x-auto md:overflow-x-visible flex-nowrap md:flex-wrap scrollbar-none h-auto md:h-9 p-1">
          <TabsTrigger value="list" className="gap-2 text-xs font-semibold px-4 shrink-0">
            <Table className="h-4 w-4" />
            Service Queue
          </TabsTrigger>
          <TabsTrigger value="cal" className="gap-2 text-xs font-semibold px-4 shrink-0">
            <CalIcon className="h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="map" className="gap-2 text-xs font-semibold px-4 shrink-0">
            <Map className="h-4 w-4" />
            Live Map
          </TabsTrigger>
          <TabsTrigger value="tech" className="gap-2 text-xs font-semibold px-4 shrink-0">
            <Users className="h-4 w-4" />
            Technician Board
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Service Queue (Listing + filters) */}
        <TabsContent value="list" className="mt-3 space-y-3">
          {/* Grid vs Table Filter Bar */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by SR#, customer, technician…"
                  className="h-10 rounded-full border-border/70 pl-9"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="h-10 w-full rounded-md sm:w-40 bg-background border-border flex-1 sm:flex-initial">
                    <SelectValue placeholder="All Priorities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value="Critical">Critical</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 w-full rounded-md sm:w-40 bg-background border-border flex-1 sm:flex-initial">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Assigned">Assigned</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-1 border rounded-lg p-0.5 bg-muted shrink-0 shadow-sm ml-auto sm:ml-0">
                  <Button
                    variant={viewType === "table" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 rounded-md"
                    onClick={() => setViewType("table")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewType === "cards" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 rounded-md"
                    onClick={() => setViewType("cards")}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Cards View Layout */}
          {viewType === "cards" ? (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {filteredCalls.map((s) => (
                <Card
                  key={s.id}
                  className="group border-border/70 shadow-[var(--shadow-elegant)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-glow)] bg-card"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-primary font-bold">{s.id}</span>
                          <StatusBadge tone={priorityTone(s.priority)}>{s.priority}</StatusBadge>
                        </div>
                        <CardTitle className="mt-1 truncate text-base font-bold">{s.customer}</CardTitle>
                      </div>
                      <StatusBadge tone={statusTone(s.status)}>{s.status}</StatusBadge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span>{s.type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground">{s.city}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground">{s.scheduled}</span>
                    </div>
                    <div className="flex items-center justify-between border-t pt-2.5 mt-1">
                      {s.tech !== "—" ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                              {s.tech
                                .split(" ")
                                .map((w: string) => w[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate text-sm font-medium">{s.tech}</span>
                        </div>
                      ) : (
                        <Button size="sm" variant="outline" className="h-7 text-xs border-border/70 hover:bg-muted">
                          <User className="h-3 w-3" />
                          Assign Tech
                        </Button>
                      )}
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7">
                          <Phone className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 text-xs cursor-pointer"
                          onClick={() => {
                            setSelectedCall(s);
                            setIsPopupOpen(true);
                          }}
                        >
                          Open SR
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            /* Table View Layout */
            <div className="overflow-x-auto rounded-xl border bg-card shadow-[var(--shadow-elegant)] border-border/70">
              <table className="w-full text-sm md:min-w-full min-w-[800px]">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">SR Number</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Service Type</th>
                    <th className="px-4 py-3">City / Hub</th>
                    <th className="px-4 py-3">Scheduled</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Technician</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCalls.map((s) => (
                    <tr key={s.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors align-middle">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary">{s.id}</td>
                      <td className="px-4 py-3.5 font-semibold text-foreground">{s.customer}</td>
                      <td className="px-4 py-3.5 text-foreground/80">{s.type}</td>
                      <td className="px-4 py-3.5 text-muted-foreground">{s.city}</td>
                      <td className="px-4 py-3.5 text-muted-foreground">{s.scheduled}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={priorityTone(s.priority)}>{s.priority}</StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        {s.tech !== "—" ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                                {s.tech
                                  .split(" ")
                                  .map((w: string) => w[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium">{s.tech}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <StatusBadge tone={statusTone(s.status)}>{s.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button size="icon" variant="ghost" className="h-7 w-7">
                            <Phone className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 text-xs cursor-pointer"
                            onClick={() => {
                              setSelectedCall(s);
                              setIsPopupOpen(true);
                            }}
                          >
                            Open
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredCalls.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground">
                        No active service calls matching filters found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Calendar View */}
        <TabsContent value="cal" className="mt-3">
          <Card className="border-border/70 bg-card">
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase text-muted-foreground mb-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d} className="p-2">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <div
                    key={d}
                    className="min-h-[96px] rounded-xl border bg-background p-2 text-left shadow-sm hover:border-primary/50 transition-colors"
                  >
                    <div className="text-xs font-black text-foreground/80">{d}</div>
                    {d % 4 === 0 && (
                      <div className="mt-1.5 truncate rounded-lg bg-info/10 border border-info/20 px-1.5 py-0.5 text-[9px] font-bold text-info">
                        3 calls
                      </div>
                    )}
                    {d % 5 === 0 && (
                      <div className="mt-1.5 truncate rounded-lg bg-warning/10 border border-warning/20 px-1.5 py-0.5 text-[9px] font-bold text-warning">
                        AMC Visit
                      </div>
                    )}
                    {d === 22 && (
                      <div className="mt-1.5 truncate rounded-lg bg-destructive/10 border border-destructive/20 px-1.5 py-0.5 text-[9px] font-bold text-destructive">
                        Critical
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Live Map View */}
        <TabsContent value="map" className="mt-3">
          <Card className="border-border/70 overflow-hidden bg-card">
            <div className="relative aspect-[16/7] w-full bg-[radial-gradient(circle_at_30%_40%,oklch(0.9_0.06_240)_0,transparent_50%),radial-gradient(circle_at_70%_60%,oklch(0.88_0.05_180)_0,transparent_50%)] bg-muted/20">
              <div className="absolute inset-0 opacity-35 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:32px_32px]" />
              {filteredCalls.slice(0, 6).map((s, i) => (
                <div
                  key={s.id}
                  className="absolute"
                  style={{ left: `${15 + i * 13}%`, top: `${25 + (i % 3) * 20}%` }}
                >
                  <div className="relative flex items-center">
                    <div
                      className={`h-9 w-9 rounded-full border-2 border-background shadow-lg grid place-items-center text-white text-xs font-bold shrink-0 animate-bounce ${s.priority === "Critical" ? "bg-destructive" : s.priority === "High" ? "bg-warning" : "bg-primary"}`}
                    >
                      <MapPin className="h-4.5 w-4.5" />
                    </div>
                    <div className="absolute left-10 whitespace-nowrap rounded-lg border bg-card px-2.5 py-1.5 text-[10px] font-bold shadow-md text-foreground">
                      {s.customer.slice(0, 18)} · <span className="text-primary">{s.tech}</span>
                    </div>
                  </div>
                </div>
              ))}
              <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card border-border/70 hover:bg-muted font-bold">+</Button>
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card border-border/70 hover:bg-muted font-bold">−</Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 4: Technician Board */}
        <TabsContent value="tech" className="mt-3">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              "Rahul Sharma",
              "Priya Nair",
              "Ahmed Khan",
              "Sneha Iyer",
              "Vikram Rao",
              "Anita Desai",
            ].map((techName) => {
              // Find calls allocated to this tech
              const techCalls = filteredCalls.filter(c => c.tech === techName);
              return (
                <Card key={techName} className="border-border/70 bg-card hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 border-b pb-3 mb-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-black uppercase">
                          {techName
                            .split(" ")
                            .map((w: string) => w[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-bold text-sm text-foreground">{techName}</div>
                        <div className="text-xs text-muted-foreground font-semibold">{techCalls.length} allocated calls</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {techCalls.length > 0 ? (
                        techCalls.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-lg border bg-background/50 p-2.5 text-xs hover:border-primary/45 hover:shadow-sm transition-all cursor-pointer"
                            onClick={() => {
                              setSelectedCall(c);
                              setIsPopupOpen(true);
                            }}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="font-mono text-primary font-bold">{c.id}</span>
                              <StatusBadge tone={priorityTone(c.priority)}>{c.priority}</StatusBadge>
                            </div>
                            <div className="font-bold text-foreground/80">{c.customer}</div>
                            <div className="text-muted-foreground mt-0.5 flex justify-between">
                              <span>{c.type}</span>
                              <span>{c.scheduled.split(" ")[0]}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-xs text-muted-foreground italic">
                          No scheduled calls today.
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
      {/* ── SERVICE DETAIL POPUP ── */}
      <Dialog open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
          {selectedCall && (() => {
            const customerRecord = customers.find(c => c.name === selectedCall.customer);
            const contactName = customerRecord?.contact || "Contact Person";
            const contactPhone = customerRecord?.phone || "+91 98450 12345";
            const statusPinColor: Record<string, string> = {
              "Completed": "#10b981",
              "In Progress": "#3b82f6",
              "Pending": "#6b7280",
              "Assigned": "#f59e0b"
            };
            const currentPinColor = statusPinColor[selectedCall.status] || "#6b7280";

            return (
              <>
                {/* Header with status color bar */}
                <div className="px-5 pt-5 pb-4" style={{ borderBottom: `3px solid ${currentPinColor}` }}>
                  <DialogHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <DialogTitle className="text-base font-bold text-foreground leading-snug">
                          {selectedCall.customer}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <MapPin className="h-3 w-3" />{selectedCall.city} • {selectedCall.id}
                        </DialogDescription>
                      </div>
                      <StatusBadge tone={statusTone(selectedCall.status)}>{selectedCall.status}</StatusBadge>
                    </div>
                  </DialogHeader>
                </div>

                <div className="px-5 py-4 space-y-4">
                  {/* Contact */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-foreground">{contactName}</div>
                      <div className="text-[11px] text-muted-foreground">{contactPhone}</div>
                    </div>
                    <Button size="sm" variant="outline" className="h-8 gap-1 text-xs font-bold text-green-600 border-green-200 hover:bg-green-50 cursor-pointer" onClick={() => toast.success(`Calling ${contactPhone}...`)}>
                      <Phone className="h-3.5 w-3.5" /> Call
                    </Button>
                  </div>

                  {/* Product & Service Details */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Product Interest</div><div className="text-xs font-semibold text-foreground mt-0.5">{customerRecord?.industry || "HVAC"}</div></div>
                    <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Service Type</div><div className="mt-0.5"><StatusBadge tone="info">{selectedCall.type}</StatusBadge></div></div>
                    <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Priority</div><div className="mt-0.5"><StatusBadge tone={priorityTone(selectedCall.priority)}>{selectedCall.priority}</StatusBadge></div></div>
                    <div><div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Scheduled</div><div className="text-xs font-semibold text-foreground mt-0.5">{selectedCall.scheduled}</div></div>
                  </div>

                  {/* Description */}
                  <div className="rounded-lg border border-border/60 p-3">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Description</div>
                    <div className="text-xs text-foreground mt-1">
                      Scheduled field service dispatch for {selectedCall.type} at customer site in {selectedCall.city}.
                    </div>
                  </div>

                  {/* Technician Display */}
                  {selectedCall.status === "Pending" ? (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-3">
                      <UserRound className="h-5 w-5 text-amber-600 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-amber-700 dark:text-amber-400">Technician Not Assigned</div>
                        <div className="text-[11px] text-amber-600/90 dark:text-amber-300">Assign a technician & select schedule parameters to confirm this service.</div>
                      </div>
                    </div>
                  ) : (
                    <div className={cn("rounded-lg border p-3", selectedCall.status === "In Progress" ? "border-primary/30 bg-primary/5" : "border-border/60")}>
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                        {selectedCall.status === "In Progress" ? "Technician Currently Working" : "Assigned Technician"}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                          {selectedCall.tech.split(" ").map((n: string) => n[0]).join("")}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-foreground">{selectedCall.tech}</div>
                          {selectedCall.status === "In Progress" && (
                            <div className="text-[10px] text-primary font-semibold flex items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                              Currently servicing — {selectedCall.type}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Completed Tag */}
                  {selectedCall.status === "Completed" && (
                    <div className="rounded-lg border border-success/30 bg-success/5 p-3 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-success">Service Completed</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">Completed as per schedule: {selectedCall.scheduled}</div>
                      </div>
                    </div>
                  )}

                  {/* Operations (Reschedule, Change Tech, Cancel) */}
                  {selectedCall.status !== "Completed" && selectedCall.status !== "Cancelled" && (
                    <div className="space-y-3 border-t pt-3 mt-1">
                      {/* Trigger Buttons Row */}
                      {!isRescheduling && !isChangingTech && !isCancelling && (
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                            onClick={() => {
                              setIsRescheduling(true);
                              setTempScheduleVal(selectedCall.scheduled);
                            }}
                          >
                            Reschedule
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                            onClick={() => {
                              setIsChangingTech(true);
                              setTempTechVal(selectedCall.tech !== "—" ? selectedCall.tech : "");
                            }}
                          >
                            Change Tech
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-destructive text-destructive hover:bg-destructive/10 cursor-pointer"
                            onClick={() => setIsCancelling(true)}
                          >
                            Cancel Call
                          </Button>
                        </div>
                      )}

                      {/* Rescheduling Form */}
                      {isRescheduling && (
                        <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Reschedule Date & Time</div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={tempScheduleVal}
                              onChange={(e) => setTempScheduleVal(e.target.value)}
                              placeholder="e.g. Tomorrow 10:30, 2026-08-10 14:00"
                              className="flex-1 rounded border border-border/70 bg-background px-2.5 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleSaveReschedule}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={() => setIsRescheduling(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Changing Tech Form */}
                      {isChangingTech && (
                        <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Assign / Reassign Technician</div>
                          <div className="flex gap-2">
                            <select
                              value={tempTechVal}
                              onChange={(e) => setTempTechVal(e.target.value)}
                              className="flex-1 rounded border border-border/70 bg-background px-2 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                              <option value="">— Unassign —</option>
                              <option value="Rahul Sharma">Rahul Sharma</option>
                              <option value="Priya Nair">Priya Nair</option>
                              <option value="Sneha Iyer">Sneha Iyer</option>
                              <option value="Ahmed Khan">Ahmed Khan</option>
                              <option value="Vikram Rao">Vikram Rao</option>
                              <option value="Anita Desai">Anita Desai</option>
                            </select>
                            <Button
                              size="sm"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleSaveTechChange}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={() => setIsChangingTech(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Cancelling Confirmation Form */}
                      {isCancelling && (
                        <div className="space-y-2 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                          <div className="text-xs font-bold text-destructive">Cancel Service Request?</div>
                          <div className="text-[11px] text-muted-foreground">Are you sure you want to cancel this service call? This action is permanent.</div>
                          <div className="flex gap-2 mt-1">
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-8 text-xs font-bold cursor-pointer"
                              onClick={handleConfirmCancellation}
                            >
                              Confirm Cancellation
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-bold cursor-pointer border-border"
                              onClick={() => setIsCancelling(false)}
                            >
                              Keep Active
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Status-based Actions */}
                  <div className="space-y-2 pt-1">
                    {/* Pending — Schedule for Service -> Full Page Navigation */}
                    {selectedCall.status === "Pending" && (
                      <Button
                        size="sm"
                        className="w-full h-9 gap-1.5 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                        onClick={() => {
                          setIsPopupOpen(false);
                          router.navigate({ to: "/services/new" });
                        }}
                      >
                        <CalendarClock className="h-3.5 w-3.5" /> Schedule for Service
                      </Button>
                    )}

                    {/* All non-pending — View Customer Profile */}
                    {selectedCall.status !== "Pending" && (
                      <Button
                        size="sm"
                        className="w-full h-9 gap-1.5 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm"
                        onClick={() => {
                          setIsPopupOpen(false);
                          router.navigate({ to: "/customers" });
                        }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> View Customer Profile
                      </Button>
                    )}
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
