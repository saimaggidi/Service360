export type AttendanceDayStatus =
  | "Present"
  | "Late"
  | "Half Day"
  | "Absent"
  | "Week Off"
  | "Leave"
  | "Upcoming";

export type ShiftLifecycleState =
  | "not_logged_in"
  | "on_shift"
  | "break_requested"
  | "on_break"
  | "logged_out";

export type BreakType = "Lunch" | "Short Break" | "Personal";

export interface BreakSession {
  id: string;
  type: BreakType;
  requestedAt: string;
  requestStatus: "Pending" | "Approved";
  startAt?: string;
  endAt?: string;
  durationMinutes: number;
}

export interface AttendanceDayRecord {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  weekdayIndex: number; // 0 = Mon .. 6 = Sun
  isToday: boolean;
  isFuture: boolean;
  status: AttendanceDayStatus;
  loginTime?: string;
  logoutTime?: string;
  location?: string;
  loginLatitude?: number | null;
  loginLongitude?: number | null;
  loginAccuracyMeters?: number | null;
  loginGeofenceName?: string | null;
  loginDistanceMeters?: number | null;
  loginSource?: string;
  loginOverrideReason?: string | null;
  logoutLatitude?: number | null;
  logoutLongitude?: number | null;
  logoutAccuracyMeters?: number | null;
  logoutGeofenceName?: string | null;
  logoutDistanceMeters?: number | null;
  logoutSource?: string | null;
  logoutOverrideReason?: string | null;
  isMissedPunchOut?: boolean;
  breaks: BreakSession[];
  totalBreakMinutes: number;
  grossMinutes: number;
  netMinutes: number;
  weekOffMovedFrom?: string;
  weekOffMovedReason?: string;
  leaveType?: string;
  leaveReason?: string;
  leaveStatus?: "Pending" | "Approved";
  leaveRequestId?: string;
}

export interface LeaveBalanceItem {
  code: "WO" | "LV";
  label: string;
  total: number;
  used: number;
  pending: number;
  available: number;
}

export interface LeaveRequestItem {
  id: string;
  type: "Full Day Leave" | "Half Day Leave";
  from: string;
  to: string;
  days: number;
  isHalfDay: boolean;
  reason: string;
  appliedOn: string;
  status: "Pending" | "Approved" | "Rejected" | "Cancelled";
}

export interface MonthlyAttendanceSummary {
  scheduledWorkingDays: number;
  presentDays: number;
  lateDays: number;
  weekOffDays: number;
  upcomingWeekOffs: number;
  nextWeekOffDate: string | null;
  leaveDays: number;
  absentDays: number;
  avgWorkingMinutes: number;
  avgBreakMinutes: number;
}

export type AttendanceStatusFilter =
  | "all"
  | "Present"
  | "LateOrHalf"
  | "Week Off"
  | "Leave"
  | "BreakRequested";
