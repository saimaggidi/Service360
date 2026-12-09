import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyLeaveToMonthDays,
  applySundayWeekOffToggle,
  applyWeekdayWeekOffToggle,
  buildMonthAttendanceCalendar,
  computeMonthlyAttendanceSummary,
  formatMinutesToHours,
  markDayAsWeekOff,
  removeWeekOff,
  rescheduleWeekOff,
  updateLeaveStatusInMonthDays,
} from "./staff-attendance-mock.ts";

describe("staff-attendance-mock helpers", () => {
  it("computes monthly working days, week offs, leaves, and average working hours without pre-selecting future Sundays", () => {
    const days = buildMonthAttendanceCalendar(2026, 11, "2026-12-08"); // Dec 2026
    const summary = computeMonthlyAttendanceSummary(days, "2026-12-08");

    assert.equal(days.length, 31);
    assert.equal(summary.weekOffDays, 1); // Only past Sunday Dec 6; future Sundays stay Upcoming
    assert.equal(summary.upcomingWeekOffs, 0);
    assert.equal(summary.nextWeekOffDate, null);
    assert.equal(summary.leaveDays, 1); // Dec 4
    assert.ok(summary.presentDays >= 5);
    assert.ok(summary.avgWorkingMinutes > 400);
    assert.equal(formatMinutesToHours(summary.avgWorkingMinutes).includes("h "), true);
  });

  it("marks an upcoming working day as Week Off, moves it to another date, and can remove it", () => {
    const days = buildMonthAttendanceCalendar(2026, 11, "2026-12-08");
    const withWo = markDayAsWeekOff(days, "2026-12-13");
    assert.equal(withWo.find((d) => d.date === "2026-12-13")?.status, "Week Off");

    const moved = rescheduleWeekOff(
      withWo,
      "2026-12-13",
      "2026-12-14",
      "Covering urgent AMC visit",
      "2026-12-08",
    );

    const oldDay = moved.find((d) => d.date === "2026-12-13");
    const newDay = moved.find((d) => d.date === "2026-12-14");

    assert.equal(oldDay?.status, "Upcoming");
    assert.equal(newDay?.status, "Week Off");
    assert.equal(newDay?.weekOffMovedFrom, "2026-12-13");
    assert.equal(newDay?.weekOffMovedReason, "Covering urgent AMC visit");

    const summary = computeMonthlyAttendanceSummary(moved, "2026-12-08");
    assert.equal(summary.weekOffDays, 2);
    assert.equal(summary.nextWeekOffDate, "2026-12-14");

    const removed = removeWeekOff(moved, "2026-12-14", "2026-12-08");
    assert.equal(removed.find((d) => d.date === "2026-12-14")?.status, "Upcoming");
  });

  it("tags future dates in the calendar when leave is applied and restores them if rejected", () => {
    const days = buildMonthAttendanceCalendar(2026, 11, "2026-12-08");
    const tagged = applyLeaveToMonthDays(
      days,
      "LR-TEST-1",
      "Casual Leave",
      "Family trip",
      "2026-12-15",
      "2026-12-16",
      "Pending",
    );

    assert.equal(tagged.find((d) => d.date === "2026-12-15")?.status, "Leave");
    assert.equal(tagged.find((d) => d.date === "2026-12-15")?.leaveStatus, "Pending");
    assert.equal(tagged.find((d) => d.date === "2026-12-16")?.status, "Leave");

    const rejected = updateLeaveStatusInMonthDays(tagged, "LR-TEST-1", "Rejected", "2026-12-08");
    assert.equal(rejected.find((d) => d.date === "2026-12-15")?.status, "Upcoming");
    assert.equal(rejected.find((d) => d.date === "2026-12-16")?.status, "Upcoming");
  });

  it("toggles upcoming Sundays as Week Off when Sunday Week Off is enabled or disabled", () => {
    const days = buildMonthAttendanceCalendar(2026, 11, "2026-12-08");
    const enabled = applySundayWeekOffToggle(days, true, "2026-12-08");
    assert.equal(enabled.find((d) => d.date === "2026-12-13")?.status, "Week Off");
    assert.equal(enabled.find((d) => d.date === "2026-12-20")?.status, "Week Off");
    assert.equal(enabled.find((d) => d.date === "2026-12-27")?.status, "Week Off");

    const disabled = applySundayWeekOffToggle(enabled, false, "2026-12-08");
    assert.equal(disabled.find((d) => d.date === "2026-12-13")?.status, "Upcoming");
    assert.equal(disabled.find((d) => d.date === "2026-12-20")?.status, "Upcoming");
    assert.equal(disabled.find((d) => d.date === "2026-12-27")?.status, "Upcoming");
  });

  it("switches full-month week offs when selecting Monday (weekdayIndex 0) with toggle on", () => {
    const days = buildMonthAttendanceCalendar(2026, 11, "2026-12-08");
    const sundaysOn = applyWeekdayWeekOffToggle(days, true, 6, "2026-12-08");
    assert.equal(sundaysOn.find((d) => d.date === "2026-12-13")?.status, "Week Off");

    const mondaysOn = applyWeekdayWeekOffToggle(sundaysOn, true, 0, "2026-12-08");
    assert.equal(mondaysOn.find((d) => d.date === "2026-12-13")?.status, "Upcoming");
    assert.equal(mondaysOn.find((d) => d.date === "2026-12-14")?.status, "Week Off");
    assert.equal(mondaysOn.find((d) => d.date === "2026-12-21")?.status, "Week Off");
    assert.equal(mondaysOn.find((d) => d.date === "2026-12-28")?.status, "Week Off");
  });
});
