import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { CalendarEvent } from "../../types/calendar.types.ts";
import type { MasterOptionItem } from "../../types/masters.types.ts";
import type { StaffOption } from "../../types/staff.types.ts";
import {
  filterCalendarEventsForDay,
  formatHourLabel,
  layoutDayEvents,
  normalizeCalendarCategoryKey,
  normalizeCalendarTechKey,
  resolveEditingCategoryLabel,
  resolveEditingTechId,
} from "./utils/calendar-grid-utils.ts";

function makeEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: "evt-1",
    code: "EVT00001",
    sourceType: "calendar_event",
    sourceId: "evt-1",
    customerId: null,
    dateStr: "2026-12-02",
    start: 10,
    dur: 2,
    title: "Test Event",
    tone: "indigo",
    tech: "Arjun",
    techId: "tech-1",
    type: "Installation",
    categoryId: "cat-1",
    status: "Scheduled",
    remarks: null,
    rescheduleReason: null,
    completedAt: null,
    ...overrides,
  };
}

describe("Calendar Grid, Filtering & Edit Matching Helpers", () => {
  it("normalizes empty/whitespace technician and category keys and keeps unassigned events visible", () => {
    assert.equal(normalizeCalendarTechKey(""), "Unassigned");
    assert.equal(normalizeCalendarTechKey("   "), "Unassigned");
    assert.equal(normalizeCalendarTechKey(null), "Unassigned");
    assert.equal(normalizeCalendarTechKey("Sai"), "Sai");

    assert.equal(normalizeCalendarCategoryKey(""), "Uncategorized");
    assert.equal(normalizeCalendarCategoryKey("  "), "Uncategorized");
    assert.equal(normalizeCalendarCategoryKey("AMC Visits"), "AMC Visits");

    const events: CalendarEvent[] = [
      makeEvent({ id: "1", tech: "", type: "" }),
      makeEvent({ id: "2", tech: "Unassigned", type: "Complaints" }),
      makeEvent({ id: "3", tech: "Sai", type: "AMC Visits" }),
    ];

    // Unseen filter keys default to visible
    const allVisible = filterCalendarEventsForDay(events, "2026-12-02", {}, {});
    assert.equal(allVisible.length, 3);

    // Toggling Unassigned off hides both empty-string and explicit Unassigned events
    const hideUnassigned = filterCalendarEventsForDay(
      events,
      "2026-12-02",
      {},
      { Unassigned: false, Sai: true },
    );
    assert.deepEqual(
      hideUnassigned.map((e) => e.id),
      ["3"],
    );
  });

  it("formats 12-hour labels accurately including 12:00 PM and 12:00 AM", () => {
    assert.equal(formatHourLabel(0), "12:00 AM");
    assert.equal(formatHourLabel(8), "8:00 AM");
    assert.equal(formatHourLabel(12), "12:00 PM");
    assert.equal(formatHourLabel(13), "1:00 PM");
    assert.equal(formatHourLabel(20), "8:00 PM");
  });

  it("lays out overlapping concurrent events side-by-side without overlapping columns", () => {
    const dayEvents: CalendarEvent[] = [
      makeEvent({ id: "a", title: "A", start: 10, dur: 2 }),
      makeEvent({ id: "b", title: "B", start: 11, dur: 2 }),
      makeEvent({ id: "c", title: "C", start: 14, dur: 1 }),
    ];
    const positioned = layoutDayEvents(dayEvents);
    assert.equal(positioned.length, 3);

    const a = positioned.find((p) => p.event.id === "a")!;
    const b = positioned.find((p) => p.event.id === "b")!;
    const c = positioned.find((p) => p.event.id === "c")!;

    assert.equal(a.totalCols, 2);
    assert.equal(b.totalCols, 2);
    assert.notEqual(a.colIndex, b.colIndex);
    // Non-overlapping later event keeps full width
    assert.equal(c.totalCols, 1);
    assert.equal(c.colIndex, 0);
  });

  it("preserves categoryId and techId when editing even if master option labels differ", () => {
    const categories: MasterOptionItem[] = [
      { id: "cat-1", name: "RO Installation & Setup" },
      { id: "cat-2", name: "Complaints" },
    ];
    const technicians: StaffOption[] = [
      { id: "tech-1", name: "Arjun Rao" },
      { id: "tech-2", name: "Sai Kumar" },
    ];

    const evt = makeEvent({
      categoryId: "cat-1",
      type: "Installation",
      techId: "tech-1",
      tech: "Arjun",
    });

    assert.equal(
      resolveEditingCategoryLabel(evt, categories),
      "RO Installation & Setup",
    );
    assert.equal(resolveEditingTechId(evt, technicians), "tech-1");

    // Fallback to case-insensitive name match when techId is missing
    const evtNoId = makeEvent({
      categoryId: null,
      type: "complaints",
      techId: null,
      tech: "sai kumar",
    });
    assert.equal(
      resolveEditingCategoryLabel(evtNoId, categories),
      "Complaints",
    );
    assert.equal(resolveEditingTechId(evtNoId, technicians), "tech-2");
  });
});
