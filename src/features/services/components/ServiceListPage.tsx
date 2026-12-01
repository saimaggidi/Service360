import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  StatusBadge,
  type StatusTone,
  EntityCell,
  IdCell,
  ActionCell,
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useState, useEffect, useMemo, useCallback } from "react";
import { cn } from "@/lib/utils";
import { staffService } from "@/features/staff/services/staff.service";
import type { StaffOption } from "@/types/staff.types";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import type {
  CustomerServiceRequest,
  CustomerServiceRequestStats,
  SchedulePeriodFilter,
} from "@/types/customer-service-request.types";
import { ServiceCompletionClosureModal } from "./ServiceCompletionClosureModal";
import { CompletedServiceDetailsModal } from "./CompletedServiceDetailsModal";
import {
  Search,
  Clock,
  CheckCircle2,
  Wrench,
  ShieldCheck,
  Wallet,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Play,
  List,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Phone,
  CalendarClock,
  ExternalLink,
  UserRound,
  Loader2,
  Check,
} from "lucide-react";

/* ─────────────────── Tone helpers ─────────────────── */
const statusTone: Record<string, StatusTone> = {
  Scheduled: "warning",
  Assigned: "info",
  "In Progress": "primary",
  Completed: "success",
  Cancelled: "muted",
};

const serviceTypeTone: Record<string, StatusTone> = {
  AMC: "success",
  "Paid Service": "info",
  Warranty: "primary",
  "Out-of-Warranty": "warning",
};

const priorityTone: Record<string, StatusTone> = {
  Critical: "destructive",
  High: "destructive",
  Medium: "warning",
  Low: "muted",
};

const statusPinColor: Record<string, string> = {
  Scheduled: "#f59e0b",
  Assigned: "#3b82f6",
  "In Progress": "#8b5cf6",
  Completed: "#22c55e",
  Cancelled: "#94a3b8",
};

/* ─────────────────── Date helper ─────────────────── */
function getDateLabel(dateStr?: string | null): string {
  if (!dateStr) return "N/A";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateStr);
  date.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "Overdue";
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";

  // Align with ISO calendar week (Sunday as end of week) matching backend queries
  const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  const endOfWeekDays = daysUntilSunday;
  const nextWeekEndDays = daysUntilSunday + 7;

  if (diffDays <= endOfWeekDays) return "This Week";
  if (diffDays <= nextWeekEndDays) return "Next Week";
  if (diffDays <= 30) return "This Month";
  return "Later";
}

/* ─────────────────── Deterministic Map Pin Coordinates ─────────────────── */
function getMapCoords(id: string): { x: number; y: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const x = 12 + Math.abs(hash % 76);
  const y = 14 + Math.abs((hash >> 3) % 72);
  return { x, y };
}

/* ─────────────────── Stat Block ─────────────────── */
function StatBlock({
  label,
  value,
  icon: Icon,
  loading = false,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  loading?: boolean;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">
              {loading ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : value}
            </div>
          </div>
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

type ViewMode = "list" | "card" | "map";

export function ServiceListPage() {
  const router = useRouter();

  // Live Server Data States
  const [services, setServices] = useState<CustomerServiceRequest[]>([]);
  const [stats, setStats] = useState<CustomerServiceRequestStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isStatsLoading, setIsStatsLoading] = useState<boolean>(true);

  // Pagination & Filtering
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [scheduleFilter, setScheduleFilter] = useState("all");
  const [customDate, setCustomDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // View & Tab Mode
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [serviceTab, setServiceTab] = useState<
    "all" | "unassigned" | "assigned" | "cancelled" | "next_day_cancelled"
  >("all");

  // Popup & Details state
  const [selectedService, setSelectedService] = useState<CustomerServiceRequest | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);

  // Modal actions (Reschedule, Reassign, Cancel, Complete)
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isChangingTech, setIsChangingTech] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoggingRefusal, setIsLoggingRefusal] = useState(false);
  const [tempScheduleVal, setTempScheduleVal] = useState("");
  const [tempTechVal, setTempTechVal] = useState("");
  const [refusalRemarks, setRefusalRemarks] = useState("");
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);

  // Office Closure Modal State
  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false);
  const [closureTargetService, setClosureTargetService] = useState<CustomerServiceRequest | null>(
    null
  );

  const [fieldAgentOptions, setFieldAgentOptions] = useState<StaffOption[]>([]);

  // Fetch KPI Stats
  const fetchStats = useCallback(async () => {
    try {
      setIsStatsLoading(true);
      const res = await customerServiceRequestService.getStats();
      setStats(res);
    } catch (err: unknown) {
      console.warn("[ServiceListPage] Failed to load service stats:", err);
    } finally {
      setIsStatsLoading(false);
    }
  }, []);

  // Fetch Services List
  const fetchServices = useCallback(async () => {
    try {
      setIsLoading(true);
      const schedulePeriodMap: Record<string, SchedulePeriodFilter> = {
        Today: "today",
        Tomorrow: "tomorrow",
        "This Week": "this_week",
        "Next Week": "next_week",
        Overdue: "overdue",
      };
      const schedulePeriod =
        scheduleFilter !== "all" && scheduleFilter !== "Custom Date"
          ? schedulePeriodMap[scheduleFilter]
          : undefined;

      const res = await customerServiceRequestService.list({
        search: q.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        serviceType: typeFilter !== "all" ? typeFilter : undefined,
        tab: serviceTab !== "all" ? serviceTab : undefined,
        schedulePeriod,
        scheduledDate: scheduleFilter === "Custom Date" && customDate ? customDate : undefined,
        page: currentPage,
        limit: pageSize,
      });

      setServices(res.items || []);
      setTotalItems(res.pagination?.totalCount ?? res.items.length);
      setTotalPages(res.pagination?.totalPages ?? 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to load service requests: " + msg);
      setServices([]);
    } finally {
      setIsLoading(false);
    }
  }, [q, statusFilter, typeFilter, serviceTab, scheduleFilter, customDate, currentPage, pageSize]);

  // Load field agents for technician dropdown
  useEffect(() => {
    let isMounted = true;
    async function loadAgents() {
      try {
        const agents = await staffService.getFieldAgents();
        if (isMounted) {
          setFieldAgentOptions(agents);
        }
      } catch (err: unknown) {
        console.warn("[ServiceListPage] Failed to load field agents:", err);
      }
    }
    void loadAgents();
    return () => {
      isMounted = false;
    };
  }, []);

  // Initial stats fetch
  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  // Debounced search / filter fetch
  useEffect(() => {
    const handler = setTimeout(() => {
      void fetchServices();
    }, 250);
    return () => clearTimeout(handler);
  }, [fetchServices]);

  // Reset pagination when primary filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, typeFilter, scheduleFilter, customDate, serviceTab]);

  // Reset action forms when modal closes
  useEffect(() => {
    if (!isPopupOpen) {
      setIsRescheduling(false);
      setIsChangingTech(false);
      setIsCancelling(false);
      setIsLoggingRefusal(false);
      setTempScheduleVal("");
      setTempTechVal("");
      setRefusalRemarks("");
    }
  }, [isPopupOpen]);

  // Filter count for badge
  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (scheduleFilter !== "all" ? 1 : 0);

  // Action: Reschedule
  const handleSaveReschedule = async () => {
    if (!selectedService || !tempScheduleVal.trim()) {
      toast.error("Please enter a valid schedule date");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const updated = await customerServiceRequestService.update(selectedService.serviceRequestId, {
        scheduledDate: tempScheduleVal.trim(),
      });
      if (updated) {
        setSelectedService(updated);
        toast.success(`Service ${updated.requestNumber} rescheduled to ${tempScheduleVal.trim()}`);
        setIsRescheduling(false);
        void fetchServices();
        void fetchStats();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to reschedule: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Action: Assign / Change Technician
  const handleSaveTechChange = async () => {
    if (!selectedService) return;
    if (!tempTechVal) {
      toast.error("Please select a technician to assign");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const agent = fieldAgentOptions.find((a) => a.id === tempTechVal);
      const updated = await customerServiceRequestService.assignTechnician(
        selectedService.serviceRequestId,
        {
          technicianId: tempTechVal,
          technicianName: agent?.name,
        }
      );
      if (updated) {
        setSelectedService(updated);
        toast.success(`Technician ${agent?.name || "Field Agent"} assigned to service call`);
        setIsChangingTech(false);
        void fetchServices();
        void fetchStats();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to assign technician: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Action: Cancel Service Request
  const handleConfirmCancellation = async () => {
    if (!selectedService) return;
    try {
      setIsActionSubmitting(true);
      const updated = await customerServiceRequestService.updateStatus(
        selectedService.serviceRequestId,
        {
          status: "Cancelled",
          cancellationReason: "Cancelled by service operations admin",
        }
      );
      if (updated) {
        setSelectedService(updated);
        toast.success(`Service ${selectedService.requestNumber} has been cancelled`);
        setIsCancelling(false);
        void fetchServices();
        void fetchStats();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to cancel service: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Action: Log Refusal / Already Serviced
  const handleSaveRefusal = async () => {
    if (!selectedService || !refusalRemarks.trim()) {
      toast.error("Please enter refusal remarks or customer feedback.");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const updated = await customerServiceRequestService.updateStatus(
        selectedService.serviceRequestId,
        {
          status: "Cancelled",
          cancellationReason: `Customer Refusal: ${refusalRemarks.trim()}`,
        }
      );
      if (updated) {
        setSelectedService(updated);
        toast.success("Refusal feedback logged. Service call closed.");
        setIsLoggingRefusal(false);
        void fetchServices();
        void fetchStats();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Failed to log refusal: " + msg);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Action: Launch Complete & Close Modal
  const handleOpenClosureModal = (item: CustomerServiceRequest) => {
    setClosureTargetService(item);
    setIsClosureModalOpen(true);
    setIsPopupOpen(false);
  };

  const openPopup = (s: CustomerServiceRequest) => {
    setSelectedService(s);
    setIsPopupOpen(true);
  };

  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  return (
    <AppShell
      title="Service List"
      actions={
        <Button
          size="sm"
          className="h-9 gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-sm"
          onClick={() => router.navigate({ to: "/services/new" })}
        >
          <CalendarClock className="h-4 w-4" /> Schedule New Service
        </Button>
      }
    >
      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBlock
          label="Total Services"
          value={stats ? stats.total : 0}
          icon={Wrench}
          loading={isStatsLoading}
        />
        <StatBlock
          label="Scheduled"
          value={stats ? stats.scheduled : 0}
          icon={Clock}
          loading={isStatsLoading}
        />
        <StatBlock
          label="In Progress"
          value={stats ? stats.inProgress : 0}
          icon={Play}
          loading={isStatsLoading}
        />
        <StatBlock
          label="Completed"
          value={stats ? stats.completed : 0}
          icon={CheckCircle2}
          loading={isStatsLoading}
        />
      </div>

      {/* ── Service Type Breakdown ── */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-success/10 text-success">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">AMC Services</div>
              <div className="text-xl font-bold">{stats ? stats.byType.amc : 0}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-info/10 text-info">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Paid Services</div>
              <div className="text-xl font-bold">{stats ? stats.byType.paidService : 0}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Warranty Services</div>
              <div className="text-xl font-bold">{stats ? stats.byType.warranty : 0}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Navigation Tabs ── */}
      <div className="mt-4">
        <Tabs
          value={serviceTab}
          onValueChange={(val) =>
            setServiceTab(
              val as "all" | "unassigned" | "assigned" | "cancelled" | "next_day_cancelled"
            )
          }
        >
          <TabsList className="w-full sm:w-auto justify-start sm:justify-center overflow-x-auto sm:overflow-x-visible flex-nowrap sm:flex-wrap scrollbar-none bg-transparent sm:bg-muted border-b sm:border-0 border-border/60 h-auto sm:h-9 p-0 sm:p-1 shrink-0 gap-1.5 sm:gap-0">
            <TabsTrigger
              value="all"
              className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0"
            >
              All ({stats ? stats.total : 0})
            </TabsTrigger>
            <TabsTrigger
              value="unassigned"
              className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0"
            >
              Unassigned ({stats ? stats.unassigned : 0})
            </TabsTrigger>
            <TabsTrigger
              value="assigned"
              className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0"
            >
              Assigned ({stats ? stats.assigned : 0})
            </TabsTrigger>
            <TabsTrigger
              value="cancelled"
              className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0"
            >
              Cancelled ({stats ? stats.cancelled : 0})
            </TabsTrigger>
            <TabsTrigger
              value="next_day_cancelled"
              className="font-semibold text-xs py-2 cursor-pointer transition-all shrink-0"
            >
              Next-Day Cancelled ({stats ? stats.nextDayCancelledCount : 0})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* ── Search + Filters + View Toggle ── */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search request #, customer, phone, product or technician…"
              className="h-10 rounded-full border-border/70 pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg border border-border/70 bg-muted/30 p-0.5">
              {[
                { key: "list" as ViewMode, icon: List, label: "List" },
                { key: "card" as ViewMode, icon: LayoutGrid, label: "Card" },
                { key: "map" as ViewMode, icon: MapIcon, label: "Map" },
              ].map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => setViewMode(v.key)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    viewMode === v.key
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <v.icon className="h-3.5 w-3.5" />
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={3}
          onReset={() => {
            setStatusFilter("all");
            setTypeFilter("all");
            setScheduleFilter("all");
            setCustomDate("");
          }}
          customDateRange={
            scheduleFilter === "Custom Date" && (
              <div className="flex-1 min-w-[140px]">
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  Custom Date
                </label>
                <Input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="h-9 w-full bg-background text-xs"
                />
              </div>
            )
          }
        >
          <FilterField label="Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Scheduled">Scheduled</SelectItem>
                <SelectItem value="Assigned">Assigned</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Service Type">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Service Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="AMC">AMC</SelectItem>
                <SelectItem value="Paid Service">Paid Service</SelectItem>
                <SelectItem value="Warranty">Warranty</SelectItem>
                <SelectItem value="Out-of-Warranty">Out-of-Warranty</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Schedule Period">
            <Select value={scheduleFilter} onValueChange={setScheduleFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Schedule" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Schedules</SelectItem>
                <SelectItem value="Today">Today ({stats ? stats.todayCount : 0})</SelectItem>
                <SelectItem value="Tomorrow">Tomorrow ({stats ? stats.tomorrowCount : 0})</SelectItem>
                <SelectItem value="This Week">This Week</SelectItem>
                <SelectItem value="Next Week">Next Week ({stats ? stats.nextWeekCount : 0})</SelectItem>
                <SelectItem value="Overdue">Overdue ({stats ? stats.overdueCount : 0})</SelectItem>
                <SelectItem value="Custom Date">Custom Date</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* ── LIST VIEW ── */}
      {viewMode === "list" && (
        <Card className="mt-4 overflow-hidden border border-border/70 rounded-xl bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground font-medium tracking-wide">
                  <th className="px-4 py-3 font-medium">Sl. No.</th>
                  <th className="px-4 py-3 font-medium">Request #</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Product / Category</th>
                  <th className="px-4 py-3 font-medium">Service Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Scheduled</th>
                  <th className="px-4 py-3 font-medium">Technician</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={10} className="p-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs font-semibold">Loading live service requests...</span>
                      </div>
                    </td>
                  </tr>
                ) : services.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <Wrench className="h-7 w-7 text-muted-foreground/60 mb-1" />
                        <span className="text-sm font-bold text-foreground">No service requests found</span>
                        <span className="text-xs text-muted-foreground">
                          Try adjusting search filters or schedule a new service request.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  services.map((s, idx) => {
                    const dateLabel = getDateLabel(s.scheduledDate);
                    const isUnassigned = !s.technicianId || s.status === "Scheduled";
                    return (
                      <tr
                        key={s.serviceRequestId}
                        className="border-b last:border-0 hover:bg-muted/10 transition-colors"
                      >
                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                          {startIndex + idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <IdCell id={s.requestNumber} />
                        </td>
                        <td className="px-4 py-3">
                          <EntityCell
                            title={s.customerName || (s.isGuest ? "Guest Customer" : "Customer")}
                            subtitle={s.customerPhone || "Phone N/A"}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <EntityCell
                            title={s.productName || s.serviceCategory}
                            subtitle={s.serviceLocation || "On-site"}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={serviceTypeTone[s.serviceType] || "default"}>
                            {s.serviceType}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={statusTone[s.status] || "default"}>
                            {s.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={priorityTone[s.priority] || "default"}>
                            {s.priority}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="tabular-nums font-medium text-foreground">
                            {new Date(s.scheduledDate).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          <div
                            className={cn(
                              "text-[11px] font-medium mt-0.5",
                              dateLabel === "Today" || dateLabel === "Overdue"
                                ? "text-destructive font-bold"
                                : dateLabel === "Tomorrow"
                                ? "text-amber-600 dark:text-amber-400 font-semibold"
                                : "text-muted-foreground"
                            )}
                          >
                            {dateLabel}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {isUnassigned ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                              Unassigned
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                                {(s.technicianName || "TA")
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </div>
                              <span className="font-semibold text-foreground">
                                {s.technicianName}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {s.status !== "Completed" && s.status !== "Cancelled" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                                onClick={() => handleOpenClosureModal(s)}
                              >
                                <Check className="h-3 w-3 mr-1" /> Complete
                              </Button>
                            )}
                            <ActionCell onView={() => openPopup(s)} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
            <div className="flex items-center gap-2">
              <span>Show</span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  setPageSize(Number(val));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                  <SelectValue placeholder={String(pageSize)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>
            <span>
              Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={activePage === 1}
                className="h-8 px-2 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === activePage ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(p)}
                  className={cn(
                    "h-8 w-8 p-0 cursor-pointer",
                    p === activePage && "bg-primary text-primary-foreground font-bold"
                  )}
                >
                  {p}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={activePage === totalPages}
                className="h-8 px-2 cursor-pointer"
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ── CARD VIEW ── */}
      {viewMode === "card" && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <div className="col-span-full p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs font-semibold">Loading live service requests...</span>
            </div>
          ) : services.length === 0 ? (
            <div className="col-span-full p-12 text-center text-muted-foreground">
              No services found matching your filters.
            </div>
          ) : (
            services.map((s) => {
              const dateLabel = getDateLabel(s.scheduledDate);
              const isUnassigned = !s.technicianId || s.status === "Scheduled";
              return (
                <Card
                  key={s.serviceRequestId}
                  className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => openPopup(s)}
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-semibold text-primary">{s.requestNumber}</div>
                        <div className="font-bold text-foreground mt-0.5">
                          {s.customerName || (s.isGuest ? "Guest Customer" : "Customer")}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {s.serviceLocation || "On-site"}
                        </div>
                      </div>
                      <StatusBadge tone={statusTone[s.status] || "default"}>
                        {s.status}
                      </StatusBadge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {s.productName || s.serviceCategory}
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <StatusBadge tone={serviceTypeTone[s.serviceType] || "default"}>
                        {s.serviceType}
                      </StatusBadge>
                      <StatusBadge tone={priorityTone[s.priority] || "default"}>
                        {s.priority}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center justify-between border-t border-border/40 pt-2">
                      {isUnassigned ? (
                        <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                          Technician Unassigned
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <div className="grid h-5 w-5 place-items-center rounded-full bg-muted text-muted-foreground text-[9px] font-bold">
                            {(s.technicianName || "TA")
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </div>
                          <span className="text-xs font-medium">{s.technicianName}</span>
                        </div>
                      )}
                      <div className="text-right">
                        <div className="text-xs tabular-nums font-medium">
                          {new Date(s.scheduledDate).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </div>
                        <div
                          className={cn(
                            "text-[10px] font-semibold",
                            dateLabel === "Today" || dateLabel === "Overdue"
                              ? "text-destructive font-bold"
                              : "text-muted-foreground"
                          )}
                        >
                          {dateLabel}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* ── MAP VIEW ── */}
      {viewMode === "map" && (
        <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden bg-card">
          <div className="relative w-full" style={{ paddingBottom: "60%" }}>
            <div className="absolute inset-0 bg-gradient-to-br from-[#e8f4f8] via-[#f0f4e8] to-[#e8e4f0] dark:from-[#1a1f2e] dark:via-[#1e2a1f] dark:to-[#251e2e]">
              <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:30px_30px]" />
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <path
                  d="M 5 20 Q 25 18, 50 20 T 95 22"
                  stroke="var(--border)"
                  strokeWidth="0.4"
                  fill="none"
                  strokeOpacity="0.5"
                />
                <path
                  d="M 5 50 Q 30 48, 55 52 T 95 50"
                  stroke="var(--border)"
                  strokeWidth="0.4"
                  fill="none"
                  strokeOpacity="0.5"
                />
                <path
                  d="M 5 80 Q 35 78, 60 82 T 95 80"
                  stroke="var(--border)"
                  strokeWidth="0.4"
                  fill="none"
                  strokeOpacity="0.5"
                />
                <path
                  d="M 20 5 Q 18 30, 22 55 T 20 95"
                  stroke="var(--border)"
                  strokeWidth="0.4"
                  fill="none"
                  strokeOpacity="0.5"
                />
                <path
                  d="M 50 5 Q 52 25, 48 50 T 52 95"
                  stroke="var(--border)"
                  strokeWidth="0.4"
                  fill="none"
                  strokeOpacity="0.5"
                />
                <path
                  d="M 80 5 Q 78 35, 82 60 T 78 95"
                  stroke="var(--border)"
                  strokeWidth="0.4"
                  fill="none"
                  strokeOpacity="0.5"
                />
              </svg>

              {/* Service Pins */}
              {services.map((s) => {
                const coords = getMapCoords(s.serviceRequestId);
                const isHovered = hoveredPin === s.serviceRequestId;
                const pinColor = statusPinColor[s.status] || "#3b82f6";
                return (
                  <div
                    key={s.serviceRequestId}
                    className="absolute cursor-pointer"
                    style={{
                      left: `${coords.x}%`,
                      top: `${coords.y}%`,
                      transform: "translate(-50%, -100%)",
                      zIndex: isHovered ? 50 : 10,
                    }}
                    onClick={() => openPopup(s)}
                    onMouseEnter={() => setHoveredPin(s.serviceRequestId)}
                    onMouseLeave={() => setHoveredPin(null)}
                  >
                    {(s.status === "Scheduled" || s.status === "In Progress") && (
                      <div
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full animate-ping"
                        style={{ backgroundColor: pinColor, opacity: 0.25 }}
                      />
                    )}
                    <div
                      className="relative transition-transform duration-200"
                      style={{ transform: isHovered ? "scale(1.3)" : "scale(1)" }}
                    >
                      <svg width="24" height="32" viewBox="0 0 28 36" fill="none">
                        <path
                          d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z"
                          fill={pinColor}
                          stroke="white"
                          strokeWidth="1.5"
                        />
                        <circle cx="14" cy="13" r="5" fill="white" fillOpacity="0.9" />
                      </svg>
                    </div>
                    {isHovered && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 min-w-[170px] rounded-lg border bg-card/95 px-3 py-2 backdrop-blur shadow-xl text-left pointer-events-none z-50">
                        <div className="text-[11px] font-bold text-foreground truncate">
                          {s.customerName || (s.isGuest ? "Guest Customer" : "Customer")}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {s.productName || s.serviceCategory} • {s.serviceLocation}
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: pinColor }}
                          />
                          <span className="text-[9px] font-bold" style={{ color: pinColor }}>
                            {s.status}
                          </span>
                          <span className="text-[9px] text-muted-foreground ml-1">
                            • {s.technicianName || "Unassigned"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Legend */}
              <div className="absolute bottom-3 left-3 rounded-lg border bg-card/90 px-3 py-2 backdrop-blur shadow-md">
                <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Service Status
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {Object.entries(statusPinColor).map(([status, color]) => (
                    <div key={status} className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-[9px] font-semibold text-foreground/70">{status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute top-3 right-3 rounded-lg border bg-card/90 px-3 py-2 backdrop-blur shadow-md">
                <div className="text-[10px] text-muted-foreground">Service Locations</div>
                <div className="text-sm font-black text-foreground">
                  {services.length} Displayed Calls
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ── SERVICE DETAIL POPUP ── */}
      <Dialog
        open={isPopupOpen && Boolean(selectedService && selectedService.status !== "Completed")}
        onOpenChange={setIsPopupOpen}
      >
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border/70">
          {selectedService && (
            <>
              {/* Header with status color bar */}
              <div
                className="px-5 pt-5 pb-4"
                style={{
                  borderBottom: `3px solid ${statusPinColor[selectedService.status] || "#3b82f6"}`,
                }}
              >
                <DialogHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <DialogTitle className="text-base font-bold text-foreground leading-snug">
                        {selectedService.customerName ||
                          (selectedService.isGuest ? "Guest Customer" : "Customer")}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {selectedService.serviceLocation || "On-site"} •{" "}
                        <span className="font-mono font-bold">{selectedService.requestNumber}</span>
                      </DialogDescription>
                    </div>
                    <StatusBadge tone={statusTone[selectedService.status] || "default"}>
                      {selectedService.status}
                    </StatusBadge>
                  </div>
                </DialogHeader>
              </div>

              <div className="px-5 py-4 space-y-4 text-xs">
                {/* Contact */}
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {selectedService.customerPhone || "Phone N/A"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Slot: {selectedService.timeSlot || "Flexible"}
                    </div>
                  </div>
                  {selectedService.customerPhone && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 text-xs font-bold text-emerald-600 border-emerald-200 hover:bg-emerald-50 cursor-pointer"
                      onClick={() => toast.success(`Calling ${selectedService.customerPhone}...`)}
                    >
                      <Phone className="h-3.5 w-3.5" /> Call Customer
                    </Button>
                  )}
                </div>

                {/* Equipment & Service Details */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Equipment / Category
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5">
                      {selectedService.productName || selectedService.serviceCategory}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Service Type
                    </div>
                    <div className="mt-0.5">
                      <StatusBadge tone={serviceTypeTone[selectedService.serviceType] || "default"}>
                        {selectedService.serviceType}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Priority
                    </div>
                    <div className="mt-0.5">
                      <StatusBadge tone={priorityTone[selectedService.priority] || "default"}>
                        {selectedService.priority}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Scheduled Date
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5">
                      {new Date(selectedService.scheduledDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                </div>

                {/* Complaint Remarks / Notes */}
                {(selectedService.complaintRemarks || selectedService.internalNotes) && (
                  <div className="rounded-lg border border-border/60 p-3 bg-muted/20">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      Complaint Remarks & Notes
                    </div>
                    <div className="text-xs text-foreground mt-1">
                      {selectedService.complaintRemarks || selectedService.internalNotes}
                    </div>
                  </div>
                )}

                {/* Technician Display */}
                {!selectedService.technicianId || selectedService.status === "Scheduled" ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-3">
                    <UserRound className="h-5 w-5 text-amber-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
                        Technician Not Assigned
                      </div>
                      <div className="text-[11px] text-amber-600/90 dark:text-amber-300">
                        Assign an active field agent below to confirm dispatch.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={cn(
                      "rounded-lg border p-3",
                      selectedService.status === "In Progress"
                        ? "border-primary/30 bg-primary/5"
                        : "border-border/60"
                    )}
                  >
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                      {selectedService.status === "In Progress"
                        ? "Technician Currently Servicing"
                        : "Assigned Field Agent"}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {(selectedService.technicianName || "TA")
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-foreground">
                          {selectedService.technicianName}
                        </div>
                        {selectedService.status === "In Progress" && (
                          <div className="text-[10px] text-primary font-semibold flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                            Work started on-site
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Completed Details */}
                {selectedService.status === "Completed" && (
                  <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-1">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-bold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Service Completed & Closed</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Completed by {selectedService.completedBy || "Office Admin"}. Bill:{" "}
                      <strong className="font-mono text-foreground">
                        {selectedService.manualBillNumber || "MB-Generated"}
                      </strong>
                      . Total Charges:{" "}
                      <strong className="font-mono text-foreground">
                        ₹{(selectedService.totalCharges || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </div>
                )}

                {/* Action Operations (Reschedule, Change Tech, Cancel, Complete) */}
                {selectedService.status !== "Completed" && selectedService.status !== "Cancelled" && (
                  <div className="space-y-3 border-t pt-3 mt-1">
                    {!isRescheduling && !isChangingTech && !isCancelling && !isLoggingRefusal && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold border-primary text-primary hover:bg-primary/10 cursor-pointer"
                            onClick={() => {
                              setIsRescheduling(true);
                              setTempScheduleVal(selectedService.scheduledDate);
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
                              setTempTechVal(selectedService.technicianId || "");
                            }}
                          >
                            Assign Tech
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

                        {selectedService.status === "Scheduled" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full h-8 text-xs font-bold border-amber-600 text-amber-700 hover:bg-amber-50 cursor-pointer"
                            onClick={() => setIsLoggingRefusal(true)}
                          >
                            Log Customer Refusal / Feedback
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Reschedule Form */}
                    {isRescheduling && (
                      <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                          Reschedule Date
                        </div>
                        <div className="flex gap-2">
                          <Input
                            type="date"
                            value={tempScheduleVal}
                            onChange={(e) => setTempScheduleVal(e.target.value)}
                            className="h-8 text-xs bg-background"
                          />
                          <Button
                            size="sm"
                            className="h-8 text-xs font-bold cursor-pointer"
                            onClick={handleSaveReschedule}
                            disabled={isActionSubmitting}
                          >
                            {isActionSubmitting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Save"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold cursor-pointer"
                            onClick={() => setIsRescheduling(false)}
                            disabled={isActionSubmitting}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Change Tech Form */}
                    {isChangingTech && (
                      <div className="space-y-2 p-2.5 rounded-lg border bg-muted/20">
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                          Select Field Agent
                        </div>
                        <div className="flex gap-2">
                          <Select value={tempTechVal} onValueChange={setTempTechVal}>
                            <SelectTrigger className="h-8 text-xs bg-background flex-1">
                              <SelectValue placeholder="— Select Field Agent —" />
                            </SelectTrigger>
                            <SelectContent>
                              {fieldAgentOptions.map((agent) => (
                                <SelectItem key={agent.id} value={agent.id}>
                                  {agent.name} {agent.code ? `(${agent.code})` : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            className="h-8 text-xs font-bold cursor-pointer"
                            onClick={handleSaveTechChange}
                            disabled={isActionSubmitting}
                          >
                            {isActionSubmitting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Assign"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold cursor-pointer"
                            onClick={() => setIsChangingTech(false)}
                            disabled={isActionSubmitting}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Cancel Call Confirmation */}
                    {isCancelling && (
                      <div className="space-y-2 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                        <div className="text-xs font-bold text-destructive">
                          Cancel Service Request?
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Are you sure you want to cancel this service call? This action is terminal.
                        </div>
                        <div className="flex gap-2 mt-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 text-xs font-bold cursor-pointer"
                            onClick={handleConfirmCancellation}
                            disabled={isActionSubmitting}
                          >
                            {isActionSubmitting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Confirm Cancellation"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold cursor-pointer border-border"
                            onClick={() => setIsCancelling(false)}
                            disabled={isActionSubmitting}
                          >
                            Keep Active
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Refusal Form */}
                    {isLoggingRefusal && (
                      <div className="space-y-2 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5">
                        <div className="text-xs font-bold text-amber-700">
                          Log Customer Refusal / Feedback
                        </div>
                        <Textarea
                          placeholder="Enter customer refusal reason (e.g. serviced externally, relocated)..."
                          value={refusalRemarks}
                          onChange={(e) => setRefusalRemarks(e.target.value)}
                          rows={3}
                          className="bg-background text-xs"
                        />
                        <div className="flex gap-2 mt-1">
                          <Button
                            size="sm"
                            className="h-8 text-xs font-bold cursor-pointer bg-amber-600 text-white hover:bg-amber-700"
                            onClick={handleSaveRefusal}
                            disabled={isActionSubmitting}
                          >
                            {isActionSubmitting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Submit Refusal"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold cursor-pointer border-border"
                            onClick={() => setIsLoggingRefusal(false)}
                            disabled={isActionSubmitting}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Primary Bottom Actions */}
                <div className="space-y-2 pt-2 border-t">
                  {/* Complete Service & Office Closure */}
                  {selectedService.status !== "Completed" && selectedService.status !== "Cancelled" && (
                    <Button
                      size="sm"
                      className="w-full h-9 gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                      onClick={() => handleOpenClosureModal(selectedService)}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Complete & Close Office Workflow
                    </Button>
                  )}

                  {/* Customer Profile Link */}
                  {selectedService.customerId && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-9 gap-1.5 text-xs font-bold cursor-pointer shadow-xs"
                      onClick={() => {
                        setIsPopupOpen(false);
                        router.navigate({ to: `/customers/${selectedService.customerId}` });
                      }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> View Customer Profile
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── SERVICE COMPLETION & OFFICE CLOSURE MODAL ── */}
      <ServiceCompletionClosureModal
        open={isClosureModalOpen}
        onOpenChange={setIsClosureModalOpen}
        serviceRequest={closureTargetService}
        onSuccess={() => {
          void fetchServices();
          void fetchStats();
        }}
      />

      {/* ── COMPLETED SERVICE DETAILS & INVOICE MODAL ── */}
      <CompletedServiceDetailsModal
        open={isPopupOpen && Boolean(selectedService && selectedService.status === "Completed")}
        onOpenChange={setIsPopupOpen}
        serviceRequest={selectedService?.status === "Completed" ? selectedService : null}
        onViewCustomerProfile={(customerId) => {
          setIsPopupOpen(false);
          router.navigate({ to: `/customers/${customerId}` });
        }}
        onInvoiceGenerated={() => {
          void fetchServices();
          void fetchStats();
        }}
      />
    </AppShell>
  );
}
