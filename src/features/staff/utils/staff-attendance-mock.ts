import type {
  AttendanceDayRecord,
  LeaveBalanceItem,
  LeaveRequestItem,
  MonthlyAttendanceSummary,
} from "../types/staff-attendance.types.ts";

export function formatMinutesToHours(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toIsoDate(year: number, monthIndex0: number, day: number): string {
  return `${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`;
}

export function getMonthDaysCount(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

/**
 * Returns 0 = Monday .. 6 = Sunday for calendar grid alignment.
 */
export function getMondayFirstWeekday(year: number, monthIndex0: number, day: number): number {
  const jsDay = new Date(year, monthIndex0, day).getDay(); // 0 = Sun .. 6 = Sat
  return (jsDay + 6) % 7;
}

/**
 * Generates deterministic attendance, break, leave, and pre-scheduled week-off records
 * for any requested month so previous, current, and future months render realistically.
 */
export function buildMonthAttendanceCalendar(
  year: number,
  monthIndex0: number,
  referenceTodayIso: string,
): AttendanceDayRecord[] {
  const totalDays = getMonthDaysCount(year, monthIndex0);
  const records: AttendanceDayRecord[] = [];

  for (let day = 1; day <= totalDays; day += 1) {
    const date = toIsoDate(year, monthIndex0, day);
    const weekdayIndex = getMondayFirstWeekday(year, monthIndex0, day); // 0=Mon..6=Sun
    const isToday = date === referenceTodayIso;
    const isFuture = date > referenceTodayIso;
    const isSunday = weekdayIndex === 6;

    if (isSunday && !isFuture) {
      records.push({
        date,
        dayOfMonth: day,
        weekdayIndex,
        isToday,
        isFuture,
        status: "Week Off",
        breaks: [],
        totalBreakMinutes: 0,
        grossMinutes: 0,
        netMinutes: 0,
      });
      continue;
    }

    if (isToday) {
      records.push({
        date,
        dayOfMonth: day,
        weekdayIndex,
        isToday: true,
        isFuture: false,
        status: "Present",
        loginTime: "09:32 AM",
        location: "Main Hub · Banjara Hills",
        breaks: [
          {
            id: `brk-${date}-1`,
            type: "Lunch",
            requestedAt: "01:10 PM",
            requestStatus: "Approved",
            startAt: "01:15 PM",
            endAt: "01:55 PM",
            durationMinutes: 40,
          },
        ],
        totalBreakMinutes: 40,
        grossMinutes: 340,
        netMinutes: 300,
      });
      continue;
    }

    if (isFuture) {
      records.push({
        date,
        dayOfMonth: day,
        weekdayIndex,
        isToday: false,
        isFuture: true,
        status: "Upcoming",
        breaks: [],
        totalBreakMinutes: 0,
        grossMinutes: 0,
        netMinutes: 0,
      });
      continue;
    }

    // Deterministic historical day patterns
    if (day === 4 || day === 19) {
      records.push({
        date,
        dayOfMonth: day,
        weekdayIndex,
        isToday: false,
        isFuture: false,
        status: "Leave",
        leaveType: "Full Day Leave",
        leaveReason: day === 4 ? "Personal work" : "Unable to attend shift",
        breaks: [],
        totalBreakMinutes: 0,
        grossMinutes: 0,
        netMinutes: 0,
      });
      continue;
    }

    if (day === 7) {
      records.push({
        date,
        dayOfMonth: day,
        weekdayIndex,
        isToday: false,
        isFuture: false,
        status: "Late",
        loginTime: "10:12 AM",
        logoutTime: "06:45 PM",
        location: "Field · Madhapur Zone",
        breaks: [
          {
            id: `brk-${date}-1`,
            type: "Lunch",
            requestedAt: "01:25 PM",
            requestStatus: "Approved",
            startAt: "01:30 PM",
            endAt: "02:10 PM",
            durationMinutes: 40,
          },
        ],
        totalBreakMinutes: 40,
        grossMinutes: 513,
        netMinutes: 473,
      });
      continue;
    }

    if (day === 16) {
      records.push({
        date,
        dayOfMonth: day,
        weekdayIndex,
        isToday: false,
        isFuture: false,
        status: "Half Day",
        loginTime: "09:30 AM",
        logoutTime: "01:45 PM",
        location: "Field · Jubilee Hills",
        breaks: [
          {
            id: `brk-${date}-1`,
            type: "Short Break",
            requestedAt: "11:20 AM",
            requestStatus: "Approved",
            startAt: "11:22 AM",
            endAt: "11:37 AM",
            durationMinutes: 15,
          },
        ],
        totalBreakMinutes: 15,
        grossMinutes: 255,
        netMinutes: 240,
      });
      continue;
    }

    const breakMins = day % 3 === 0 ? 45 : 35;
    const netMins = day % 2 === 0 ? 510 : 495;
    records.push({
      date,
      dayOfMonth: day,
      weekdayIndex,
      isToday: false,
      isFuture: false,
      status: "Present",
      loginTime: day % 2 === 0 ? "09:28 AM" : "09:34 AM",
      logoutTime: day % 2 === 0 ? "06:33 PM" : "06:24 PM",
      location: day % 2 === 0 ? "Field · Gachibowli" : "Main Hub · Service Bay",
      breaks: [
        {
          id: `brk-${date}-1`,
          type: "Lunch",
          requestedAt: "01:12 PM",
          requestStatus: "Approved",
          startAt: "01:15 PM",
          endAt: day % 3 === 0 ? "02:00 PM" : "01:50 PM",
          durationMinutes: breakMins,
        },
      ],
      totalBreakMinutes: breakMins,
      grossMinutes: netMins + breakMins,
      netMinutes: netMins,
    });
  }

  return records;
}

export function computeMonthlyAttendanceSummary(
  days: AttendanceDayRecord[],
  referenceTodayIso: string,
): MonthlyAttendanceSummary {
  let scheduledWorkingDays = 0;
  let presentDays = 0;
  let lateDays = 0;
  let weekOffDays = 0;
  let upcomingWeekOffs = 0;
  let nextWeekOffDate: string | null = null;
  let leaveDays = 0;
  let absentDays = 0;
  let totalNetMinutes = 0;
  let totalBreakMinutes = 0;
  let workedDaysWithHours = 0;

  for (const d of days) {
    if (d.status === "Week Off") {
      weekOffDays += 1;
      if (d.date >= referenceTodayIso) {
        upcomingWeekOffs += 1;
        if (!nextWeekOffDate || d.date < nextWeekOffDate) {
          nextWeekOffDate = d.date;
        }
      }
      continue;
    }

    scheduledWorkingDays += 1;

    if (d.status === "Present" || d.status === "Late" || d.status === "Half Day") {
      presentDays += 1;
      if (d.status === "Late") lateDays += 1;
      if (d.netMinutes > 0) {
        totalNetMinutes += d.netMinutes;
        totalBreakMinutes += d.totalBreakMinutes;
        workedDaysWithHours += 1;
      }
    } else if (d.status === "Leave") {
      leaveDays += 1;
    } else if (d.status === "Absent") {
      absentDays += 1;
    }
  }

  return {
    scheduledWorkingDays,
    presentDays,
    lateDays,
    weekOffDays,
    upcomingWeekOffs,
    nextWeekOffDate,
    leaveDays,
    absentDays,
    avgWorkingMinutes: workedDaysWithHours > 0 ? Math.round(totalNetMinutes / workedDaysWithHours) : 0,
    avgBreakMinutes: workedDaysWithHours > 0 ? Math.round(totalBreakMinutes / workedDaysWithHours) : 0,
  };
}

/**
 * Moves a scheduled Week Off from `fromDate` to `toDate` inside the month's calendar.
 */
export function rescheduleWeekOff(
  days: AttendanceDayRecord[],
  fromDate: string,
  toDate: string,
  reason: string,
  referenceTodayIso: string,
): AttendanceDayRecord[] {
  if (fromDate === toDate) return days;
  const source = days.find((d) => d.date === fromDate);
  const target = days.find((d) => d.date === toDate);
  if (!source || !target || source.status !== "Week Off" || target.status === "Week Off") {
    return days;
  }

  return days.map((d) => {
    if (d.date === fromDate) {
      return {
        ...d,
        status: d.date > referenceTodayIso ? "Upcoming" : "Present",
        weekOffMovedFrom: undefined,
        weekOffMovedReason: undefined,
      };
    }
    if (d.date === toDate) {
      return {
        ...d,
        status: "Week Off",
        loginTime: undefined,
        logoutTime: undefined,
        breaks: [],
        totalBreakMinutes: 0,
        grossMinutes: 0,
        netMinutes: 0,
        weekOffMovedFrom: fromDate,
        weekOffMovedReason: reason.trim() || `Moved from ${fromDate}`,
      };
    }
    return d;
  });
}

export function markDayAsWeekOff(
  days: AttendanceDayRecord[],
  targetDate: string,
): AttendanceDayRecord[] {
  return days.map((d) => {
    if (d.date !== targetDate || d.status === "Leave") return d;
    return {
      ...d,
      status: "Week Off",
      loginTime: undefined,
      logoutTime: undefined,
      breaks: [],
      totalBreakMinutes: 0,
      grossMinutes: 0,
      netMinutes: 0,
    };
  });
}

export function removeWeekOff(
  days: AttendanceDayRecord[],
  targetDate: string,
  referenceTodayIso: string,
): AttendanceDayRecord[] {
  return days.map((d) => {
    if (d.date !== targetDate || d.status !== "Week Off") return d;
    return {
      ...d,
      status: d.date > referenceTodayIso ? "Upcoming" : "Present",
      weekOffMovedFrom: undefined,
      weekOffMovedReason: undefined,
    };
  });
}

export function applyWeekdayWeekOffToggle(
  days: AttendanceDayRecord[],
  enabled: boolean,
  weekdayIndex: number,
  referenceTodayIso: string,
): AttendanceDayRecord[] {
  return days.map((d) => {
    if (d.date < referenceTodayIso) return d;
    if (enabled && d.weekdayIndex === weekdayIndex) {
      if (d.status !== "Upcoming") return d;
      return {
        ...d,
        status: "Week Off",
        loginTime: undefined,
        logoutTime: undefined,
        breaks: [],
        totalBreakMinutes: 0,
        grossMinutes: 0,
        netMinutes: 0,
      };
    }
    if (d.status === "Week Off" && !d.weekOffMovedFrom) {
      return {
        ...d,
        status: d.date > referenceTodayIso ? "Upcoming" : "Present",
      };
    }
    return d;
  });
}

export function applySundayWeekOffToggle(
  days: AttendanceDayRecord[],
  includeSundays: boolean,
  referenceTodayIso: string,
): AttendanceDayRecord[] {
  return applyWeekdayWeekOffToggle(days, includeSundays, 6, referenceTodayIso);
}

/**
 * Tags calendar day boxes for an applied leave range (from..to), skipping Week Off days.
 */
export function applyLeaveToMonthDays(
  days: AttendanceDayRecord[],
  leaveRequestId: string,
  leaveType: string,
  leaveReason: string,
  fromDate: string,
  toDate: string,
  leaveStatus: "Pending" | "Approved",
): AttendanceDayRecord[] {
  return days.map((d) => {
    if (d.date < fromDate || d.date > toDate) return d;
    if (d.status === "Week Off") return d;
    return {
      ...d,
      status: "Leave",
      leaveType,
      leaveReason,
      leaveStatus,
      leaveRequestId,
      loginTime: undefined,
      logoutTime: undefined,
      breaks: [],
      totalBreakMinutes: 0,
      grossMinutes: 0,
      netMinutes: 0,
    };
  });
}

export function updateLeaveStatusInMonthDays(
  days: AttendanceDayRecord[],
  leaveRequestId: string,
  nextStatus: "Approved" | "Rejected" | "Cancelled",
  referenceTodayIso: string,
): AttendanceDayRecord[] {
  return days.map((d) => {
    if (d.leaveRequestId !== leaveRequestId) return d;
    if (nextStatus === "Approved") {
      return { ...d, leaveStatus: "Approved" };
    }
    return {
      ...d,
      status: d.date > referenceTodayIso ? "Upcoming" : "Present",
      leaveType: undefined,
      leaveReason: undefined,
      leaveStatus: undefined,
      leaveRequestId: undefined,
    };
  });
}

export const INITIAL_LEAVE_BALANCES: LeaveBalanceItem[] = [
  { code: "WO", label: "Week Offs (Month)", total: 4, used: 1, pending: 0, available: 3 },
  { code: "LV", label: "Leaves (Month)", total: 2, used: 1, pending: 1, available: 0 },
];

export const INITIAL_LEAVE_REQUESTS: LeaveRequestItem[] = [
  {
    id: "LR-2026-041",
    type: "Full Day Leave",
    from: "2026-12-18",
    to: "2026-12-18",
    days: 1,
    isHalfDay: false,
    reason: "Personal work",
    appliedOn: "2026-12-06",
    status: "Pending",
  },
  {
    id: "LR-2026-038",
    type: "Full Day Leave",
    from: "2026-12-04",
    to: "2026-12-04",
    days: 1,
    isHalfDay: false,
    reason: "Personal work",
    appliedOn: "2026-12-01",
    status: "Approved",
  },
  {
    id: "LR-2026-031",
    type: "Half Day Leave",
    from: "2026-11-19",
    to: "2026-11-19",
    days: 0.5,
    isHalfDay: true,
    reason: "Afternoon personal errand",
    appliedOn: "2026-11-19",
    status: "Approved",
  },
];
