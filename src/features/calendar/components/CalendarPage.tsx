import { useRouter, useSearch } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useCalendar } from "@/features/calendar/hooks/useCalendar";
import {
  countEventsByStatusFilter,
  filterCalendarEventsForDay,
  formatHourLabel,
  layoutDayEvents,
  layoutWeekDayEvents,
  normalizeCalendarCategoryKey,
  normalizeCalendarTechKey,
  type CalendarStatusFilter,
  type CalendarViewMode,
} from "@/features/calendar/utils/calendar-grid-utils";
import { complaintService } from "@/features/contracts/services/complaint.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { ServiceRequestViewDialog } from "@/features/services/components/ServiceRequestViewDialog";
import { staffService } from "@/features/staff/services/staff.service";
import { formatDateISO } from "@/lib/date-utils";
import type {
  CalendarEvent,
  CalendarEventStatus,
} from "@/types/calendar.types";
import type { ComplaintItem } from "@/types/complaint.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { StaffOption } from "@/types/staff.types";
import { CalendarAmcVisitViewDialog } from "./CalendarAmcVisitViewDialog";
import { CalendarComplaintViewDialog } from "./CalendarComplaintViewDialog";
import { CalendarEventViewDialog } from "./CalendarEventViewDialog";
import { DayScheduleDrawer } from "./DayScheduleDrawer";
import {
  NewCalendarEventDrawer,
  type NewCalendarEventInput,
} from "./NewCalendarEventDrawer";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Clock,
  List,
  Columns,
  Calendar as CalendarIcon,
  Users,
  Loader2,
} from "lucide-react";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  key: CalendarStatusFilter;
  label: string;
}> = [
  { key: "active", label: "Active" },
  { key: "assigned", label: "Assigned" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

function getStatusBadgeTone(status: CalendarEventStatus): StatusTone {
  if (status === "Completed" || status === "Resolved") return "success";
  if (status === "Cancelled") return "destructive";
  if (status === "In Progress") return "primary";
  if (status === "Assigned") return "info";
  return "warning";
}

const hours = Array.from({ length: 12 }, (_, i) => i + 8);

function getDefaultMonthRange(): { fromDate: string; toDate: string } {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1, 12, 0, 0);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0, 12, 0, 0);
  return {
    fromDate: formatDateISO(start),
    toDate: formatDateISO(end),
  };
}

function parseLocalDateStr(dateStr: string): Date | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getDefaultWeekRange(): { fromDate: string; toDate: string } {
  const today = new Date();
  const day = today.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + diffToMonday,
    12,
    0,
    0,
  );
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6,
    12,
    0,
    0,
  );
  return {
    fromDate: formatDateISO(monday),
    toDate: formatDateISO(sunday),
  };
}

const toneMap: Record<string, string> = {
  indigo:
    "bg-indigo-50/90 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-500/30 border-l-[3px] border-l-indigo-500",
  amber:
    "bg-amber-50/90 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-200/70 dark:border-amber-500/30 border-l-[3px] border-l-amber-500",
  rose: "bg-rose-50/90 dark:bg-rose-500/15 text-rose-900 dark:text-rose-200 border border-rose-200/70 dark:border-rose-500/30 border-l-[3px] border-l-rose-500",
  emerald:
    "bg-emerald-50/90 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-200/70 dark:border-emerald-500/30 border-l-[3px] border-l-emerald-500",
  info: "bg-sky-50/90 dark:bg-sky-500/15 text-sky-900 dark:text-sky-200 border border-sky-200/70 dark:border-sky-500/30 border-l-[3px] border-l-sky-500",
  primary:
    "bg-primary/[0.07] text-foreground border border-primary/20 border-l-[3px] border-l-primary",
  destructive:
    "bg-destructive/[0.08] text-destructive border border-destructive/20 border-l-[3px] border-l-destructive",
  success:
    "bg-emerald-50/90 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-200/70 dark:border-emerald-500/30 border-l-[3px] border-l-emerald-500",
  warning:
    "bg-amber-50/90 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-200/70 dark:border-amber-500/30 border-l-[3px] border-l-amber-500",
};

/* ─────────────────── Field label helper ─────────────────── */
function FL({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground/70">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

export function CalendarPage() {
  const router = useRouter();

  // Calendar Dates state (default to current month so upcoming reminders are immediately visible)
  const defaultMonth = useMemo(() => getDefaultMonthRange(), []);
  const [fromDate, setFromDate] = useState(defaultMonth.fromDate);
  const [toDate, setToDate] = useState(defaultMonth.toDate);

  // Live aggregated calendar events from backend
  const {
    events,
    loading: loadingEvents,
    error: eventsError,
    refetch,
    createEvent,
    updateEvent,
    deleteEvent,
  } = useCalendar({ fromDate, toDate });

  const [technicianOptions, setTechnicianOptions] = useState<StaffOption[]>([]);

  // Source-aware View Pop-up States
  const [viewServiceRequest, setViewServiceRequest] =
    useState<CustomerServiceRequest | null>(null);
  const [isServiceDialogOpen, setIsServiceDialogOpen] = useState(false);

  const [viewComplaint, setViewComplaint] = useState<ComplaintItem | null>(
    null,
  );
  const [isComplaintDialogOpen, setIsComplaintDialogOpen] = useState(false);

  const [viewAmcEvent, setViewAmcEvent] = useState<CalendarEvent | null>(null);
  const [isAmcDialogOpen, setIsAmcDialogOpen] = useState(false);

  const [viewCustomEvent, setViewCustomEvent] = useState<CalendarEvent | null>(
    null,
  );
  const [isCustomEventDialogOpen, setIsCustomEventDialogOpen] = useState(false);

  // Add / Edit Calendar Event Drawer state
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [editingCalendarEvent, setEditingCalendarEvent] =
    useState<CalendarEvent | null>(null);

  // Filters State (derived from current events + newly created/edited options)
  const [statusFilter, setStatusFilter] =
    useState<CalendarStatusFilter>("active");
  const [viewMode, setViewMode] = useState<CalendarViewMode>("agenda");
  const [selectedDayStr, setSelectedDayStr] = useState<string>(() =>
    formatDateISO(new Date()),
  );
  const [drawerDayStr, setDrawerDayStr] = useState<string | null>(null);
  const [drawerHighlightHour, setDrawerHighlightHour] = useState<number | null>(
    null,
  );
  const [activeFilters, setActiveFilters] = useState<Record<string, boolean>>(
    {},
  );
  const [activeTechs, setActiveTechs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveFilters((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const evt of events) {
        const catKey = normalizeCalendarCategoryKey(evt.type);
        if (!(catKey in next)) {
          next[catKey] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    setActiveTechs((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const evt of events) {
        const techKey = normalizeCalendarTechKey(evt.tech);
        if (!(techKey in next)) {
          next[techKey] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [events]);

  const ensureTechniciansLoaded = async () => {
    if (technicianOptions.length > 0) return;
    try {
      const techs = await staffService.getFieldAgents();
      setTechnicianOptions(techs);
    } catch {
      // ignore lazy load errors; dropdowns remain usable
    }
  };

  // Calculate dynamic list of days using local noon dates (avoids UTC/IST ±1 day shift)
  const daysArray = useMemo(() => {
    if (!fromDate || !toDate) return [];
    const start = parseLocalDateStr(fromDate);
    const end = parseLocalDateStr(toDate);

    if (!start || !end || start > end) {
      return [];
    }

    const list = [];
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const curr = new Date(start);
    let count = 0;
    while (curr <= end && count < 62) {
      list.push({
        dayName: weekdays[curr.getDay()],
        dayNum: curr.getDate(),
        dateStr: formatDateISO(curr),
      });
      curr.setDate(curr.getDate() + 1);
      count++;
    }
    return list;
  }, [fromDate, toDate]);

  const todayStr = useMemo(() => formatDateISO(new Date()), []);

  const visibleDateSet = useMemo(
    () => new Set(daysArray.map((d) => d.dateStr)),
    [daysArray],
  );

  const statusCounts = useMemo(
    () =>
      countEventsByStatusFilter(
        events,
        activeFilters,
        activeTechs,
        visibleDateSet,
      ),
    [events, activeFilters, activeTechs, visibleDateSet],
  );

  const drawerEvents = useMemo(() => {
    if (!drawerDayStr) return [];
    return filterCalendarEventsForDay(
      events,
      drawerDayStr,
      activeFilters,
      activeTechs,
      statusFilter,
    );
  }, [drawerDayStr, events, activeFilters, activeTechs, statusFilter]);

  const effectiveSelectedDayStr = useMemo(() => {
    if (visibleDateSet.has(selectedDayStr)) return selectedDayStr;
    if (visibleDateSet.has(todayStr)) return todayStr;
    return daysArray[0]?.dateStr ?? selectedDayStr;
  }, [visibleDateSet, selectedDayStr, todayStr, daysArray]);

  const openDayDrawer = (dateStr: string, highlightHour?: number | null) => {
    setDrawerDayStr(dateStr);
    setDrawerHighlightHour(highlightHour ?? null);
  };

  // Safe formatting for the subtitle
  const formattedSubtitle = useMemo(() => {
    if (!fromDate || !toDate) return "No range selected";
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return "Invalid date range selected";
    }
    return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  }, [fromDate, toDate]);

  // Handle Add / Edit Event Submission
  const handleCreateEvent = async (input: NewCalendarEventInput) => {
    await createEvent({
      title: input.title,
      category: input.category,
      categoryId: input.categoryId ?? null,
      dateStr: input.dateStr,
      start: input.start,
      dur: input.dur,
      tech: input.tech,
      techId: input.techId ?? null,
      remarks: input.remarks || null,
    });
    setActiveFilters((prev) => ({ ...prev, [input.category]: true }));
    setActiveTechs((prev) => ({ ...prev, [input.tech]: true }));
    toast.success(`Event "${input.title}" scheduled successfully!`);
  };

  const handleUpdateCustomEvent = async (
    sourceId: string,
    input: NewCalendarEventInput,
  ) => {
    await updateEvent("calendar_event", sourceId, {
      title: input.title,
      category: input.category,
      categoryId: input.categoryId ?? null,
      dateStr: input.dateStr,
      start: input.start,
      dur: input.dur,
      tech: input.tech,
      techId: input.techId ?? null,
      remarks: input.remarks || null,
    });
    setActiveFilters((prev) => ({ ...prev, [input.category]: true }));
    setActiveTechs((prev) => ({ ...prev, [input.tech]: true }));
    toast.success(`Event "${input.title}" updated successfully!`);
  };

  const handleCustomEventStatusChange = async (
    sourceId: string,
    status: CalendarEventStatus,
  ) => {
    await updateEvent("calendar_event", sourceId, { status });
    toast.success(`Event status updated to ${status}`);
  };

  const handleCustomEventDelete = async (sourceId: string) => {
    await deleteEvent("calendar_event", sourceId);
    toast.success("Event deleted successfully.");
  };

  const handleEventClick = async (evt: CalendarEvent) => {
    if (evt.sourceType === "calendar_event") {
      setViewCustomEvent(evt);
      setIsCustomEventDialogOpen(true);
      return;
    }

    if (evt.sourceType === "amc_visit") {
      void ensureTechniciansLoaded();
      setViewAmcEvent(evt);
      setIsAmcDialogOpen(true);
      return;
    }

    if (evt.sourceType === "service_request") {
      try {
        const [sr] = await Promise.all([
          customerServiceRequestService.getById(evt.sourceId),
          ensureTechniciansLoaded(),
        ]);
        if (!sr) {
          toast.error("Service request details not found");
          return;
        }
        setViewServiceRequest(sr);
        setIsServiceDialogOpen(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error("Failed to load service request: " + msg);
      }
      return;
    }

    if (evt.sourceType === "complaint") {
      try {
        const [item] = await Promise.all([
          complaintService.getById(evt.sourceId),
          ensureTechniciansLoaded(),
        ]);
        setViewComplaint(item);
        setIsComplaintDialogOpen(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error("Failed to load complaint details: " + msg);
      }
    }
  };

  // Quick navigation week togglers
  const handlePrevWeek = () => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return;
    start.setDate(start.getDate() - 7);
    end.setDate(end.getDate() - 7);
    setFromDate(formatDateISO(start));
    setToDate(formatDateISO(end));
  };

  const handleNextWeek = () => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return;
    start.setDate(start.getDate() + 7);
    end.setDate(end.getDate() + 7);
    setFromDate(formatDateISO(start));
    setToDate(formatDateISO(end));
  };

  const handleToday = () => {
    const week = getDefaultWeekRange();
    setFromDate(week.fromDate);
    setToDate(week.toDate);
  };

  return (
    <AppShell
      title="Calendar"
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevWeek}
            className="cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleToday}
            className="cursor-pointer font-medium"
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextWeek}
            className="cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAddEventOpen(true)}
            className="cursor-pointer font-medium gap-1.5 shadow-xs"
          >
            <Plus className="h-4 w-4" />
            Add New Event
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        {/* Sidebar Filters Section */}
        <div className="space-y-3">
          {/* Custom Date Range selector */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Date Range Filter
              </div>
              <div className="space-y-2 pt-0.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                    From Date
                  </label>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-8.5 text-xs bg-background border-border/70"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                    To Date
                  </label>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-8.5 text-xs bg-background border-border/70"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Categories */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Categories</span>
                <div className="flex items-center gap-1.5">
                  {loadingEvents && (
                    <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  )}
                  {Object.keys(activeFilters).length > 1 && (
                    <button
                      type="button"
                      className="text-[10px] font-semibold normal-case text-primary hover:underline cursor-pointer"
                      onClick={() => {
                        const allOn = Object.values(activeFilters).every(Boolean);
                        const next: Record<string, boolean> = {};
                        for (const k of Object.keys(activeFilters)) {
                          next[k] = !allOn;
                        }
                        setActiveFilters(next);
                      }}
                    >
                      {Object.values(activeFilters).every(Boolean)
                        ? "Clear"
                        : "All"}
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 space-y-2 text-xs">
                {Object.keys(activeFilters).map((filterName) => (
                  <label
                    key={filterName}
                    className="flex items-center gap-2 cursor-pointer font-medium hover:text-foreground/80"
                  >
                    <input
                      type="checkbox"
                      checked={activeFilters[filterName]}
                      onChange={(e) =>
                        setActiveFilters((prev) => ({
                          ...prev,
                          [filterName]: e.target.checked,
                        }))
                      }
                      className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer"
                    />
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-sm border-l-2 ${toneMap[events.find((evt) => evt.type === filterName)?.tone || "primary"]}`}
                    />
                    <span>{filterName}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Technicians */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Technicians</span>
                <div className="flex items-center gap-1.5">
                  {loadingEvents && (
                    <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  )}
                  {Object.keys(activeTechs).length > 1 && (
                    <button
                      type="button"
                      className="text-[10px] font-semibold normal-case text-primary hover:underline cursor-pointer"
                      onClick={() => {
                        const allOn = Object.values(activeTechs).every(Boolean);
                        const next: Record<string, boolean> = {};
                        for (const k of Object.keys(activeTechs)) {
                          next[k] = !allOn;
                        }
                        setActiveTechs(next);
                      }}
                    >
                      {Object.values(activeTechs).every(Boolean)
                        ? "Clear"
                        : "All"}
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 space-y-2 text-xs">
                {Object.keys(activeTechs).map((techName) => (
                  <label
                    key={techName}
                    className="flex items-center gap-2 cursor-pointer font-medium hover:text-foreground/80"
                  >
                    <input
                      type="checkbox"
                      checked={activeTechs[techName]}
                      onChange={(e) =>
                        setActiveTechs((prev) => ({
                          ...prev,
                          [techName]: e.target.checked,
                        }))
                      }
                      className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer"
                    />
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{techName}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Calendar Grid Sheet */}
        <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden bg-card">
          {/* Top Status Toggle Bar + View Switcher */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b bg-card px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {STATUS_FILTER_OPTIONS.map((opt) => {
                const isActive = statusFilter === opt.key;
                const count = statusCounts[opt.key];
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setStatusFilter(opt.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer border",
                      isActive
                        ? "bg-blue-50 text-blue-700 border-blue-200 shadow-xs dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                        : "bg-transparent text-muted-foreground border-transparent hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0 text-[10px] font-medium tabular-nums",
                        isActive
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-500/25 dark:text-blue-200"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 p-0.5 self-start sm:self-auto shrink-0">
              {(
                [
                  { id: "week", label: "Week", icon: Columns },
                  { id: "day", label: "Day", icon: CalendarIcon },
                  { id: "agenda", label: "Agenda", icon: List },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all cursor-pointer",
                    viewMode === id
                      ? "bg-background text-foreground shadow-xs border border-border/50"
                      : "text-muted-foreground border border-transparent hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {(loadingEvents || eventsError) && (
            <div className="flex items-center justify-between border-b bg-muted/10 px-4 py-2 text-xs">
              {loadingEvents ? (
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading scheduled events...
                </span>
              ) : (
                <span className="text-destructive font-medium">
                  {eventsError}
                </span>
              )}
            </div>
          )}

          {viewMode === "agenda" ? (
            <div className="divide-y divide-border/50 max-h-[680px] overflow-y-auto">
              {daysArray.map((dayColumn) => {
                const dayEvents = filterCalendarEventsForDay(
                  events,
                  dayColumn.dateStr,
                  activeFilters,
                  activeTechs,
                  statusFilter,
                ).sort((a, b) => a.start - b.start || a.title.localeCompare(b.title));
                const isToday = dayColumn.dateStr === todayStr;
                if (dayEvents.length === 0) return null;
                return (
                  <div key={dayColumn.dateStr} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-xs font-semibold uppercase tracking-wide",
                            isToday ? "text-primary" : "text-foreground/80",
                          )}
                        >
                          {dayColumn.dayName}, {dayColumn.dayNum}
                        </span>
                        {isToday && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 h-4 bg-primary/10 text-primary border-primary/25 font-medium"
                          >
                            Today
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {dayEvents.length}{" "}
                        {dayEvents.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {dayEvents.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => void handleEventClick(e)}
                          className={cn(
                            "w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border/60 border-l-4 px-3 py-2 text-xs transition-all cursor-pointer hover:shadow-xs",
                            toneMap[e.tone] || toneMap.primary,
                          )}
                        >
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                            <span className="inline-flex items-center gap-1 font-normal text-muted-foreground shrink-0 tabular-nums">
                              <Clock className="h-3 w-3" />
                              {formatHourLabel(e.start)} –{" "}
                              {formatHourLabel(e.start + Math.max(1, e.dur))}
                            </span>
                            <span className="font-medium text-foreground truncate">
                              {e.title}
                            </span>
                            <span className="inline-flex items-center gap-1 text-muted-foreground font-normal">
                              <Users className="h-3 w-3 shrink-0" />
                              {e.tech}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-background/80"
                            >
                              {e.type}
                            </Badge>
                            <StatusBadge tone={getStatusBadgeTone(e.status)}>
                              {e.status}
                            </StatusBadge>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {daysArray.every(
                (d) =>
                  filterCalendarEventsForDay(
                    events,
                    d.dateStr,
                    activeFilters,
                    activeTechs,
                    statusFilter,
                  ).length === 0,
              ) && (
                <div className="py-16 text-center space-y-2">
                  <CalendarDays className="h-8 w-8 mx-auto text-muted-foreground/50" />
                  <p className="text-sm font-semibold text-foreground">
                    No {statusFilter === "all" ? "" : statusFilter} events in this range
                  </p>
                  {statusFilter === "active" && statusCounts.completed > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="cursor-pointer mt-1"
                      onClick={() => setStatusFilter("completed")}
                    >
                      View {statusCounts.completed} completed
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : viewMode === "day" ? (
            <div>
              {/* Day Selector Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-b bg-muted/30 px-3 py-2">
                {daysArray.map((d) => {
                  const isSelected = d.dateStr === effectiveSelectedDayStr;
                  const isToday = d.dateStr === todayStr;
                  const cnt = filterCalendarEventsForDay(
                    events,
                    d.dateStr,
                    activeFilters,
                    activeTechs,
                    statusFilter,
                  ).length;
                  return (
                    <button
                      key={d.dateStr}
                      type="button"
                      onClick={() => setSelectedDayStr(d.dateStr)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium shrink-0 transition-colors cursor-pointer border",
                        isSelected
                          ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                          : isToday
                            ? "bg-muted/60 text-foreground border-border/80"
                            : "bg-background text-muted-foreground border-border/60 hover:bg-muted/50 hover:text-foreground",
                      )}
                    >
                      <span className="uppercase text-[11px] font-medium tracking-wide">
                        {d.dayName} {d.dayNum}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[10px] font-medium tabular-nums",
                          isSelected
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-500/25 dark:text-blue-200"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {cnt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Single-Day Spacious Timeline */}
              {(() => {
                const dayEvents = filterCalendarEventsForDay(
                  events,
                  effectiveSelectedDayStr,
                  activeFilters,
                  activeTechs,
                  statusFilter,
                );
                const positionedEvents = layoutDayEvents(dayEvents);
                const maxCols = positionedEvents.reduce(
                  (m, item) => Math.max(m, item.totalCols),
                  1,
                );
                const minCanvasWidth = Math.max(680, 64 + maxCols * 180);

                return (
                  <div className="overflow-x-auto">
                    <div
                      className="relative grid"
                      style={{
                        gridTemplateColumns: "64px 1fr",
                        minWidth: `${minCanvasWidth}px`,
                      }}
                    >
                      <div className="sticky left-0 z-20 border-r border-border/40 bg-card/95 backdrop-blur-sm">
                        {hours.map((h) => (
                          <div
                            key={h}
                            className="h-14 border-b border-border/30 pr-2 pt-1.5 text-right text-[10px] font-bold text-muted-foreground/80"
                          >
                            {formatHourLabel(h)}
                          </div>
                        ))}
                      </div>
                      <div className="relative">
                        {hours.map((h) => (
                          <div
                            key={h}
                            className="h-14 border-b border-border/30"
                          />
                        ))}
                        {positionedEvents.map(
                          ({
                            event: e,
                            colIndex,
                            totalCols,
                            startHour,
                            endHour,
                          }) => {
                            const top = (startHour - 8) * 56 + 2;
                            const height = Math.max(
                              36,
                              (endHour - startHour) * 56 - 4,
                            );
                            const widthPct = 100 / totalCols;
                            const leftPct = colIndex * widthPct;
                            return (
                              <div
                                key={e.id}
                                onClick={() => void handleEventClick(e)}
                                title={`${e.title} (${e.tech}) • ${formatHourLabel(e.start)} – ${formatHourLabel(e.start + e.dur)}`}
                                className={cn(
                                  "absolute rounded-lg border border-border/40 border-l-4 px-2.5 py-1.5 text-[11px] shadow-xs hover:shadow-md hover:z-30 transition-all overflow-hidden cursor-pointer hover:brightness-95",
                                  toneMap[e.tone] || toneMap.primary,
                                )}
                                style={{
                                  top,
                                  height,
                                  left: `calc(${leftPct}% + 3px)`,
                                  width: `calc(${widthPct}% - 6px)`,
                                }}
                              >
                                <div className="flex items-start justify-between gap-1.5">
                                  <span className="font-bold truncate text-foreground">
                                    {e.title}
                                  </span>
                                  <StatusBadge
                                    tone={getStatusBadgeTone(e.status)}
                                  >
                                    {e.status}
                                  </StatusBadge>
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] font-medium text-foreground/75">
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <Users className="h-2.5 w-2.5 shrink-0" />
                                    {e.tech}
                                  </span>
                                  <span className="truncate">
                                    {formatHourLabel(e.start)} –{" "}
                                    {formatHourLabel(e.start + e.dur)}
                                  </span>
                                </div>
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div
                style={{
                  minWidth: `${64 + Math.max(daysArray.length, 1) * 150}px`,
                }}
              >
                {/* Header Days Column */}
                <div
                  className="grid border-b bg-muted/25"
                  style={{
                    gridTemplateColumns: `64px repeat(${Math.max(daysArray.length, 1)}, minmax(150px, 1fr))`,
                  }}
                >
                  <div className="sticky left-0 z-20 h-14 flex items-center justify-center bg-muted/60 backdrop-blur-sm text-[11px] font-medium text-muted-foreground">
                    Hour
                  </div>
                  {daysArray.map((d) => {
                    const isToday = d.dateStr === todayStr;
                    const dayCount = filterCalendarEventsForDay(
                      events,
                      d.dateStr,
                      activeFilters,
                      activeTechs,
                      statusFilter,
                    ).length;
                    return (
                      <button
                        key={d.dateStr}
                        type="button"
                        onClick={() => openDayDrawer(d.dateStr)}
                        title={`View all ${dayCount} events for ${d.dayName} ${d.dayNum}`}
                        className={cn(
                          "border-l border-border/40 px-2 py-1.5 text-center text-xs flex flex-col justify-center items-center h-14 transition-colors cursor-pointer hover:bg-muted/50",
                          isToday && "bg-primary/[0.04]",
                        )}
                      >
                        <div
                          className={cn(
                            "font-medium uppercase text-[10px] tracking-wider",
                            isToday ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground",
                          )}
                        >
                          {d.dayName}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={cn(
                              "text-sm font-semibold tabular-nums inline-flex items-center justify-center",
                              isToday
                                ? "h-6 px-2 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                                : "text-foreground/90",
                            )}
                          >
                            {d.dayNum}
                          </span>
                          {dayCount > 0 && (
                            <span className="rounded-full bg-muted/80 px-1.5 py-0 text-[10px] font-medium text-muted-foreground tabular-nums">
                              {dayCount}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Hourly Grid Slots */}
                <div
                  className="relative grid"
                  style={{
                    gridTemplateColumns: `64px repeat(${Math.max(daysArray.length, 1)}, minmax(150px, 1fr))`,
                  }}
                >
                  {/* Hours Side column */}
                  <div className="sticky left-0 z-20 border-r border-border/40 bg-card/95 backdrop-blur-sm">
                    {hours.map((h) => (
                      <div
                        key={h}
                        className="h-14 border-b border-border/30 pr-2 pt-1.5 text-right text-[10px] font-normal text-muted-foreground tabular-nums"
                      >
                        {formatHourLabel(h)}
                      </div>
                    ))}
                  </div>

                  {/* Day Columns */}
                  {daysArray.map((dayColumn) => {
                    const isToday = dayColumn.dateStr === todayStr;
                    const dayEvents = filterCalendarEventsForDay(
                      events,
                      dayColumn.dateStr,
                      activeFilters,
                      activeTechs,
                      statusFilter,
                    );
                    const { visible, overflows } = layoutWeekDayEvents(
                      dayEvents,
                      2,
                    );

                    return (
                      <div
                        key={dayColumn.dateStr}
                        className={cn(
                          "relative border-l border-border/30",
                          isToday && "bg-primary/[0.025]",
                        )}
                      >
                        {/* Grid cells */}
                        {hours.map((h) => (
                          <div
                            key={h}
                            className="h-14 border-b border-border/30"
                          />
                        ))}

                        {/* Visible Event Cards (max 2 side-by-side per slot for readability) */}
                        {visible.map(
                          ({
                            event: e,
                            colIndex,
                            totalCols,
                            startHour,
                            endHour,
                          }) => {
                            const top = (startHour - 8) * 56 + 2;
                            const height = Math.max(
                              34,
                              (endHour - startHour) * 56 - 4,
                            );
                            const widthPct = 100 / totalCols;
                            const leftPct = colIndex * widthPct;

                            return (
                              <div
                                key={e.id}
                                onClick={() => void handleEventClick(e)}
                                title={`${e.title} (${e.tech}) • ${formatHourLabel(e.start)} – ${formatHourLabel(e.start + e.dur)}`}
                                className={`absolute rounded-md px-2 py-1.5 text-[10px] shadow-none hover:shadow-sm hover:z-30 transition-all ${toneMap[e.tone] || toneMap.primary} overflow-hidden cursor-pointer hover:brightness-[0.98]`}
                                style={{
                                  top,
                                  height,
                                  left: `calc(${leftPct}% + 2px)`,
                                  width: `calc(${widthPct}% - 4px)`,
                                }}
                              >
                                <div className="flex justify-between items-start gap-1">
                                  <div className="font-medium truncate text-foreground flex-1 leading-tight">
                                    {e.title}
                                  </div>
                                  <span
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full shrink-0 mt-0.5",
                                      e.status === "Completed" ||
                                        e.status === "Resolved"
                                        ? "bg-emerald-500"
                                        : e.status === "Cancelled"
                                          ? "bg-red-500"
                                          : e.status === "In Progress"
                                            ? "bg-purple-500 animate-pulse"
                                            : "bg-sky-500",
                                    )}
                                  />
                                </div>
                                <div className="font-normal text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <Users className="h-2.5 w-2.5 shrink-0" />
                                  <span className="truncate">{e.tech}</span>
                                </div>
                                <div className="text-muted-foreground font-normal mt-0.5 truncate tabular-nums">
                                  {formatHourLabel(e.start)} –{" "}
                                  {formatHourLabel(e.start + e.dur)}
                                </div>
                              </div>
                            );
                          },
                        )}

                        {/* Clean +N more Overflow Pills */}
                        {overflows.map((ov) => {
                          const top = (ov.startHour - 8) * 56 + (ov.endHour - ov.startHour) * 56 - 24;
                          return (
                            <button
                              key={ov.id}
                              type="button"
                              onClick={() =>
                                openDayDrawer(dayColumn.dateStr, ov.startHour)
                              }
                              className="absolute right-1.5 z-20 rounded-full border border-border bg-background/95 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium text-foreground/80 shadow-xs hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                              style={{ top: Math.max(4, top) }}
                            >
                              +{ov.hiddenEvents.length} more
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Day Schedule Overflow Drawer */}
      <DayScheduleDrawer
        open={Boolean(drawerDayStr)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDrawerDayStr(null);
            setDrawerHighlightHour(null);
          }
        }}
        dateStr={drawerDayStr}
        events={drawerEvents}
        highlightHour={drawerHighlightHour}
        onEventClick={(evt) => void handleEventClick(evt)}
        onAddEvent={() => {
          setEditingCalendarEvent(null);
          setIsAddEventOpen(true);
        }}
      />

      {/* Schedule / Edit Calendar Event Drawer */}
      <NewCalendarEventDrawer
        open={isAddEventOpen}
        onOpenChange={(nextOpen) => {
          setIsAddEventOpen(nextOpen);
          if (!nextOpen) setEditingCalendarEvent(null);
        }}
        editingEvent={editingCalendarEvent}
        onCreate={handleCreateEvent}
        onUpdate={handleUpdateCustomEvent}
      />

      {/* Service Request View & Office Closure Pop-up */}
      <ServiceRequestViewDialog
        open={isServiceDialogOpen}
        onOpenChange={setIsServiceDialogOpen}
        serviceRequest={viewServiceRequest}
        technicians={technicianOptions}
        onServiceUpdated={setViewServiceRequest}
        onMutated={refetch}
        onViewCustomerProfile={(customerId) => {
          router.navigate({ to: `/customers/${customerId}` });
        }}
      />

      {/* Complaint View Pop-up */}
      <CalendarComplaintViewDialog
        open={isComplaintDialogOpen}
        onOpenChange={setIsComplaintDialogOpen}
        complaint={viewComplaint}
        technicians={technicianOptions}
        onComplaintUpdated={setViewComplaint}
        onMutated={refetch}
        onViewCustomerProfile={(customerId) => {
          router.navigate({ to: `/customers/${customerId}` });
        }}
      />

      {/* AMC Visit View Pop-up */}
      <CalendarAmcVisitViewDialog
        open={isAmcDialogOpen}
        onOpenChange={setIsAmcDialogOpen}
        event={viewAmcEvent}
        technicians={technicianOptions}
        onMutated={refetch}
        onViewCustomerProfile={(customerId) => {
          router.navigate({ to: `/customers/${customerId}` });
        }}
      />

      {/* Custom Calendar Event View Pop-up */}
      <CalendarEventViewDialog
        open={isCustomEventDialogOpen}
        onOpenChange={setIsCustomEventDialogOpen}
        event={viewCustomEvent}
        onStatusChange={handleCustomEventStatusChange}
        onEdit={(evt) => {
          setEditingCalendarEvent(evt);
          setIsAddEventOpen(true);
        }}
        onDelete={handleCustomEventDelete}
      />
    </AppShell>
  );
}
