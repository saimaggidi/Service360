import type { CalendarEvent, CalendarEventStatus } from "@/types/calendar.types";
import type { MasterOptionItem } from "@/types/masters.types";
import type { StaffOption } from "@/types/staff.types";
import {
  getMasterOptionId,
  getMasterOptionLabel,
} from "./calendar-option-utils.ts";

export type CalendarStatusFilter =
  | "active"
  | "assigned"
  | "upcoming"
  | "completed"
  | "all";

export type CalendarViewMode = "week" | "day" | "agenda";

const ASSIGNED_STATUSES = new Set<CalendarEventStatus>([
  "Assigned",
  "In Progress",
]);

const UPCOMING_STATUSES = new Set<CalendarEventStatus>([
  "Pending",
  "Upcoming",
  "Scheduled",
  "Open",
]);

const COMPLETED_STATUSES = new Set<CalendarEventStatus>([
  "Completed",
  "Resolved",
]);

export function matchesCalendarStatusFilter(
  status: CalendarEventStatus,
  filter: CalendarStatusFilter,
): boolean {
  switch (filter) {
    case "all":
      return true;
    case "assigned":
      return ASSIGNED_STATUSES.has(status);
    case "upcoming":
      return UPCOMING_STATUSES.has(status);
    case "completed":
      return COMPLETED_STATUSES.has(status);
    case "active":
    default:
      return ASSIGNED_STATUSES.has(status) || UPCOMING_STATUSES.has(status);
  }
}

export function getCalendarEventPriorityScore(
  status: CalendarEventStatus,
): number {
  if (status === "In Progress") return 0;
  if (status === "Assigned") return 1;
  if (status === "Scheduled" || status === "Upcoming") return 2;
  if (status === "Pending" || status === "Open") return 3;
  if (status === "Completed" || status === "Resolved") return 4;
  return 5;
}

export function normalizeCalendarCategoryKey(category?: string | null): string {
  const trimmed = category?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "Uncategorized";
}

export function normalizeCalendarTechKey(tech?: string | null): string {
  const trimmed = tech?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "Unassigned";
}

export function filterCalendarEventsForDay(
  events: CalendarEvent[],
  dateStr: string,
  activeFilters: Record<string, boolean>,
  activeTechs: Record<string, boolean>,
  statusFilter: CalendarStatusFilter = "all",
): CalendarEvent[] {
  return events.filter((evt) => {
    if (evt.dateStr !== dateStr) return false;
    if (!matchesCalendarStatusFilter(evt.status, statusFilter)) return false;
    const catKey = normalizeCalendarCategoryKey(evt.type);
    const techKey = normalizeCalendarTechKey(evt.tech);
    return (activeFilters[catKey] ?? true) && (activeTechs[techKey] ?? true);
  });
}

export function countEventsByStatusFilter(
  events: CalendarEvent[],
  activeFilters: Record<string, boolean>,
  activeTechs: Record<string, boolean>,
  visibleDateSet?: Set<string>,
): Record<CalendarStatusFilter, number> {
  const counts: Record<CalendarStatusFilter, number> = {
    active: 0,
    assigned: 0,
    upcoming: 0,
    completed: 0,
    all: 0,
  };
  for (const evt of events) {
    if (visibleDateSet && !visibleDateSet.has(evt.dateStr)) continue;
    const catKey = normalizeCalendarCategoryKey(evt.type);
    const techKey = normalizeCalendarTechKey(evt.tech);
    if (!((activeFilters[catKey] ?? true) && (activeTechs[techKey] ?? true))) {
      continue;
    }
    counts.all++;
    if (matchesCalendarStatusFilter(evt.status, "active")) counts.active++;
    if (matchesCalendarStatusFilter(evt.status, "assigned")) counts.assigned++;
    if (matchesCalendarStatusFilter(evt.status, "upcoming")) counts.upcoming++;
    if (matchesCalendarStatusFilter(evt.status, "completed")) counts.completed++;
  }
  return counts;
}

export function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return "12:00 AM";
  if (normalized === 12) return "12:00 PM";
  return normalized > 12 ? `${normalized - 12}:00 PM` : `${normalized}:00 AM`;
}

export interface PositionedCalendarEvent {
  event: CalendarEvent;
  colIndex: number;
  totalCols: number;
  startHour: number;
  endHour: number;
}

export function layoutDayEvents(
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

export interface OverflowBadgePlacement {
  id: string;
  startHour: number;
  endHour: number;
  hiddenEvents: CalendarEvent[];
}

export interface WeekDayLayoutResult {
  visible: PositionedCalendarEvent[];
  overflows: OverflowBadgePlacement[];
}

/**
 * Limits each overlapping time cluster on the Week grid to at most `maxVisible`
 * readable side-by-side cards (prioritizing active/in-progress jobs). Remaining
 * events collapse into a single clickable `+N more` pill anchored at the cluster.
 */
export function layoutWeekDayEvents(
  dayEvents: CalendarEvent[],
  maxVisible = 2,
): WeekDayLayoutResult {
  if (dayEvents.length === 0) return { visible: [], overflows: [] };

  const sorted = [...dayEvents].sort(
    (a, b) =>
      a.start - b.start ||
      getCalendarEventPriorityScore(a.status) -
        getCalendarEventPriorityScore(b.status) ||
      b.dur - a.dur ||
      a.title.localeCompare(b.title),
  );

  const items = sorted.map((event) => {
    const startHour = Math.max(8, Math.min(19, event.start));
    const endHour = Math.min(
      20,
      Math.max(startHour + 1, startHour + event.dur),
    );
    return { event, startHour, endHour };
  });

  const visible: PositionedCalendarEvent[] = [];
  const overflows: OverflowBadgePlacement[] = [];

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

    const cluster = items.slice(clusterStart, clusterEndIdx);
    const prioritized = [...cluster].sort(
      (a, b) =>
        getCalendarEventPriorityScore(a.event.status) -
          getCalendarEventPriorityScore(b.event.status) ||
        a.startHour - b.startHour ||
        a.event.title.localeCompare(b.event.title),
    );

    const shown = prioritized.slice(0, maxVisible);
    const hidden = prioritized.slice(maxVisible);
    const totalCols = Math.max(1, shown.length);

    shown.forEach((item, idx) => {
      visible.push({
        event: item.event,
        colIndex: idx,
        totalCols,
        startHour: item.startHour,
        endHour: item.endHour,
      });
    });

    if (hidden.length > 0) {
      const minStart = Math.min(...hidden.map((h) => h.startHour));
      const maxEnd = Math.max(...hidden.map((h) => h.endHour));
      overflows.push({
        id: `overflow-${minStart}-${clusterStart}`,
        startHour: minStart,
        endHour: maxEnd,
        hiddenEvents: hidden.map((h) => h.event),
      });
    }

    clusterStart = clusterEndIdx;
  }

  return { visible, overflows };
}

export function resolveEditingCategoryLabel(
  editingEvent: CalendarEvent,
  categories: MasterOptionItem[],
): string {
  if (editingEvent.categoryId) {
    const byId = categories.find(
      (c) => getMasterOptionId(c) === editingEvent.categoryId,
    );
    if (byId) return getMasterOptionLabel(byId);
  }
  const normalizedType = editingEvent.type.trim().toLowerCase();
  const byLabel = categories.find(
    (c) => getMasterOptionLabel(c).toLowerCase() === normalizedType,
  );
  return byLabel ? getMasterOptionLabel(byLabel) : editingEvent.type;
}

export function resolveEditingTechId(
  editingEvent: CalendarEvent,
  technicians: StaffOption[],
): string {
  if (editingEvent.techId) {
    const byId = technicians.find((t) => t.id === editingEvent.techId);
    if (byId) return byId.id;
  }
  const normalizedTech = editingEvent.tech.trim().toLowerCase();
  const byName = technicians.find(
    (t) => t.name.trim().toLowerCase() === normalizedTech,
  );
  return byName?.id || editingEvent.techId || "";
}
