import { useRouter, useSearch } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useCalendar } from "@/features/calendar/hooks/useCalendar";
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
import {
  NewCalendarEventDrawer,
  type NewCalendarEventInput,
} from "./NewCalendarEventDrawer";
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
  Users,
  Loader2,
} from "lucide-react";

const hours = Array.from({ length: 12 }, (_, i) => i + 8);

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

function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return "12:00 AM";
  if (normalized === 12) return "12:00 PM";
  return normalized > 12 ? `${normalized - 12}:00 PM` : `${normalized}:00 AM`;
}

interface PositionedCalendarEvent {
  event: CalendarEvent;
  colIndex: number;
  totalCols: number;
  startHour: number;
  endHour: number;
}

function layoutDayEvents(
  dayEvents: CalendarEvent[],
): PositionedCalendarEvent[] {
  if (dayEvents.length === 0) return [];
  const sorted = [...dayEvents].sort(
    (a, b) =>
      a.start - b.start || b.dur - a.dur || a.title.localeCompare(b.title),
  );

  const items: PositionedCalendarEvent[] = sorted.map((event) => {
    const startHour = Math.max(8, Math.min(19, event.start));
    const endHour = Math.min(
      20,
      Math.max(startHour + 1, startHour + event.dur),
    );
    return { event, colIndex: 0, totalCols: 1, startHour, endHour };
  });

  // Partition into overlapping clusters so non-overlapping events still get full width
  let clusterStart = 0;
  while (clusterStart < items.length) {
    let clusterEndHour = items[clusterStart].endHour;
    let clusterEndIdx = clusterStart + 1;
    while (
      clusterEndIdx < items.length &&
      items[clusterEndIdx].startHour < clusterEndHour
    ) {
      clusterEndHour = Math.max(clusterEndHour, items[clusterEndIdx].endHour);
      clusterEndIdx++;
    }

    const colEndHours: number[] = [];
    for (let i = clusterStart; i < clusterEndIdx; i++) {
      let placedCol = colEndHours.findIndex(
        (endH) => endH <= items[i].startHour,
      );
      if (placedCol === -1) {
        placedCol = colEndHours.length;
        colEndHours.push(items[i].endHour);
      } else {
        colEndHours[placedCol] = items[i].endHour;
      }
      items[i].colIndex = placedCol;
    }

    const totalCols = Math.max(1, colEndHours.length);
    for (let i = clusterStart; i < clusterEndIdx; i++) {
      items[i].totalCols = totalCols;
    }
    clusterStart = clusterEndIdx;
  }

  return items;
}

const toneMap: Record<string, string> = {
  indigo:
    "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-l-indigo-500",
  amber:
    "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-l-amber-500",
  rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-l-rose-500",
  emerald:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-l-emerald-500",
  info: "bg-info/15 text-info border-l-info",
  primary: "bg-primary/10 text-primary border-l-primary",
  destructive: "bg-destructive/15 text-destructive border-l-destructive",
  success: "bg-success/15 text-success border-l-success",
  warning: "bg-warning/25 text-warning-foreground border-l-warning",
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

  // Calendar Dates state (default to current week)
  const defaultWeek = useMemo(() => getDefaultWeekRange(), []);
  const [fromDate, setFromDate] = useState(defaultWeek.fromDate);
  const [toDate, setToDate] = useState(defaultWeek.toDate);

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
  const [activeFilters, setActiveFilters] = useState<Record<string, boolean>>(
    {},
  );
  const [activeTechs, setActiveTechs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveFilters((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const evt of events) {
        if (evt.type && !(evt.type in next)) {
          next[evt.type] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    setActiveTechs((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const evt of events) {
        if (evt.tech && !(evt.tech in next)) {
          next[evt.tech] = true;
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

  // Calculate dynamic list of days
  const daysArray = useMemo(() => {
    if (!fromDate || !toDate) return [];
    const start = new Date(fromDate);
    const end = new Date(toDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return [];
    }

    const list = [];
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const curr = new Date(start);
    let count = 0;
    while (curr <= end && count < 31) {
      list.push({
        dayName: weekdays[curr.getDay()],
        dayNum: curr.getDate(),
        dateStr: curr.toISOString().split("T")[0],
      });
      curr.setDate(curr.getDate() + 1);
      count++;
    }
    return list;
  }, [fromDate, toDate]);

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
      subtitle={formattedSubtitle}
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
            className="cursor-pointer font-semibold"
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
            className="cursor-pointer font-bold gap-1 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white shadow-sm"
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
              <div className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Date Range Filter
              </div>
              <div className="space-y-2 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-foreground/70 uppercase">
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
                  <label className="text-[10px] font-bold text-foreground/70 uppercase">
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
                {loadingEvents && (
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                )}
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
                {loadingEvents && (
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                )}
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
          {(loadingEvents || eventsError) && (
            <div className="flex items-center justify-between border-b bg-muted/20 px-4 py-2 text-xs">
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
          <div className="overflow-x-auto">
            <div
              style={{
                minWidth: `${64 + Math.max(daysArray.length, 1) * 140}px`,
              }}
            >
              {/* Header Days Column */}
              <div
                className="grid border-b bg-muted/40 font-bold"
                style={{
                  gridTemplateColumns: `64px repeat(${Math.max(daysArray.length, 1)}, minmax(140px, 1fr))`,
                }}
              >
                <div className="sticky left-0 z-20 h-12 flex items-center justify-center bg-muted/95 backdrop-blur-sm text-xs text-muted-foreground">
                  Hour
                </div>
                {daysArray.map((d) => (
                  <div
                    key={d.dateStr}
                    className="border-l border-border/40 p-2 text-center text-xs flex flex-col justify-center items-center h-12"
                  >
                    <div className="text-muted-foreground font-black uppercase text-[10px] tracking-wide">
                      {d.dayName}
                    </div>
                    <div className="text-sm font-black text-foreground">
                      {d.dayNum}
                    </div>
                  </div>
                ))}
              </div>

              {/* Hourly Grid Slots */}
              <div
                className="relative grid"
                style={{
                  gridTemplateColumns: `64px repeat(${Math.max(daysArray.length, 1)}, minmax(140px, 1fr))`,
                }}
              >
                {/* Hours Side column */}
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

                {/* Day Columns */}
                {daysArray.map((dayColumn) => {
                  // Filter events falling on this date, category and tech
                  const dayEvents = events.filter(
                    (e) =>
                      e.dateStr === dayColumn.dateStr &&
                      activeFilters[e.type] &&
                      activeTechs[e.tech],
                  );
                  const positionedEvents = layoutDayEvents(dayEvents);

                  return (
                    <div
                      key={dayColumn.dateStr}
                      className="relative border-l border-border/30"
                    >
                      {/* Grid cells */}
                      {hours.map((h) => (
                        <div
                          key={h}
                          className="h-14 border-b border-border/30"
                        />
                      ))}

                      {/* Event Cards Placement */}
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
                            32,
                            (endHour - startHour) * 56 - 4,
                          );
                          const widthPct = 100 / totalCols;
                          const leftPct = colIndex * widthPct;

                          return (
                            <div
                              key={e.id}
                              onClick={() => void handleEventClick(e)}
                              title={`${e.title} (${e.tech}) • ${formatHourLabel(e.start)} – ${formatHourLabel(e.start + e.dur)}`}
                              className={`absolute rounded-lg border-l-4 px-2 py-1.5 text-[10px] shadow-sm hover:shadow-md hover:z-10 transition-all ${toneMap[e.tone] || toneMap.primary} overflow-hidden cursor-pointer hover:brightness-95`}
                              style={{
                                top,
                                height,
                                left: `calc(${leftPct}% + 2px)`,
                                width: `calc(${widthPct}% - 4px)`,
                              }}
                            >
                              <div className="flex justify-between items-start gap-1">
                                <div className="font-bold truncate text-foreground/90 flex-1">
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
                                          : "bg-blue-500",
                                  )}
                                />
                              </div>
                              <div className="font-semibold text-foreground/60 flex items-center gap-1 mt-0.5">
                                <Users className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">{e.tech}</span>
                              </div>
                              <div className="opacity-70 font-semibold mt-0.5 truncate">
                                {formatHourLabel(e.start)} –{" "}
                                {formatHourLabel(e.start + e.dur)}
                              </div>
                            </div>
                          );
                        },
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      </div>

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
