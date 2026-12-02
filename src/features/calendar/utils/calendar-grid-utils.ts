import type { CalendarEvent } from "@/types/calendar.types";
import type { MasterOptionItem } from "@/types/masters.types";
import type { StaffOption } from "@/types/staff.types";
import {
  getMasterOptionId,
  getMasterOptionLabel,
} from "./calendar-option-utils.ts";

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
): CalendarEvent[] {
  return events.filter((evt) => {
    if (evt.dateStr !== dateStr) return false;
    const catKey = normalizeCalendarCategoryKey(evt.type);
    const techKey = normalizeCalendarTechKey(evt.tech);
    return (activeFilters[catKey] ?? true) && (activeTechs[techKey] ?? true);
  });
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
