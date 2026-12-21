import { useRouter, useRouterState } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { ActiveFilterChips, getSortChipLabel } from "@/components/shared";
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
import { getActiveUser } from "@/lib/permissions";
import { ServiceCompletionClosureModal } from "./ServiceCompletionClosureModal";
import { CompletedServiceDetailsModal } from "./CompletedServiceDetailsModal";
import { useServiceWorkQueue } from "../hooks/useServiceWorkQueue";
import { serviceWorkQueueService } from "../services/service-work-queue.service";
import { canSettleOrReopenRole } from "../utils/work-queue";
import { WorkQueueSummaryCards } from "./work-queue/WorkQueueSummaryCards";
import { WorkQueueTabs } from "./work-queue/WorkQueueTabs";
import { WorkQueueFilterBar } from "./work-queue/WorkQueueFilterBar";
import { WorkQueueListView } from "./work-queue/WorkQueueListView";
import { WorkQueueCardsView } from "./work-queue/WorkQueueCardsView";
import {
  WorkQueueAssignModal,
  WorkQueueRescheduleModal,
} from "./work-queue/WorkQueueActionModals";
import { OfficeApprovalModal } from "./work-queue/OfficeApprovalModal";
import type { WorkQueueItemDto } from "@/types/service-work-queue.types";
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
      return "success";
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
  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [searchQuery, setSearchQuery] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("search") ?? "" : "",
  );
  useEffect(() => {
    const s = new URLSearchParams(routerSearchStr).get("search");
    if (s !== null) setSearchQuery(s);
  }, [routerSearchStr]);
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

  // Work-Queue State & Modals
  const wq = useServiceWorkQueue();
  const activeUser = getActiveUser();
  const canSettleOrReopen = canSettleOrReopenRole(activeUser?.role);
  const [approvalTarget, setApprovalTarget] = useState<WorkQueueItemDto | null>(null);
  const [wqAssignState, setWqAssignState] = useState<{
    open: boolean;
    ids: string[];
    mode: "assign" | "reassign";
  }>({ open: false, ids: [], mode: "assign" });
  const [wqRescheduleIds, setWqRescheduleIds] = useState<string[]>([]);

  const handleOpenWorkQueueSr = async (item: WorkQueueItemDto) => {
    const cached = requests.find((r) => r.serviceRequestId === item.id);
    if (cached) {
      setDetailRequest(cached);
      return;
    }
    try {
      const fresh = await customerServiceRequestService.getById(item.id);
      setDetailRequest(fresh);
    } catch {
      toast.error(`Could not open ${item.srNumber}`);
    }
  };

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
        await Promise.all([wq.refreshAll(), loadData(true)]);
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
        await Promise.all([wq.refreshAll(), loadData(true)]);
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
            onClick={() => void Promise.all([wq.refreshAll(), loadData(true)])}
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
      <WorkQueueSummaryCards
        summary={wq.summary}
        activeTab={wq.tab}
        onSelectTab={wq.setTab}
      />

      <div className="mt-4 space-y-3">
        <WorkQueueTabs
          activeTab={wq.tab}
          onTabChange={wq.setTab}
          summary={wq.summary}
          viewMode={wq.viewMode}
          allowedViews={wq.allowedViews}
          onViewModeChange={wq.setViewMode}
        />

        <WorkQueueFilterBar
          tab={wq.tab}
          filters={wq.filters}
          onChange={wq.setFilters}
          fieldAgents={fieldAgents}
          groupByTechnician={wq.groupByTechnician}
          onGroupByTechnicianChange={wq.setGroupByTechnician}
        />

        {wq.sortBy === "scheduledDate" && (
          <ActiveFilterChips
            chips={[
              {
                id: "scheduleSort",
                label: "Schedule",
                value: getSortChipLabel(wq.sortOrder, "date"),
                onRemove: () => wq.setSort("default", "asc"),
              },
            ]}
            onClearAll={() => wq.setSort("default", "asc")}
          />
        )}

        {wq.error && (
          <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            <span>{wq.error}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void wq.refreshAll()}
              className="h-7 cursor-pointer text-xs"
            >
              Retry
            </Button>
          </div>
        )}

        {wq.loading && wq.items.length === 0 ? (
          <div className="space-y-2 rounded-xl border bg-card p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-muted/50" />
            ))}
          </div>
        ) : wq.viewMode === "cards" ? (
          <WorkQueueCardsView
            items={wq.items}
            onOpenSr={(item) => void handleOpenWorkQueueSr(item)}
            onAssign={(ids, mode) => setWqAssignState({ open: true, ids, mode })}
          />
        ) : wq.viewMode === "tech" ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {fieldAgents
              .filter(
                (a) =>
                  wq.filters.technicianId.length === 0 ||
                  wq.filters.technicianId.includes(a.id),
              )
              .map((agent) => {
                const techCalls = wq.items.filter((i) => i.technicianId === agent.id);
                return (
                  <Card key={agent.id} className="border-border/70 shadow-sm">
                    <CardContent className="p-4">
                      <div className="mb-3 flex items-center justify-between border-b pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                              {agent.name
                                .split(" ")
                                .map((w) => w[0])
                                .slice(0, 2)
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-bold">{agent.name}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {techCalls.length} matching call(s)
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="max-h-56 space-y-1.5 overflow-y-auto">
                        {techCalls.length === 0 ? (
                          <div className="py-4 text-center text-xs text-muted-foreground">
                            No calls matching current filters
                          </div>
                        ) : (
                          techCalls.map((c) => (
                            <div
                              key={c.id}
                              onClick={() => void handleOpenWorkQueueSr(c)}
                              className="cursor-pointer rounded-lg border bg-muted/20 p-2 text-xs hover:bg-muted/40"
                            >
                              <div className="flex items-center justify-between font-bold">
                                <span className="font-mono text-primary">{c.srNumber}</span>
                                <span>{c.scheduledDate}</span>
                              </div>
                              <div className="truncate font-medium">{c.customerName}</div>
                              <div className="truncate text-[10px] text-muted-foreground">
                                {c.serviceCategory} · {c.scheduledSlot}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        ) : (
          <WorkQueueListView
            tab={wq.tab}
            items={wq.items}
            total={wq.total}
            page={wq.page}
            totalPages={wq.totalPages}
            onPageChange={wq.setPage}
            sortBy={wq.sortBy}
            sortOrder={wq.sortOrder}
            onToggleSort={wq.toggleSort}
            onSetSort={wq.setSort}
            groupByTechnician={wq.groupByTechnician}
            canSettleOrReopen={canSettleOrReopen}
            onOpenSr={(item) => void handleOpenWorkQueueSr(item)}
            onAssign={(ids, mode) => setWqAssignState({ open: true, ids, mode })}
            onReschedule={(ids) => setWqRescheduleIds(ids)}
            onMarkReceived={async (ids) => {
              try {
                const res = await serviceWorkQueueService.markPaymentReceived({
                  serviceRequestIds: ids,
                });
                toast.success(`Marked ${res.settledCount} call(s) as payment received`);
                await Promise.all([wq.refreshAll(), loadData(true)]);
              } catch (err: unknown) {
                toast.error(
                  err instanceof Error ? err.message : "Failed to mark payment received",
                );
              }
            }}
            onOpenApproval={(item) => setApprovalTarget(item)}
          />
        )}
      </div>

      <OfficeApprovalModal
        open={Boolean(approvalTarget)}
        onOpenChange={(open) => {
          if (!open) setApprovalTarget(null);
        }}
        item={approvalTarget}
        onApprove={async (payload) => {
          try {
            const res = await serviceWorkQueueService.approveAndSettle(payload);
            toast.success(
              res.approvalStatus === "approved"
                ? "Verified & moved to Work Complete"
                : "Partial verification saved (remaining customer due tracked in Pending Approval)",
            );
            await Promise.all([wq.refreshAll(), loadData(true)]);
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to approve service call");
            throw err;
          }
        }}
        onReject={async (serviceRequestId, reason) => {
          try {
            await serviceWorkQueueService.rejectToAssigned({ serviceRequestId, reason });
            toast.success("Service call sent back to Assigned");
            await Promise.all([wq.refreshAll(), loadData(true)]);
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to send back service call");
            throw err;
          }
        }}
      />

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
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
            <div className="space-y-4 py-2 text-xs min-w-0">
              {/* Section 1: Customer & Equipment Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
                <div className="min-w-0">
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

                <div className="min-w-0">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Service Type
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block break-words">
                    {detailRequest.serviceCategory} ({detailRequest.serviceType})
                  </span>
                </div>

                <div className="sm:col-span-2 min-w-0">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Service Location
                  </span>
                  <span className="font-medium text-foreground mt-0.5 block break-words">
                    {detailRequest.serviceLocation || "Main Customer Site"}
                  </span>
                </div>

                {detailRequest.productName && (
                  <div className="sm:col-span-2 min-w-0">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
                <div className="min-w-0">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Scheduled Slot
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block break-words">
                    {detailRequest.scheduledDate} {detailRequest.timeSlot ? `• ${detailRequest.timeSlot}` : ""}
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Assigned Field Technician
                  </span>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-0.5">
                    <span className="font-semibold text-foreground break-words">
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
                  <p className="p-2.5 rounded-lg border bg-background text-foreground/90 font-medium break-words">
                    {detailRequest.complaintRemarks}
                  </p>
                </div>
              )}

              {/* Section 4: Office Closure & Billing Details */}
              {(detailRequest.manualBillNumber || (detailRequest.totalCharges !== undefined && detailRequest.totalCharges !== null)) && (
                <div className="p-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between items-stretch sm:items-center gap-2 pt-3 border-t">
            <div className="flex flex-wrap gap-2 w-full sm:w-auto [&>button]:w-full sm:[&>button]:w-auto">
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

            <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap gap-2 w-full sm:w-auto sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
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
          void Promise.all([loadData(true), wq.refreshAll()]);
        }}
      />

      {/* Work-Queue Assign / Reassign Modal */}
      <WorkQueueAssignModal
        open={wqAssignState.open}
        onOpenChange={(o) => setWqAssignState((prev) => ({ ...prev, open: o }))}
        count={wqAssignState.ids.length}
        mode={wqAssignState.mode}
        fieldAgents={fieldAgents}
        onSubmit={async (technicianId, notes) => {
          try {
            const res = await serviceWorkQueueService.bulkAssign({
              serviceRequestIds: wqAssignState.ids,
              technicianId,
              notes: notes || undefined,
            });
            toast.success(`Updated technician for ${res.updatedCount} call(s)`);
            wq.setSelectedIds([]);
            await Promise.all([wq.refreshAll(), loadData(true)]);
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to assign technician");
          }
        }}
      />

      {/* Work-Queue Reschedule Modal */}
      {(() => {
        const singleRescheduleItem =
          wqRescheduleIds.length === 1
            ? wq.items.find((i) => i.id === wqRescheduleIds[0])
            : undefined;
        return (
          <WorkQueueRescheduleModal
            open={wqRescheduleIds.length > 0}
            onOpenChange={(o) => {
              if (!o) setWqRescheduleIds([]);
            }}
            count={wqRescheduleIds.length}
            fieldAgents={fieldAgents}
            initialTechnicianId={singleRescheduleItem?.technicianId ?? undefined}
            initialTechnicianName={singleRescheduleItem?.technicianName ?? undefined}
            initialScheduledDate={singleRescheduleItem?.scheduledDate ?? undefined}
            initialTimeSlot={singleRescheduleItem?.scheduledSlot ?? undefined}
            onSubmit={async (scheduledDate, timeSlot, notes, technicianId) => {
              try {
                const res = await serviceWorkQueueService.bulkReschedule({
                  serviceRequestIds: wqRescheduleIds,
                  scheduledDate,
                  timeSlot,
                  notes: notes || undefined,
                });
                if (
                  technicianId &&
                  technicianId !== (singleRescheduleItem?.technicianId ?? undefined)
                ) {
                  await serviceWorkQueueService.bulkAssign({
                    serviceRequestIds: wqRescheduleIds,
                    technicianId,
                    notes: notes || undefined,
                  });
                }
                toast.success(`Rescheduled ${res.updatedCount} call(s)`);
                wq.setSelectedIds([]);
                await Promise.all([wq.refreshAll(), loadData(true)]);
              } catch (err: unknown) {
                toast.error(err instanceof Error ? err.message : "Failed to reschedule");
              }
            }}
          />
        );
      })()}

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
          void Promise.all([wq.refreshAll(), loadData(true)]);
        }}
      />
    </AppShell>
  );
}
