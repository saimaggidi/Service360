import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useCallback } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { staffService } from "@/features/staff/services/staff.service";
import { ServiceCompletionClosureModal } from "./ServiceCompletionClosureModal";
import { CompletedServiceDetailsModal } from "./CompletedServiceDetailsModal";
import type {
  CustomerServiceRequest,
  ServiceRequestStatus,
  ServiceRequestPriority,
} from "@/types/customer-service-request.types";
import type { StaffOption } from "@/types/staff.types";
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
  Loader2,
  RefreshCw,
  AlertTriangle,
  UserCheck,
  CheckCircle2,
  CalendarDays,
  FileText,
  Copy,
  Receipt,
  Paperclip,
} from "lucide-react";

type StatusTone = "success" | "info" | "warning" | "destructive" | "muted" | "primary";

function statusTone(s: string): StatusTone {
  switch (s) {
    case "Completed":
      return "success";
    case "In Progress":
      return "primary";
    case "Assigned":
      return "info";
    case "Scheduled":
      return "info";
    case "Pending":
      return "warning";
    case "Cancelled":
      return "muted";
    default:
      return "muted";
  }
}

function priorityTone(p: string): StatusTone {
  switch (p) {
    case "Critical":
      return "destructive";
    case "High":
      return "warning";
    case "Medium":
      return "info";
    case "Low":
    default:
      return "muted";
  }
}

export function ServicesPage() {
  const router = useRouter();

  // Live Database States
  const [requests, setRequests] = useState<CustomerServiceRequest[]>([]);
  const [overview, setOverview] = useState<{
    activeCalls: number;
    inProgress: number;
    completed: number;
    slaBreachRisk: number;
  } | null>(null);
  const [fieldAgents, setFieldAgents] = useState<StaffOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [viewType, setViewType] = useState<"cards" | "table">("cards");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Quick Assign Technician Modal States
  const [assignModalRequest, setAssignModalRequest] = useState<CustomerServiceRequest | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<string>("");
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // View / Lifecycle Detail Modal States
  const [detailRequest, setDetailRequest] = useState<CustomerServiceRequest | null>(null);
  const [closureModalRequest, setClosureModalRequest] = useState<CustomerServiceRequest | null>(null);
  const [isStatusUpdating, setIsStatusUpdating] = useState<boolean>(false);
  const [completionNotes, setCompletionNotes] = useState<string>("");
  const [cancellationReason, setCancellationReason] = useState<string>("");
  const [showCancelPrompt, setShowCancelPrompt] = useState<boolean>(false);
  const [showCompletePrompt, setShowCompletePrompt] = useState<boolean>(false);

  // ─────────────────────────────────────────────────────────────
  // Load Live Data from Database via Services
  // ─────────────────────────────────────────────────────────────
  const loadData = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    try {
      const [reqsRes, agentsRes, overviewRes] = await Promise.allSettled([
        customerServiceRequestService.list({ limit: 100 }),
        staffService.getFieldAgents(),
        customerServiceRequestService.getManagementOverview(),
      ]);

      if (reqsRes.status === "fulfilled" && reqsRes.value?.items) {
        setRequests(reqsRes.value.items);
      } else if (reqsRes.status === "rejected") {
        throw reqsRes.reason;
      }

      if (agentsRes.status === "fulfilled" && Array.isArray(agentsRes.value)) {
        setFieldAgents(agentsRes.value);
      }

      if (overviewRes.status === "fulfilled") {
        setOverview(overviewRes.value);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      toast.error("Failed to load service management data: " + msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ─────────────────────────────────────────────────────────────
  // Filter Logic against live database records
  // ─────────────────────────────────────────────────────────────
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        r.requestNumber.toLowerCase().includes(q) ||
        (r.customerName && r.customerName.toLowerCase().includes(q)) ||
        r.serviceCategory.toLowerCase().includes(q) ||
        r.serviceType.toLowerCase().includes(q) ||
        (r.serviceLocation && r.serviceLocation.toLowerCase().includes(q)) ||
        (r.technicianName && r.technicianName.toLowerCase().includes(q)) ||
        (r.productName && r.productName.toLowerCase().includes(q));

      const matchPriority = priorityFilter === "all" || r.priority === priorityFilter;
      const matchStatus = statusFilter === "all" || r.status === statusFilter;

      return matchSearch && matchPriority && matchStatus;
    });
  }, [requests, searchQuery, priorityFilter, statusFilter]);

  // ─────────────────────────────────────────────────────────────
  // Real-Time KPI Calculations (from GET /api/customer-service-requests/management-overview)
  // ─────────────────────────────────────────────────────────────
  const activeCount = overview?.activeCalls ?? requests.filter((r) => r.status !== "Completed" && r.status !== "Cancelled").length;

  const pendingCount = useMemo(() => {
    return requests.filter(
      (r) => r.status === "Scheduled" || !r.technicianId || r.technicianName === "Unassigned"
    ).length;
  }, [requests]);

  const inProgressCount = overview?.inProgress ?? requests.filter((r) => r.status === "In Progress").length;

  const completedCount = overview?.completed ?? requests.filter((r) => r.status === "Completed").length;

  const slaBreachCount = overview?.slaBreachRisk ?? requests.filter((r) => r.priority === "Critical" && r.status !== "Completed").length;

  // ─────────────────────────────────────────────────────────────
  // Quick Assign Field Technician Handler
  // ─────────────────────────────────────────────────────────────
  const handleOpenAssignModal = (req: CustomerServiceRequest) => {
    setAssignModalRequest(req);
    setSelectedTechId(req.technicianId || "");
  };

  const handleConfirmAssign = async () => {
    if (!assignModalRequest) return;
    if (!selectedTechId) {
      toast.error("Please select a field technician to assign.");
      return;
    }

    const matchedAgent = fieldAgents.find((ag) => ag.id === selectedTechId);
    if (!matchedAgent) {
      toast.error("Selected technician profile not found.");
      return;
    }

    setIsAssigning(true);
    try {
      const res = await customerServiceRequestService.assignTechnician(
        assignModalRequest.serviceRequestId,
        {
          technicianId: matchedAgent.id,
          technicianName: matchedAgent.name,
        }
      );

      if (res) {
        toast.success(`Assigned ${matchedAgent.name} to ${assignModalRequest.requestNumber}.`);
        setAssignModalRequest(null);
        void loadData(true);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to assign technician: " + msg);
    } finally {
      setIsAssigning(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // Lifecycle Status Transition Handler
  // ─────────────────────────────────────────────────────────────
  const handleUpdateStatus = async (
    targetReq: CustomerServiceRequest,
    nextStatus: ServiceRequestStatus,
    notesObj?: { completionNotes?: string; cancellationReason?: string }
  ) => {
    setIsStatusUpdating(true);
    try {
      const res = await customerServiceRequestService.updateStatus(targetReq.serviceRequestId, {
        status: nextStatus,
        completedDate: nextStatus === "Completed" ? new Date().toISOString() : undefined,
        startedDate: nextStatus === "In Progress" ? new Date().toISOString() : undefined,
        completionNotes: notesObj?.completionNotes,
        cancellationReason: notesObj?.cancellationReason,
      });

      if (res) {
        toast.success(`Service call ${targetReq.requestNumber} transitioned to ${nextStatus}.`);
        setShowCancelPrompt(false);
        setShowCompletePrompt(false);
        setCompletionNotes("");
        setCancellationReason("");
        setDetailRequest(null);
        void loadData(true);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to update status: " + msg);
    } finally {
      setIsStatusUpdating(false);
    }
  };

  const handleCopy = (text: string, label: string) => {
    if (!text) return;
    void navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard.`);
  };

  // Group unassigned calls for Technician Board
  const unassignedRequests = useMemo(() => {
    return filteredRequests.filter(
      (r) => !r.technicianId || !r.technicianName || r.technicianName === "Unassigned" || r.technicianName === "—"
    );
  }, [filteredRequests]);

  return (
    <AppShell
      title="Service Management"
      subtitle="Field service queue, dispatch and completion tracking"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData(true)}
            disabled={isRefreshing || isLoading}
            className="cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => router.navigate({ to: "/services/new" })}
            className="cursor-pointer"
          >
            <Plus className="h-4 w-4 mr-1" />
            Schedule Service
          </Button>
        </div>
      }
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Active Calls"
          value={isLoading ? "…" : String(activeCount)}
          hint={`${pendingCount} pending assignment`}
          icon={Wrench}
          tone="primary"
        />
        <StatCard
          label="In Progress"
          value={isLoading ? "…" : String(inProgressCount)}
          hint="Technicians on-site"
          icon={Clock}
          tone="info"
        />
        <StatCard
          label="Completed"
          value={isLoading ? "…" : String(completedCount)}
          hint="Successful visits"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          label="SLA Breach Risk"
          value={isLoading ? "…" : String(slaBreachCount)}
          hint="Critical attention"
          icon={AlertCircle}
          tone="destructive"
        />
      </div>

      <Tabs defaultValue="list" className="mt-4">
        <TabsList className="bg-muted/30 border border-border/60">
          <TabsTrigger value="list" className="gap-2 text-xs font-semibold px-4 cursor-pointer">
            <Table className="h-4 w-4" />
            Service Queue
          </TabsTrigger>
          <TabsTrigger value="cal" className="gap-2 text-xs font-semibold px-4 cursor-pointer">
            <CalIcon className="h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="map" className="gap-2 text-xs font-semibold px-4 cursor-pointer">
            <Map className="h-4 w-4" />
            Live Map
          </TabsTrigger>
          <TabsTrigger value="tech" className="gap-2 text-xs font-semibold px-4 cursor-pointer">
            <Users className="h-4 w-4" />
            Technician Board
          </TabsTrigger>
        </TabsList>

        {/* ─────────────────────────────────────────────────────────────
            Tab 1: Service Queue (Cards vs Table)
        ───────────────────────────────────────────────────────────── */}
        <TabsContent value="list" className="mt-3 space-y-3">
          {/* Filter Bar */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by SR#, customer, technician, equipment…"
                  className="h-10 rounded-full border-border/70 pl-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="h-10 w-full rounded-md sm:w-36 bg-background border-border text-xs">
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
                  <SelectTrigger className="h-10 w-full rounded-md sm:w-36 bg-background border-border text-xs">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="Scheduled">Scheduled</SelectItem>
                    <SelectItem value="Assigned">Assigned</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-1 border rounded-lg p-0.5 bg-muted shrink-0 shadow-sm">
                  <Button
                    variant={viewType === "cards" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 rounded-md cursor-pointer"
                    onClick={() => setViewType("cards")}
                    title="Cards View"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewType === "table" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8 rounded-md cursor-pointer"
                    onClick={() => setViewType("table")}
                    title="Table View"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Loading UI */}
          {isLoading && (
            <div className="py-16 text-center rounded-xl border border-border/70 bg-card">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="text-sm font-semibold text-foreground mt-3">Loading live service queue…</p>
              <p className="text-xs text-muted-foreground mt-1">Connecting to customer service database</p>
            </div>
          )}

          {/* Error UI */}
          {!isLoading && error && (
            <div className="p-6 text-center rounded-xl border border-destructive/30 bg-destructive/5 space-y-3">
              <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
              <p className="text-sm font-bold text-destructive">Failed to load service requests</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">{error}</p>
              <Button size="sm" variant="outline" onClick={() => void loadData()}>
                Try Again
              </Button>
            </div>
          )}

          {/* Empty UI (Database has 0 records) */}
          {!isLoading && !error && requests.length === 0 && (
            <div className="p-12 text-center rounded-xl border border-border/70 bg-card space-y-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <Wrench className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-foreground text-base">No Service Requests Found</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  No service calls have been booked yet. Schedule your first on-demand or AMC service request to populate the dispatch queue.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => router.navigate({ to: "/services/new" })}
                className="cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-1" />
                Schedule First Service
              </Button>
            </div>
          )}

          {/* Filter Returned 0 records */}
          {!isLoading && !error && requests.length > 0 && filteredRequests.length === 0 && (
            <div className="p-8 text-center rounded-xl border border-border/70 bg-card text-muted-foreground text-sm">
              No active service calls matching filters found.
            </div>
          )}

          {/* Cards View Layout */}
          {!isLoading && !error && filteredRequests.length > 0 && viewType === "cards" && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {filteredRequests.map((s) => (
                <Card
                  key={s.serviceRequestId}
                  className="group border-border/70 shadow-[var(--shadow-elegant)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-glow)] bg-card"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-primary font-bold">{s.requestNumber}</span>
                          <StatusBadge tone={priorityTone(s.priority)}>{s.priority}</StatusBadge>
                        </div>
                        <CardTitle className="mt-1 truncate text-base font-bold text-foreground flex items-center gap-1.5">
                          <span className="truncate">{s.customerName || "Customer"}</span>
                          {s.customerType === "Guest" && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200 shrink-0">
                              ⚡ Guest
                            </span>
                          )}
                        </CardTitle>
                      </div>
                      <StatusBadge tone={statusTone(s.status)}>{s.status}</StatusBadge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-foreground/90">
                      <Wrench className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="truncate">
                        {s.serviceCategory}
                        {s.productName ? ` • ${s.productName}` : ""}
                        <span className="text-muted-foreground text-xs ml-1">({s.serviceType})</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground truncate">{s.serviceLocation || "Main Location"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground">
                        {s.scheduledDate} {s.timeSlot ? `• ${s.timeSlot}` : ""}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t pt-2.5 mt-2">
                      {s.technicianName && s.technicianName !== "Unassigned" && s.technicianName !== "—" ? (
                        <div
                          className="flex items-center gap-2 min-w-0 cursor-pointer group-hover:text-primary transition-colors"
                          onClick={() => handleOpenAssignModal(s)}
                          title="Click to reassign technician"
                        >
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                              {s.technicianName
                                .split(" ")
                                .map((w) => w[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate text-xs font-semibold">{s.technicianName}</span>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenAssignModal(s)}
                          className="h-7 text-xs border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-700 dark:text-amber-300 cursor-pointer"
                        >
                          <User className="h-3 w-3 mr-1" />
                          Assign Tech
                        </Button>
                      )}

                      <div className="flex items-center gap-1">
                        {s.customerPhone && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 cursor-pointer"
                            onClick={() => handleCopy(s.customerPhone || "", "Phone number")}
                            title={`Call / Copy: ${s.customerPhone}`}
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 text-xs font-semibold cursor-pointer"
                          onClick={() => setDetailRequest(s)}
                        >
                          Open SR
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Table View Layout */}
          {!isLoading && !error && filteredRequests.length > 0 && viewType === "table" && (
            <div className="overflow-x-auto rounded-xl border bg-card shadow-[var(--shadow-elegant)] border-border/70">
              <table className="w-full text-sm">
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
                  {filteredRequests.map((s) => (
                    <tr
                      key={s.serviceRequestId}
                      className="border-b last:border-0 hover:bg-muted/20 transition-colors align-middle"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary">
                        {s.requestNumber}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        <div className="flex items-center gap-1.5">
                          <span>{s.customerName || "Customer"}</span>
                          {s.customerType === "Guest" && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200 shrink-0">
                              ⚡ Guest
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-foreground/80">
                        {s.serviceCategory}
                        <span className="text-muted-foreground text-xs ml-1">({s.serviceType})</span>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground text-xs">
                        {s.serviceLocation || "Main Location"}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground text-xs whitespace-nowrap">
                        {s.scheduledDate} {s.timeSlot ? `• ${s.timeSlot}` : ""}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={priorityTone(s.priority)}>{s.priority}</StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        {s.technicianName && s.technicianName !== "Unassigned" && s.technicianName !== "—" ? (
                          <div
                            className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                            onClick={() => handleOpenAssignModal(s)}
                            title="Click to reassign"
                          >
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                                {s.technicianName
                                  .split(" ")
                                  .map((w) => w[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium">{s.technicianName}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenAssignModal(s)}
                            className="text-xs text-amber-700 dark:text-amber-400 font-semibold underline underline-offset-2 hover:text-amber-800 cursor-pointer"
                          >
                            Assign Tech
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <StatusBadge tone={statusTone(s.status)}>{s.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex justify-end items-center gap-1.5">
                          {s.customerPhone && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 cursor-pointer"
                              onClick={() => handleCopy(s.customerPhone || "", "Phone number")}
                              title={`Copy ${s.customerPhone}`}
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs font-semibold cursor-pointer"
                            onClick={() => setDetailRequest(s)}
                          >
                            Open
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* ─────────────────────────────────────────────────────────────
            Tab 2: Calendar View (Aggregated from live requests)
        ───────────────────────────────────────────────────────────── */}
        <TabsContent value="cal" className="mt-3">
          <Card className="border-border/70 bg-card">
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase text-muted-foreground mb-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d} className="p-2">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => {
                  const dayStr = d < 10 ? `0${d}` : `${d}`;
                  const callsOnDay = requests.filter((r) => r.scheduledDate && r.scheduledDate.endsWith(dayStr));
                  const criticalCalls = callsOnDay.filter((r) => r.priority === "Critical");

                  return (
                    <div
                      key={d}
                      className="min-h-[96px] rounded-xl border bg-background p-2 text-left shadow-sm hover:border-primary/50 transition-colors"
                    >
                      <div className="text-xs font-black text-foreground/80">{d}</div>
                      {callsOnDay.length > 0 && (
                        <div className="mt-1.5 truncate rounded-lg bg-info/10 border border-info/20 px-1.5 py-0.5 text-[9px] font-bold text-info">
                          {callsOnDay.length} call{callsOnDay.length > 1 ? "s" : ""}
                        </div>
                      )}
                      {criticalCalls.length > 0 && (
                        <div className="mt-1 truncate rounded-lg bg-destructive/10 border border-destructive/20 px-1.5 py-0.5 text-[9px] font-bold text-destructive">
                          {criticalCalls.length} Critical
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─────────────────────────────────────────────────────────────
            Tab 3: Live Map View
        ───────────────────────────────────────────────────────────── */}
        <TabsContent value="map" className="mt-3">
          <Card className="border-border/70 overflow-hidden bg-card">
            <div className="relative aspect-[16/7] w-full bg-[radial-gradient(circle_at_30%_40%,oklch(0.9_0.06_240)_0,transparent_50%),radial-gradient(circle_at_70%_60%,oklch(0.88_0.05_180)_0,transparent_50%)] bg-muted/20">
              <div className="absolute inset-0 opacity-35 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:32px_32px]" />
              {filteredRequests.slice(0, 8).map((s, i) => (
                <div
                  key={s.serviceRequestId}
                  className="absolute cursor-pointer"
                  style={{ left: `${12 + (i % 6) * 14}%`, top: `${20 + (i % 3) * 25}%` }}
                  onClick={() => setDetailRequest(s)}
                >
                  <div className="relative flex items-center group">
                    <div
                      className={`h-9 w-9 rounded-full border-2 border-background shadow-lg grid place-items-center text-white text-xs font-bold shrink-0 animate-bounce ${
                        s.priority === "Critical"
                          ? "bg-destructive"
                          : s.priority === "High"
                          ? "bg-amber-600"
                          : "bg-primary"
                      }`}
                    >
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="absolute left-10 whitespace-nowrap rounded-lg border bg-card px-2.5 py-1.5 text-[10px] font-bold shadow-md text-foreground group-hover:scale-105 transition-transform">
                      {s.customerName?.slice(0, 18) || "Customer"} •{" "}
                      <span className="text-primary">{s.technicianName || "Unassigned"}</span>
                    </div>
                  </div>
                </div>
              ))}
              <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card border-border/70 hover:bg-muted font-bold">
                  +
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card border-border/70 hover:bg-muted font-bold">
                  −
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* ─────────────────────────────────────────────────────────────
            Tab 4: Technician Board (Live Field Agents + Allocated Live Requests)
        ───────────────────────────────────────────────────────────── */}
        <TabsContent value="tech" className="mt-3">
          {isLoading ? (
            <div className="py-16 text-center rounded-xl border border-border/70 bg-card">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="text-sm font-semibold text-foreground mt-3">Loading field technician board…</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* Card 0: Unassigned Dispatch Queue */}
              {unassignedRequests.length > 0 && (
                <Card className="border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between border-b border-amber-200 dark:border-amber-900 pb-3 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 grid place-items-center font-bold">
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-foreground">Unassigned Queue</div>
                          <div className="text-xs text-amber-700 dark:text-amber-400 font-semibold">
                            Awaiting Dispatch
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300 font-bold">
                        {unassignedRequests.length} calls
                      </Badge>
                    </div>

                    <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                      {unassignedRequests.map((c) => (
                        <div
                          key={c.serviceRequestId}
                          className="rounded-lg border border-amber-200 dark:border-amber-900 bg-card p-2.5 text-xs shadow-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-primary font-bold">{c.requestNumber}</span>
                            <StatusBadge tone={priorityTone(c.priority)}>{c.priority}</StatusBadge>
                          </div>
                          <div className="font-bold text-foreground truncate">{c.customerName || "Customer"}</div>
                          <div className="text-muted-foreground flex justify-between text-[11px]">
                            <span className="truncate">{c.serviceCategory}</span>
                            <span>{c.scheduledDate}</span>
                          </div>
                          <Button
                            size="sm"
                            className="w-full h-7 text-xs font-semibold cursor-pointer mt-1"
                            onClick={() => handleOpenAssignModal(c)}
                          >
                            <UserCheck className="h-3 w-3 mr-1" />
                            Dispatch To Agent
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Dynamic Field Agent Cards */}
              {fieldAgents.map((agent) => {
                const agentRequests = filteredRequests.filter(
                  (c) => c.technicianId === agent.id || c.technicianName === agent.name
                );

                return (
                  <Card
                    key={agent.id}
                    className="border-border/70 bg-card hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 border-b pb-3 mb-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-black uppercase">
                            {agent.name
                              .split(" ")
                              .map((w) => w[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold text-sm text-foreground">{agent.name}</div>
                          <div className="text-xs text-muted-foreground font-semibold flex items-center justify-between">
                            <span>{agent.code || "Field Agent"}</span>
                            <Badge variant="secondary" className="text-[10px] font-bold px-1.5 py-0">
                              {agentRequests.length} active calls
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                        {agentRequests.length > 0 ? (
                          agentRequests.map((c) => (
                            <div
                              key={c.serviceRequestId}
                              className="rounded-lg border bg-background/60 p-2.5 text-xs hover:border-primary/45 transition-colors cursor-pointer"
                              onClick={() => setDetailRequest(c)}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span className="font-mono text-primary font-bold">{c.requestNumber}</span>
                                <div className="flex items-center gap-1">
                                  <StatusBadge tone={statusTone(c.status)}>{c.status}</StatusBadge>
                                  <StatusBadge tone={priorityTone(c.priority)}>{c.priority}</StatusBadge>
                                </div>
                              </div>
                              <div className="font-bold text-foreground truncate">{c.customerName || "Customer"}</div>
                              <div className="text-muted-foreground mt-0.5 flex justify-between text-[11px]">
                                <span className="truncate">{c.serviceCategory}</span>
                                <span>{c.scheduledDate} {c.timeSlot ? `• ${c.timeSlot}` : ""}</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8 text-xs text-muted-foreground italic">
                            No scheduled calls currently dispatched to this technician.
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {fieldAgents.length === 0 && (
                <div className="col-span-full py-12 text-center text-muted-foreground text-sm">
                  No active field agents registered. Go to Staff Management to create Field Agents.
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ─────────────────────────────────────────────────────────────
          Modal 1: Quick Assign Field Technician Dialog
      ───────────────────────────────────────────────────────────── */}
      <Dialog
        open={Boolean(assignModalRequest)}
        onOpenChange={(open) => {
          if (!open) {
            setAssignModalRequest(null);
            setSelectedTechId("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Field Technician</DialogTitle>
            <DialogDescription>
              Allocate an active field engineer for service booking{" "}
              <strong className="text-foreground">{assignModalRequest?.requestNumber}</strong> (
              {assignModalRequest?.customerName || "Customer"}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="rounded-md border p-3 bg-muted/20 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service Type:</span>
                <span className="font-semibold text-foreground">
                  {assignModalRequest?.serviceCategory} ({assignModalRequest?.serviceType})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Scheduled Date:</span>
                <span className="font-semibold text-foreground">
                  {assignModalRequest?.scheduledDate} {assignModalRequest?.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Location:</span>
                <span className="font-semibold text-foreground truncate max-w-[240px]">
                  {assignModalRequest?.serviceLocation || "Main Customer Location"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Select Field Technician *</Label>
              <Select value={selectedTechId} onValueChange={setSelectedTechId}>
                <SelectTrigger className="h-10 text-xs bg-background">
                  <SelectValue placeholder="Choose Field Technician" />
                </SelectTrigger>
                <SelectContent>
                  {fieldAgents.map((ag) => (
                    <SelectItem key={ag.id} value={ag.id}>
                      {ag.name} {ag.code ? `(${ag.code})` : ""}
                    </SelectItem>
                  ))}
                  {fieldAgents.length === 0 && (
                    <SelectItem value="none" disabled>
                      No active field technicians found
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setAssignModalRequest(null);
                setSelectedTechId("");
              }}
              disabled={isAssigning}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleConfirmAssign()}
              disabled={!selectedTechId || isAssigning}
              className="cursor-pointer"
            >
              {isAssigning && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
              Confirm Assignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          Modal 2: Service Request Details & Lifecycle Dialog
      ───────────────────────────────────────────────────────────── */}
      <Dialog
        open={Boolean(detailRequest && detailRequest.status !== "Completed")}
        onOpenChange={(open) => {
          if (!open) {
            setDetailRequest(null);
            setShowCancelPrompt(false);
            setShowCompletePrompt(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <div className="flex items-center justify-between pr-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-primary">
                    {detailRequest?.requestNumber}
                  </span>
                  <StatusBadge tone={priorityTone(detailRequest?.priority || "Medium")}>
                    {detailRequest?.priority}
                  </StatusBadge>
                  <StatusBadge tone={statusTone(detailRequest?.status || "Scheduled")}>
                    {detailRequest?.status}
                  </StatusBadge>
                </div>
                <DialogTitle className="text-base font-bold text-foreground pt-1 flex items-center gap-2">
                  <span>{detailRequest?.customerName || "Customer Details"}</span>
                  {detailRequest?.customerType === "Guest" && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200">
                      ⚡ Guest Customer
                    </span>
                  )}
                </DialogTitle>
              </div>
            </div>
          </DialogHeader>

          {detailRequest && (
            <div className="space-y-4 py-2 text-xs">
              {/* Section 1: Customer & Equipment Info */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Contact Phone
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5 font-semibold text-foreground">
                    <span>{detailRequest.customerPhone || "Not provided"}</span>
                    {detailRequest.customerPhone && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-5 w-5"
                        onClick={() => handleCopy(detailRequest.customerPhone || "", "Phone number")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Service Type
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block">
                    {detailRequest.serviceCategory} ({detailRequest.serviceType})
                  </span>
                </div>

                <div className="col-span-2">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Service Location
                  </span>
                  <span className="font-medium text-foreground mt-0.5 block">
                    {detailRequest.serviceLocation || "Main Customer Site"}
                  </span>
                </div>

                {detailRequest.productName && (
                  <div className="col-span-2">
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                      Customer Asset / Equipment
                    </span>
                    <span className="font-semibold text-foreground mt-0.5 block">
                      {detailRequest.productName}
                      {detailRequest.serialNumber ? ` (S/N: ${detailRequest.serialNumber})` : ""}
                    </span>
                  </div>
                )}
              </div>

              {/* Section 2: Booking Schedule & Dispatch */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Scheduled Slot
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block">
                    {detailRequest.scheduledDate} {detailRequest.timeSlot ? `• ${detailRequest.timeSlot}` : ""}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Assigned Field Technician
                  </span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="font-semibold text-foreground">
                      {detailRequest.technicianName || "Unassigned"}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 text-[11px] px-2"
                      onClick={() => {
                        const target = detailRequest;
                        setDetailRequest(null);
                        handleOpenAssignModal(target);
                      }}
                    >
                      Reassign
                    </Button>
                  </div>
                </div>
              </div>

              {/* Section 3: Remarks / Complaint Notes */}
              {detailRequest.complaintRemarks && (
                <div className="space-y-1">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">
                    Customer Problem Description / Remarks
                  </Label>
                  <p className="p-2.5 rounded-lg border bg-background text-foreground/90 font-medium">
                    {detailRequest.complaintRemarks}
                  </p>
                </div>
              )}

              {/* Section 4: Office Closure & Billing Details */}
              {(detailRequest.manualBillNumber || (detailRequest.totalCharges !== undefined && detailRequest.totalCharges !== null)) && (
                <div className="p-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Receipt className="h-3.5 w-3.5" />
                      Invoice & Office Settlement Record
                    </span>
                    {detailRequest.billScanUrl && (
                      <a
                        href={detailRequest.billScanUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-primary underline flex items-center gap-1 hover:text-primary/80"
                      >
                        <Paperclip className="h-3 w-3" />
                        View Attached Bill Scan
                      </a>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                    <div className="bg-background/80 p-2 rounded border">
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold">Manual Bill</span>
                      <span className="font-mono font-bold text-foreground">{detailRequest.manualBillNumber || "—"}</span>
                      {detailRequest.billDate && <span className="block text-[10px] text-muted-foreground">{detailRequest.billDate}</span>}
                    </div>
                    <div className="bg-background/80 p-2 rounded border">
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Bill</span>
                      <span className="font-bold text-foreground">₹{(Number(detailRequest.totalCharges) || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div className="bg-background/80 p-2 rounded border">
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold">Paid by Customer</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">₹{(Number(detailRequest.customerPaidAmount) || 0).toLocaleString("en-IN")}</span>
                      <span className="block text-[10px] text-muted-foreground">{detailRequest.paymentMode || "Cash"}</span>
                    </div>
                    <div className="bg-background/80 p-2 rounded border">
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold">Customer Due</span>
                      <span className={`font-bold ${(Number(detailRequest.customerBalanceDue) || 0) > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>
                        ₹{(Number(detailRequest.customerBalanceDue) || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                  {detailRequest.paymentMode === "Cash" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="bg-background/80 p-2 rounded border">
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold">Tech Cash Handover</span>
                        <span className="font-bold text-foreground">₹{(Number(detailRequest.cashHandedOver) || 0).toLocaleString("en-IN")}</span>
                      </div>
                      <div className="bg-background/80 p-2 rounded border">
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold">Office Verified Cash</span>
                        <span className="font-bold text-foreground">₹{(Number(detailRequest.officeVerifiedCash) || 0).toLocaleString("en-IN")}</span>
                      </div>
                      {detailRequest.cashShortfall != null && Number(detailRequest.cashShortfall) > 0 && (
                        <div className="bg-amber-500/10 border border-amber-500/20 p-2 rounded col-span-2 sm:col-span-1">
                          <span className="text-amber-800 dark:text-amber-300 block text-[10px] uppercase font-bold">Shortfall</span>
                          <span className="font-bold text-destructive font-mono">₹{Number(detailRequest.cashShortfall).toLocaleString("en-IN")}</span>
                          <span className="block text-[10px] text-muted-foreground truncate">{detailRequest.shortfallReason || "Unspecified"}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Section 5: Office Closure / Resolution Audit */}
              {detailRequest.completionNotes && (
                <div className="space-y-1">
                  <Label className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Completion & Office Closure Audit Details
                  </Label>
                  <div className="p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 text-foreground font-mono text-[11px] whitespace-pre-wrap">
                    {detailRequest.completionNotes}
                  </div>
                </div>
              )}

              {/* Action Prompts: Cancellation & Completion Notes */}
              {showCancelPrompt && (
                <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 space-y-2">
                  <Label className="text-xs font-bold text-destructive">Cancellation Reason *</Label>
                  <Input
                    placeholder="Enter reason for cancelling this call…"
                    value={cancellationReason}
                    onChange={(e) => setCancellationReason(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <div className="flex justify-end gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => setShowCancelPrompt(false)}>
                      Back
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={!cancellationReason.trim() || isStatusUpdating}
                      onClick={() =>
                        void handleUpdateStatus(detailRequest, "Cancelled", { cancellationReason })
                      }
                    >
                      {isStatusUpdating ? "Cancelling…" : "Confirm Cancellation"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex flex-col sm:flex-row sm:justify-between items-center gap-2 pt-2 border-t">
            <div className="flex gap-1.5 w-full sm:w-auto">
              {detailRequest && detailRequest.status !== "Cancelled" && detailRequest.status !== "Completed" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive border-destructive/40 hover:bg-destructive/10 text-xs cursor-pointer"
                  onClick={() => setShowCancelPrompt(true)}
                  disabled={showCancelPrompt}
                >
                  Cancel Call
                </Button>
              )}
            </div>

            <div className="flex gap-2 w-full sm:w-auto justify-end">
              {detailRequest && detailRequest.status !== "In Progress" && detailRequest.status !== "Completed" && detailRequest.status !== "Cancelled" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-primary border-primary/30 text-xs cursor-pointer"
                  onClick={() => void handleUpdateStatus(detailRequest, "In Progress")}
                  disabled={isStatusUpdating || showCancelPrompt}
                >
                  Start Service (In Progress)
                </Button>
              )}

              {detailRequest && detailRequest.status !== "Completed" && detailRequest.status !== "Cancelled" && (
                <Button
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  onClick={() => {
                    const target = detailRequest;
                    setDetailRequest(null);
                    setClosureModalRequest(target);
                  }}
                  disabled={isStatusUpdating || showCancelPrompt}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                  Mark Completed
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setDetailRequest(null)}
                className="text-xs cursor-pointer"
              >
                Close
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          Modal 3: Service Completion & Office Closure Modal
      ───────────────────────────────────────────────────────────── */}
      <ServiceCompletionClosureModal
        open={Boolean(closureModalRequest)}
        onOpenChange={(open) => {
          if (!open) setClosureModalRequest(null);
        }}
        serviceRequest={closureModalRequest}
        onSuccess={() => {
          setClosureModalRequest(null);
          void loadData(true);
        }}
      />

      {/* ─────────────────────────────────────────────────────────────
          Modal 4: Completed Service Call Details & Invoice Modal
      ───────────────────────────────────────────────────────────── */}
      <CompletedServiceDetailsModal
        open={Boolean(detailRequest && detailRequest.status === "Completed")}
        onOpenChange={(open) => {
          if (!open) setDetailRequest(null);
        }}
        serviceRequest={detailRequest?.status === "Completed" ? detailRequest : null}
        onViewCustomerProfile={(customerId) => {
          setDetailRequest(null);
          router.navigate({ to: `/customers/${customerId}` });
        }}
        onInvoiceGenerated={() => {
          void loadData(true);
        }}
      />
    </AppShell>
  );
}
