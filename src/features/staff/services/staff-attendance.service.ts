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
  breakType?: BreakType;
  plannedMinutes?: number;
  breakId?: string | null;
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
