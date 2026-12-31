import { apiClient, unwrapApiData } from "@/services/api/api-client";
import type {
  AttendanceDayRecord,
  BreakSession,
  BreakType,
  LeaveRequestItem,
  MonthlyAttendanceSummary,
  ShiftLifecycleState,
} from "../types/staff-attendance.types";

export interface StaffMonthlyAttendanceResponse {
  staffId: string;
  year: number;
  month: number;
  days: AttendanceDayRecord[];
  summary: MonthlyAttendanceSummary;
  weeklyOffConfig: {
    enabled: boolean;
    weekdayIndex: number;
  };
  leaveRequests: LeaveRequestItem[];
  todayShift: {
    date: string;
    state: ShiftLifecycleState;
    loginTime: string | null;
    logoutTime: string | null;
    breaks: BreakSession[];
    activeBreakId: string | null;
  };
}

export interface YearlyMonthBreakdown {
  monthIdx: number;
  monthLabel: string;
  presentDays: number;
  scheduledWorkingDays: number;
  weekOffDays: number;
  leaveDays: number;
  avgWorkingMinutes: number;
}

export interface TeamRosterStaff {
  staffId: string;
  code: string;
  name: string;
  staffType: string;
  weeklyOffEnabled: boolean;
  weeklyOffWeekday: number;
}

export interface TeamRosterEntry {
  staffId: string;
  staffName: string;
  staffType: string;
  kind: "week_off" | "leave";
  weekOffMovedFrom?: string;
  weekOffMovedReason?: string;
  leaveRequestId?: string;
  leaveType?: "Full Day Leave" | "Half Day Leave";
  leaveStatus?: "Pending" | "Approved";
  leaveReason?: string;
  fromDate?: string;
  toDate?: string;
}

export interface TeamRosterPresentStaff {
  staffId: string;
  staffName: string;
  staffType: string;
  isOnDuty: boolean;
}

export interface TeamRosterDay {
  date: string;
  dayOfMonth: number;
  weekdayIndex: number;
  isToday: boolean;
  isFuture: boolean;
  presentCount: number;
  presentStaff?: TeamRosterPresentStaff[];
  entries: TeamRosterEntry[];
}

export interface TeamMonthlyRosterResponse {
  year: number;
  month: number;
  staff: TeamRosterStaff[];
  days: TeamRosterDay[];
  summary: {
    totalStaff: number;
    weekOffEntries: number;
    leaveEntries: number;
    pendingLeaveRequests: number;
  };
}

export interface ShiftActionPayload {
  action: "login" | "break_request" | "break_start" | "break_end" | "logout";
  workDate?: string;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
  overrideReason?: string | null;
  breakType?: BreakType;
  plannedMinutes?: number;
  breakId?: string | null;
}

export interface GlobalAttendanceLogItem {
  id: string;
  staffId: string;
  staffCode: string;
  staffName: string;
  staffType: string;
  geofenceMode: "everywhere" | "restricted";
  workDate: string;
  status: string;
  loginTime: string | null;
  logoutTime: string | null;
  location: string | null;
  grossMinutes: number;
  totalBreakMinutes: number;
  netMinutes: number;
  loginLatitude: number | null;
  loginLongitude: number | null;
  loginAccuracyMeters: number | null;
  loginGeofenceId: string | null;
  loginGeofenceName: string | null;
  loginDistanceMeters: number | null;
  loginSource: string;
  loginOverrideReason: string | null;
  logoutLatitude: number | null;
  logoutLongitude: number | null;
  logoutAccuracyMeters: number | null;
  logoutGeofenceId: string | null;
  logoutGeofenceName: string | null;
  logoutDistanceMeters: number | null;
  logoutSource: string | null;
  logoutOverrideReason: string | null;
  isMissedPunchOut: boolean;
}

export interface GlobalAttendanceLogsResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  summary: {
    totalLogs: number;
    activeOnShift: number;
    missedPunchOuts: number;
    adminOverrides: number;
  };
  data: GlobalAttendanceLogItem[];
}

export interface WeekOffMutationPayload {
  action: "mark" | "move" | "remove" | "toggle_weekday";
  date?: string;
  fromDate?: string;
  toDate?: string;
  reason?: string | null;
  enabled?: boolean;
  weekdayIndex?: number;
  year?: number;
  month?: number;
}

export interface ApplyLeavePayload {
  leaveType: "Full Day Leave" | "Half Day Leave";
  fromDate: string;
  toDate?: string;
  reason: string;
}

export interface UpdateLeavePayload {
  action: "edit" | "approve" | "reject" | "cancel";
  leaveType?: "Full Day Leave" | "Half Day Leave";
  fromDate?: string;
  toDate?: string;
  reason?: string;
}

class StaffAttendanceService {
  async getMonthlyAttendance(
    staffId: string,
    year: number,
    month1: number,
  ): Promise<StaffMonthlyAttendanceResponse> {
    const res = await apiClient.get<{
      success: boolean;
      data: StaffMonthlyAttendanceResponse;
    }>(`/api/staff/${staffId}/attendance?year=${year}&month=${month1}`);
    return unwrapApiData(res);
  }

  async getGlobalAttendanceLogs(params: {
    page?: number;
    limit?: number;
    fromDate?: string;
    toDate?: string;
    staffId?: string;
    staffType?: string;
    geofenceId?: string;
    source?: "all" | "staff_portal" | "admin_override";
    missedPunchOutOnly?: boolean;
    search?: string;
  }): Promise<GlobalAttendanceLogsResponse> {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.fromDate) qs.set("fromDate", params.fromDate);
    if (params.toDate) qs.set("toDate", params.toDate);
    if (params.staffId) qs.set("staffId", params.staffId);
    if (params.staffType && params.staffType !== "all") qs.set("staffType", params.staffType);
    if (params.geofenceId && params.geofenceId !== "all") qs.set("geofenceId", params.geofenceId);
    if (params.source && params.source !== "all") qs.set("source", params.source);
    if (params.missedPunchOutOnly) qs.set("missedPunchOutOnly", "true");
    if (params.search?.trim()) qs.set("search", params.search.trim());
    const res = await apiClient.get<{
      success: boolean;
      data: GlobalAttendanceLogsResponse;
    }>(`/api/staff/attendance/logs?${qs.toString()}`);
    return unwrapApiData(res);
  }

  async getYearlyOverview(
    staffId: string,
    year: number,
  ): Promise<YearlyMonthBreakdown[]> {
    const res = await apiClient.get<{
      success: boolean;
      data: YearlyMonthBreakdown[];
    }>(`/api/staff/${staffId}/attendance/yearly?year=${year}`);
    return unwrapApiData(res);
  }

  async getTeamMonthlyRoster(
    year: number,
    month1: number,
    filters?: { staffType?: string; staffId?: string },
  ): Promise<TeamMonthlyRosterResponse> {
    const params = new URLSearchParams({
      year: String(year),
      month: String(month1),
    });
    if (filters?.staffType && filters.staffType !== "all") {
      params.set("staffType", filters.staffType);
    }
    if (filters?.staffId && filters.staffId !== "all") {
      params.set("staffId", filters.staffId);
    }
    const res = await apiClient.get<{
      success: boolean;
      data: TeamMonthlyRosterResponse;
    }>(`/api/staff/attendance/team?${params.toString()}`);
    return unwrapApiData(res);
  }

  async recordShiftAction(
    staffId: string,
    payload: ShiftActionPayload,
  ): Promise<{ workDate: string; status: string }> {
    const res = await apiClient.post<{
      success: boolean;
      data: { workDate: string; status: string };
    }>(`/api/staff/${staffId}/attendance/shift`, payload);
    return unwrapApiData(res);
  }

  async updateWeekOffs(
    staffId: string,
    payload: WeekOffMutationPayload,
  ): Promise<{ success: boolean }> {
    const res = await apiClient.put<{
      success: boolean;
      data: { success: boolean };
    }>(`/api/staff/${staffId}/attendance/week-offs`, payload);
    return unwrapApiData(res);
  }

  async applyLeave(
    staffId: string,
    payload: ApplyLeavePayload,
  ): Promise<LeaveRequestItem> {
    const res = await apiClient.post<{
      success: boolean;
      data: LeaveRequestItem;
    }>(`/api/staff/${staffId}/leaves`, payload);
    return unwrapApiData(res);
  }

  async updateLeave(
    staffId: string,
    leaveId: string,
    payload: UpdateLeavePayload,
  ): Promise<LeaveRequestItem> {
    const res = await apiClient.patch<{
      success: boolean;
      data: LeaveRequestItem;
    }>(`/api/staff/${staffId}/leaves/${leaveId}`, payload);
    return unwrapApiData(res);
  }
}

export const staffAttendanceService = new StaffAttendanceService();
