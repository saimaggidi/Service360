import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Pause,
  Pencil,
  Play,
  ShieldAlert,
  X,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import {
  buildGoogleMapsUrl,
  formatDistanceLabel,
} from "@/features/masters/services/geofences.service";
import { toast } from "sonner";
import { StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  staffAttendanceService,
  type StaffMonthlyAttendanceResponse,
  type YearlyMonthBreakdown,
} from "../services/staff-attendance.service";
import type {
  AttendanceDayRecord,
  BreakType,
  LeaveRequestItem,
} from "../types/staff-attendance.types";
import { formatMinutesToHours, pad2 } from "../utils/staff-attendance-mock";

interface StaffAttendanceLeaveTabProps {
  staffId: string;
  staffName: string;
  shiftTiming?: string;
  weekOffDay?: string;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function getReferenceTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function getStatusBadgeTone(
  status: AttendanceDayRecord["status"],
): "success" | "warning" | "destructive" | "info" | "muted" {
  if (status === "Present") return "success";
  if (status === "Late" || status === "Half Day") return "warning";
  if (status === "Absent" || status === "Leave") return "destructive";
  if (status === "Week Off") return "info";
  return "muted";
}

export function StaffAttendanceLeaveTab({
  staffId,
  staffName,
  shiftTiming = "09:30 AM – 06:30 PM",
  weekOffDay = "Sunday",
}: StaffAttendanceLeaveTabProps) {
  const referenceTodayIso = useMemo(() => getReferenceTodayIso(), []);
  const todayDateObj = useMemo(() => new Date(), []);

  // Month/Year & Sub-Tab State
  const [selectedYear, setSelectedYear] = useState<number>(todayDateObj.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(todayDateObj.getMonth());
  const [summaryYear, setSummaryYear] = useState<number>(todayDateObj.getFullYear());
  const [activeSubTab, setActiveSubTab] = useState<"calendar" | "daily" | "monthly">("calendar");

  // Live API Data State
  const [monthlyData, setMonthlyData] = useState<StaffMonthlyAttendanceResponse | null>(null);
  const [yearlyData, setYearlyData] = useState<YearlyMonthBreakdown[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Break Start Request dialog
  const [isBreakRequestOpen, setIsBreakRequestOpen] = useState(false);
  const [breakRequestType, setBreakRequestType] = useState<BreakType>("Short Break");
  const [breakRequestDuration, setBreakRequestDuration] = useState<number>(15);

  // Week-Off Edit dialog
  const [editingWeekOffDate, setEditingWeekOffDate] = useState<string | null>(null);
  const [newWeekOffDate, setNewWeekOffDate] = useState<string>("");
  const [weekOffReason, setWeekOffReason] = useState<string>("");

  // Leave Apply & Edit/Cancel dialogs
  const [isApplyLeaveOpen, setIsApplyLeaveOpen] = useState(false);
  const [applyLeaveType, setApplyLeaveType] = useState<LeaveRequestItem["type"]>("Full Day Leave");
  const [applyLeaveFrom, setApplyLeaveFrom] = useState<string>("");
  const [applyLeaveTo, setApplyLeaveTo] = useState<string>("");
  const [applyLeaveReason, setApplyLeaveReason] = useState<string>("");

  const [editingLeaveDate, setEditingLeaveDate] = useState<string | null>(null);
  const [editingLeaveReqId, setEditingLeaveReqId] = useState<string | null>(null);
  const [editLeaveType, setEditLeaveType] = useState<LeaveRequestItem["type"]>("Full Day Leave");
  const [editLeaveFrom, setEditLeaveFrom] = useState<string>("");
  const [editLeaveTo, setEditLeaveTo] = useState<string>("");
  const [editLeaveReason, setEditLeaveReason] = useState<string>("");

  // Admin Override Punch-In / Punch-Out dialog
  const [overrideDialog, setOverrideDialog] = useState<{
    action: "login" | "logout";
    workDate?: string;
  } | null>(null);
  const [overrideReason, setOverrideReason] = useState<string>("");

  const loadMonthlyAttendance = useCallback(async () => {
    if (!staffId) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await staffAttendanceService.getMonthlyAttendance(
        staffId,
        selectedYear,
        selectedMonth + 1,
      );
      setMonthlyData(data);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : "Failed to load attendance data");
    } finally {
      setIsLoading(false);
    }
  }, [staffId, selectedYear, selectedMonth]);

  const loadYearlyOverview = useCallback(async () => {
    if (!staffId) return;
    try {
      const rows = await staffAttendanceService.getYearlyOverview(staffId, summaryYear);
      setYearlyData(rows);
    } catch {
      // Non-blocking: yearly overview retries when tab/year changes
    }
  }, [staffId, summaryYear]);

  useEffect(() => {
    void loadMonthlyAttendance();
  }, [loadMonthlyAttendance]);

  useEffect(() => {
    void loadYearlyOverview();
  }, [loadYearlyOverview]);

  const currentMonthDays = monthlyData?.days ?? [];
  const summary = monthlyData?.summary ?? {
    scheduledWorkingDays: 0,
    presentDays: 0,
    lateDays: 0,
    weekOffDays: 0,
    upcomingWeekOffs: 0,
    nextWeekOffDate: null,
    leaveDays: 0,
    absentDays: 0,
    avgWorkingMinutes: 0,
    avgBreakMinutes: 0,
  };

  const includeWeeklyOff = monthlyData?.weeklyOffConfig.enabled ?? false;
  const weeklyOffWeekday = monthlyData?.weeklyOffConfig.weekdayIndex ?? 6;
  const leaveRequests = monthlyData?.leaveRequests ?? [];

  const todayShift = monthlyData?.todayShift ?? {
    date: referenceTodayIso,
    state: "not_logged_in" as const,
    loginTime: null,
    logoutTime: null,
    breaks: [],
    activeBreakId: null,
  };
  const shiftState = todayShift.state;
  const todayLoginTime = todayShift.loginTime || "—";
  const todayLogoutTime = todayShift.logoutTime;
  const todayBreaks = todayShift.breaks;
  const activeBreakId = todayShift.activeBreakId;
  const latestTodayBreak = todayBreaks[todayBreaks.length - 1];

  const availableTargetDatesForWeekOff = useMemo(
    () =>
      currentMonthDays.filter(
        (d) =>
          d.date >= referenceTodayIso &&
          d.status !== "Week Off" &&
          d.status !== "Leave" &&
          d.date !== editingWeekOffDate,
      ),
    [currentMonthDays, referenceTodayIso, editingWeekOffDate],
  );

  const tableRows = useMemo(
    () => currentMonthDays.filter((d) => d.status !== "Upcoming"),
    [currentMonthDays],
  );

  const monthOptions = useMemo(() => {
    const opts: Array<{ value: string; label: string }> = [];
    for (let offset = -11; offset <= 2; offset += 1) {
      const dt = new Date(todayDateObj.getFullYear(), todayDateObj.getMonth() + offset, 1);
      opts.push({
        value: `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`,
        label: `${MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()}`,
      });
    }
    return opts;
  }, [todayDateObj]);

  const currentMonthValue = `${selectedYear}-${pad2(selectedMonth + 1)}`;

  const handleStepMonth = (delta: number) => {
    const dt = new Date(selectedYear, selectedMonth + delta, 1);
    setSelectedYear(dt.getFullYear());
    setSelectedMonth(dt.getMonth());
  };

  const refreshAll = async () => {
    await Promise.all([loadMonthlyAttendance(), loadYearlyOverview()]);
  };

  // Shift & Break handlers
  const handleShiftMutation = async (
    payload: Parameters<typeof staffAttendanceService.recordShiftAction>[1],
    successMsg: string,
  ) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.recordShiftAction(staffId, {
        ...payload,
        workDate: referenceTodayIso,
      });
      await refreshAll();
      toast.success(successMsg);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update shift");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoginShift = () => {
    setOverrideReason("");
    setOverrideDialog({ action: "login" });
  };

  const handleSubmitBreakRequest = () => {
    setIsBreakRequestOpen(false);
    void handleShiftMutation(
      {
        action: "break_request",
        breakType: breakRequestType,
        plannedMinutes: breakRequestDuration,
      },
      `Break Start Request submitted (${breakRequestType}, ${breakRequestDuration}m)`,
    );
  };

  const handleStartBreak = () =>
    void handleShiftMutation(
      { action: "break_start", breakId: activeBreakId },
      "Break started",
    );

  const handleEndBreak = () =>
    void handleShiftMutation({ action: "break_end" }, "Break ended");

  const handleLogoutShift = () => {
    setOverrideReason("");
    setOverrideDialog({ action: "logout" });
  };

  const handleConfirmAdminOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideDialog) return;
    if (overrideReason.trim().length < 3) {
      toast.error("Please enter a reason (at least 3 characters) for the admin override.");
      return;
    }
    await handleShiftMutation(
      {
        action: overrideDialog.action,
        workDate: overrideDialog.workDate,
        location: "Admin Override",
        overrideReason: overrideReason.trim(),
      },
      overrideDialog.action === "login"
        ? `Punch-in recorded for ${staffName} (Admin Override)`
        : `Punch-out recorded for ${staffName} (Admin Override)`,
    );
    setOverrideDialog(null);
    setOverrideReason("");
  };

  // Week-Off handlers
  const handleMarkAsWeekOff = async (date: string) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(staffId, { action: "mark", date });
      await refreshAll();
      toast.success(`${date} marked as Week Off`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to mark week off");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveWeekOff = async (date: string) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(staffId, { action: "remove", date });
      await refreshAll();
      toast.info(`${date} moved back to Working Day`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to remove week off");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleWeeklyOff = async (checked: boolean) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(staffId, {
        action: "toggle_weekday",
        enabled: checked,
        weekdayIndex: weeklyOffWeekday,
        year: selectedYear,
        month: selectedMonth + 1,
      });
      await refreshAll();
      toast.success(
        checked
          ? `Every upcoming ${FULL_WEEKDAY_NAMES[weeklyOffWeekday]} marked as Week Off`
          : "Weekly auto Week Offs cleared",
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update weekly off");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeWeeklyOffWeekday = async (val: string) => {
    const nextIdx = Number(val);
    if (Number.isNaN(nextIdx)) return;
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(staffId, {
        action: "toggle_weekday",
        enabled: includeWeeklyOff,
        weekdayIndex: nextIdx,
        year: selectedYear,
        month: selectedMonth + 1,
      });
      await refreshAll();
      if (includeWeeklyOff) {
        toast.success(`Weekly Off updated to ${FULL_WEEKDAY_NAMES[nextIdx]}`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update weekday");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const openEditWeekOff = (fromDate: string) => {
    const candidates = currentMonthDays.filter(
      (d) =>
        d.date >= referenceTodayIso &&
        d.status !== "Week Off" &&
        d.status !== "Leave" &&
        d.date !== fromDate,
    );
    setEditingWeekOffDate(fromDate);
    setNewWeekOffDate(candidates[0]?.date ?? "");
    setWeekOffReason("");
  };

  const handleSaveWeekOffChange = async () => {
    if (!editingWeekOffDate || !newWeekOffDate) {
      toast.error("Please select a new date for the week off.");
      return;
    }
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(staffId, {
        action: "move",
        fromDate: editingWeekOffDate,
        toDate: newWeekOffDate,
        reason: weekOffReason.trim() || null,
      });
      await refreshAll();
      toast.success(`Week Off changed from ${editingWeekOffDate} to ${newWeekOffDate}`);
      setEditingWeekOffDate(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to move week off");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  // Leave handlers
  const handleApplyLeaveSubmit = async () => {
    if (!applyLeaveFrom) {
      toast.error("Please select a leave date.");
      return;
    }
    if (!applyLeaveReason.trim()) {
      toast.error("Please enter a reason for leave.");
      return;
    }
    const effectiveTo = applyLeaveTo || applyLeaveFrom;
    if (effectiveTo < applyLeaveFrom) {
      toast.error("End date must be on or after start date.");
      return;
    }
    setIsSaving(true);
    try {
      await staffAttendanceService.applyLeave(staffId, {
        leaveType: applyLeaveType,
        fromDate: applyLeaveFrom,
        toDate: effectiveTo,
        reason: applyLeaveReason.trim(),
      });
      await refreshAll();
      setIsApplyLeaveOpen(false);
      setApplyLeaveFrom("");
      setApplyLeaveTo("");
      setApplyLeaveReason("");
      toast.success("Leave applied & tagged in calendar");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to apply leave");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const handleLeaveAction = async (
    id: string,
    action: "approve" | "reject" | "cancel",
  ) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.updateLeave(staffId, id, { action });
      await refreshAll();
      toast.success(
        action === "approve"
          ? "Leave Approved"
          : action === "reject"
            ? "Leave Rejected"
            : "Leave Cancelled",
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update leave");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const openEditLeaveModal = (day: AttendanceDayRecord) => {
    const linked = day.leaveRequestId
      ? leaveRequests.find((r) => r.id === day.leaveRequestId)
      : leaveRequests.find(
          (r) =>
            r.status !== "Rejected" &&
            r.status !== "Cancelled" &&
            day.date >= r.from &&
            day.date <= r.to,
        );
    setEditingLeaveDate(day.date);
    setEditingLeaveReqId(linked?.id ?? day.leaveRequestId ?? null);
    setEditLeaveType(
      (linked?.type || (day.leaveType as LeaveRequestItem["type"])) ?? "Full Day Leave",
    );
    setEditLeaveFrom(linked?.from ?? day.date);
    setEditLeaveTo(linked?.to ?? day.date);
    setEditLeaveReason(linked?.reason ?? day.leaveReason ?? "");
  };

  const handleSaveEditedLeave = async () => {
    if (!editLeaveFrom || !editingLeaveReqId) {
      toast.error("Missing leave request reference.");
      return;
    }
    const effectiveTo = editLeaveTo || editLeaveFrom;
    if (effectiveTo < editLeaveFrom) {
      toast.error("End date must be on or after start date.");
      return;
    }
    setIsSaving(true);
    try {
      await staffAttendanceService.updateLeave(staffId, editingLeaveReqId, {
        action: "edit",
        leaveType: editLeaveType,
        fromDate: editLeaveFrom,
        toDate: effectiveTo,
        reason: editLeaveReason.trim() || "Updated leave",
      });
      await refreshAll();
      setEditingLeaveDate(null);
      setEditingLeaveReqId(null);
      toast.success("Leave updated in calendar");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update leave");
      void refreshAll();
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEditedLeave = async () => {
    if (!editingLeaveReqId) return;
    await handleLeaveAction(editingLeaveReqId, "cancel");
    setEditingLeaveDate(null);
    setEditingLeaveReqId(null);
  };

  const leadingBlankCells = currentMonthDays[0]?.weekdayIndex ?? 0;

  return (
    <div className="space-y-4">
      {loadError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-xs text-destructive">
          <span>{loadError}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadMonthlyAttendance()}
            className="h-7 text-xs cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 1. Shift Info + Today's Shift Controls */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-muted-foreground">
              Shift: <strong className="text-foreground">{shiftTiming}</strong> · Week Off:{" "}
              <strong className="text-foreground">{weekOffDay}</strong>
            </span>
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={
                shiftState === "on_shift"
                  ? "success"
                  : shiftState === "on_break" || shiftState === "break_requested"
                    ? "warning"
                    : shiftState === "logged_out"
                      ? "info"
                      : "muted"
              }
            >
              {shiftState === "not_logged_in"
                ? "Not Logged In"
                : shiftState === "on_shift"
                  ? `On Shift (${todayLoginTime})`
                  : shiftState === "break_requested"
                    ? "Break Requested"
                    : shiftState === "on_break"
                      ? `On Break (${latestTodayBreak?.startAt || ""})`
                      : `Logged Out (${todayLogoutTime || ""})`}
            </StatusBadge>

            {shiftState === "not_logged_in" && (
              <Button
                size="sm"
                onClick={handleLoginShift}
                disabled={isSaving}
                className="h-8 text-xs cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 mr-1" />
                Log In
              </Button>
            )}
            {shiftState === "on_shift" && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsBreakRequestOpen(true)}
                  disabled={isSaving}
                  className="h-8 text-xs cursor-pointer"
                >
                  <Coffee className="h-3.5 w-3.5 mr-1 text-amber-600" />
                  Break Request
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleStartBreak}
                  disabled={isSaving}
                  className="h-8 text-xs cursor-pointer"
                >
                  <Pause className="h-3.5 w-3.5 mr-1" />
                  Break Start
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleLogoutShift}
                  disabled={isSaving}
                  className="h-8 text-xs cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 mr-1" />
                  Logout
                </Button>
              </>
            )}
            {shiftState === "break_requested" && (
              <Button
                size="sm"
                onClick={handleStartBreak}
                disabled={isSaving}
                className="h-8 text-xs cursor-pointer bg-amber-600 hover:bg-amber-700"
              >
                <Pause className="h-3.5 w-3.5 mr-1" />
                Break Start
              </Button>
            )}
            {shiftState === "on_break" && (
              <Button
                size="sm"
                onClick={handleEndBreak}
                disabled={isSaving}
                className="h-8 text-xs cursor-pointer bg-emerald-600 hover:bg-emerald-700"
              >
                <Play className="h-3.5 w-3.5 mr-1" />
                Break End
              </Button>
            )}
            {shiftState === "logged_out" && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleLoginShift}
                disabled={isSaving}
                className="h-8 text-xs cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 mr-1" />
                Log In
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. Simple 4-Card Monthly Overview */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-3.5">
            <span className="text-xs font-medium text-muted-foreground">Present / Working Days</span>
            <div className="mt-1 text-xl font-bold text-emerald-600 tabular-nums">
              {summary.presentDays}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                / {summary.scheduledWorkingDays} days
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-3.5">
            <span className="text-xs font-medium text-muted-foreground">Week Offs</span>
            <div className="mt-1 text-xl font-bold text-indigo-600 tabular-nums">
              {summary.weekOffDays}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({summary.upcomingWeekOffs} upcoming)
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-3.5">
            <span className="text-xs font-medium text-muted-foreground">Leaves Taken</span>
            <div className="mt-1 text-xl font-bold text-rose-600 tabular-nums">
              {summary.leaveDays}{" "}
              <span className="text-xs font-normal text-muted-foreground">day(s)</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-3.5">
            <span className="text-xs font-medium text-muted-foreground">Avg Working Hours</span>
            <div className="mt-1 text-xl font-bold text-foreground font-mono tabular-nums">
              {formatMinutesToHours(summary.avgWorkingMinutes)}{" "}
              <span className="text-xs font-sans font-normal text-muted-foreground">/ day</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Sub-Tabs */}
      <Tabs
        value={activeSubTab}
        onValueChange={(v) => setActiveSubTab(v as "calendar" | "daily" | "monthly")}
        className="space-y-3"
      >
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="calendar" className="text-xs font-semibold cursor-pointer">
            Calendar &amp; Leave
          </TabsTrigger>
          <TabsTrigger value="daily" className="text-xs font-semibold cursor-pointer">
            Attendance Table
          </TabsTrigger>
          <TabsTrigger value="monthly" className="text-xs font-semibold cursor-pointer">
            Monthly Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="mt-0">
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            {/* Left: Calendar */}
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                  <h3 className="text-sm font-bold flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    {MONTH_NAMES[selectedMonth]} {selectedYear} Calendar
                  </h3>
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
                    <div className="inline-flex items-center gap-1.5 rounded-md border bg-muted/30 px-2 py-1 text-[11px] font-semibold text-foreground">
                      <span>Weekly Off</span>
                      <Select
                        value={String(weeklyOffWeekday)}
                        onValueChange={(v) => void handleChangeWeeklyOffWeekday(v)}
                        disabled={isSaving}
                      >
                        <SelectTrigger className="h-6 w-[96px] border-0 bg-background px-1.5 text-[11px] font-semibold shadow-none cursor-pointer">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {FULL_WEEKDAY_NAMES.map((dayName, idx) => (
                            <SelectItem key={dayName} value={String(idx)} className="text-xs">
                              {dayName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Switch
                        checked={includeWeeklyOff}
                        onCheckedChange={(c) => void handleToggleWeeklyOff(c)}
                        disabled={isSaving}
                        aria-label="Toggle Weekly Off"
                      />
                    </div>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Present
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-indigo-500" /> Week Off
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-rose-500" /> Leave
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-muted-foreground">
                  {WEEKDAY_HEADERS.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: leadingBlankCells }).map((_, idx) => (
                    <div key={`blank-${idx}`} className="h-14 rounded-md bg-muted/15" />
                  ))}

                  {currentMonthDays.map((day) => {
                    const tone =
                      day.status === "Present"
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : day.status === "Late" || day.status === "Half Day"
                          ? "border-amber-500/30 bg-amber-500/5"
                          : day.status === "Week Off"
                            ? "border-indigo-500/40 bg-indigo-500/5"
                            : day.status === "Leave"
                              ? "border-rose-500/30 bg-rose-500/5"
                              : "border-border/60 bg-background";

                    const canMarkWeekOff =
                      day.date >= referenceTodayIso &&
                      (day.status === "Upcoming" || day.isToday) &&
                      day.status !== "Week Off" &&
                      day.status !== "Leave";

                    return (
                      <div
                        key={day.date}
                        className={cn(
                          "group h-14 rounded-md border p-1.5 flex flex-col justify-between relative",
                          tone,
                          day.isToday && "ring-2 ring-primary",
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold tabular-nums">{day.dayOfMonth}</span>
                          {day.status === "Week Off" && day.date >= referenceTodayIso && (
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => openEditWeekOff(day.date)}
                                title="Move Week Off to another date"
                                aria-label={`Move Week Off on ${day.date}`}
                                className="rounded p-0.5 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300 cursor-pointer"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemoveWeekOff(day.date)}
                                title="Remove Week Off"
                                aria-label={`Remove Week Off on ${day.date}`}
                                className="rounded p-0.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          {day.status === "Leave" && day.date >= referenceTodayIso && (
                            <button
                              type="button"
                              onClick={() => openEditLeaveModal(day)}
                              title="Edit or Cancel Leave"
                              aria-label={`Edit Leave on ${day.date}`}
                              className="rounded p-0.5 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        {day.status === "Week Off" ? (
                          <span className="truncate rounded bg-indigo-500/15 px-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                            {day.weekOffMovedFrom ? "WO Moved" : "Week Off"}
                          </span>
                        ) : day.status === "Leave" ? (
                          <span
                            className="truncate rounded bg-rose-500/15 px-1 text-[10px] font-semibold text-rose-700 dark:text-rose-300"
                            title={day.leaveType || "Leave"}
                          >
                            {day.leaveStatus === "Pending" ? "Leave (Req)" : "Leave"}
                          </span>
                        ) : day.status === "Present" || day.status === "Late" || day.status === "Half Day" ? (
                          <span className="truncate font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                            {day.netMinutes > 0 ? formatMinutesToHours(day.netMinutes) : day.status}
                          </span>
                        ) : canMarkWeekOff ? (
                          <button
                            type="button"
                            onClick={() => void handleMarkAsWeekOff(day.date)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity truncate rounded bg-indigo-500/15 px-1 py-0.5 text-[9px] font-semibold text-indigo-700 hover:bg-indigo-500/25 dark:text-indigo-300 cursor-pointer text-left"
                            title="Move to Week Off"
                          >
                            + Week Off
                          </button>
                        ) : (
                          <span className="truncate text-[10px] text-muted-foreground">—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Right: Week Offs & Leaves Summary + Leave Requests */}
            <div className="space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Week Offs &amp; Leaves</h3>
                    <Button
                      size="sm"
                      className="h-8 text-xs cursor-pointer"
                      onClick={() => setIsApplyLeaveOpen(true)}
                    >
                      <CalendarPlus className="h-3.5 w-3.5 mr-1" />
                      Apply Leave
                    </Button>
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                          Week Offs ({MONTH_NAMES[selectedMonth]})
                        </span>
                        <span className="text-muted-foreground">
                          {Math.max(0, summary.weekOffDays - summary.upcomingWeekOffs)} taken ·{" "}
                          {summary.upcomingWeekOffs} remaining (of {summary.weekOffDays})
                        </span>
                      </div>
                      <Progress
                        value={
                          summary.weekOffDays > 0
                            ? ((summary.weekOffDays - summary.upcomingWeekOffs) /
                                summary.weekOffDays) *
                              100
                            : 0
                        }
                        className="h-1.5"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-rose-700 dark:text-rose-300">
                          Leaves ({MONTH_NAMES[selectedMonth]})
                        </span>
                        <span className="text-muted-foreground">
                          {summary.leaveDays} taken ·{" "}
                          {leaveRequests
                            .filter((r) => r.status === "Pending")
                            .reduce((s, r) => s + r.days, 0)}{" "}
                          pending
                        </span>
                      </div>
                      <Progress
                        value={Math.min(100, (summary.leaveDays / 4) * 100)}
                        className="h-1.5"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardContent className="p-4 space-y-2.5">
                  <h3 className="text-sm font-bold">Leave Requests</h3>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {leaveRequests.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-3 text-center">
                        No leave requests recorded.
                      </p>
                    ) : (
                      leaveRequests.map((req) => (
                        <div
                          key={req.id}
                          className="rounded-md border bg-muted/20 p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{req.type}</span>
                            <StatusBadge
                              tone={
                                req.status === "Approved"
                                  ? "success"
                                  : req.status === "Pending"
                                    ? "warning"
                                    : "destructive"
                              }
                            >
                              {req.status}
                            </StatusBadge>
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {req.from} → {req.to} · {req.days} day(s) · {req.reason}
                          </div>
                          {req.status === "Pending" && (
                            <div className="flex gap-1.5 pt-1">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                className="h-6 px-2 text-[11px] text-emerald-700 cursor-pointer"
                                onClick={() => void handleLeaveAction(req.id, "approve")}
                              >
                                <Check className="h-3 w-3 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                className="h-6 px-2 text-[11px] text-destructive cursor-pointer"
                                onClick={() => void handleLeaveAction(req.id, "reject")}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Reject
                              </Button>
                            </div>
                          )}
                          {req.status === "Approved" && req.to >= referenceTodayIso && (
                            <div className="flex gap-1.5 pt-1">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                className="h-6 px-2 text-[11px] text-destructive cursor-pointer"
                                onClick={() => void handleLeaveAction(req.id, "cancel")}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Cancel Leave
                              </Button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="daily" className="mt-0">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    {MONTH_NAMES[selectedMonth]} {selectedYear} — Attendance &amp; Week-Off Table
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Login, break request, break start/end, logout, and editable upcoming week offs
                  </p>
                </div>
                <div className="flex items-center rounded-md border bg-background">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 cursor-pointer"
                    onClick={() => handleStepMonth(-1)}
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Select
                    value={currentMonthValue}
                    onValueChange={(val) => {
                      const [y, m] = val.split("-").map(Number);
                      if (!Number.isNaN(y) && !Number.isNaN(m)) {
                        setSelectedYear(y);
                        setSelectedMonth(m - 1);
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-[150px] border-0 bg-transparent text-xs font-bold shadow-none cursor-pointer">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {monthOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className="text-xs">
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 cursor-pointer"
                    onClick={() => handleStepMonth(1)}
                    aria-label="Next month"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2.5 font-semibold">Date</th>
                      <th className="px-3 py-2.5 font-semibold">Login</th>
                      <th className="px-3 py-2.5 font-semibold">Break Request</th>
                      <th className="px-3 py-2.5 font-semibold">Break Start → End</th>
                      <th className="px-3 py-2.5 font-semibold">Logout</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Net Hours</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                          No attendance records for this month yet.
                        </td>
                      </tr>
                    ) : (
                      tableRows.map((row) => {
                        const firstBreak = row.isToday ? todayBreaks[0] : row.breaks[0];
                        const canEditWeekOff =
                          row.status === "Week Off" && row.date >= referenceTodayIso;
                        return (
                          <tr
                            key={row.date}
                            className={cn(
                              "border-b last:border-0",
                              row.isMissedPunchOut
                                ? "bg-rose-50/70 hover:bg-rose-50"
                                : "hover:bg-muted/20",
                            )}
                          >
                            <td className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap">
                              {row.date}
                              {row.isToday && (
                                <Badge variant="outline" className="ml-1.5 text-[9px] py-0">
                                  Today
                                </Badge>
                              )}
                              {row.weekOffMovedFrom && (
                                <span className="block text-[10px] font-sans font-normal text-muted-foreground">
                                  Moved from {row.weekOffMovedFrom}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-mono">
                                {row.isToday
                                  ? shiftState === "not_logged_in"
                                    ? "—"
                                    : todayLoginTime
                                  : row.loginTime || "—"}
                              </div>
                              {row.loginSource === "admin_override" ? (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[10px] text-amber-700 font-medium"
                                  title={row.loginOverrideReason || "Admin override"}
                                >
                                  <ShieldAlert className="h-2.5 w-2.5" />
                                  Admin Override
                                </span>
                              ) : buildGoogleMapsUrl(row.loginLatitude, row.loginLongitude) ? (
                                <a
                                  href={buildGoogleMapsUrl(row.loginLatitude, row.loginLongitude)!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[10px] text-primary hover:underline"
                                >
                                  <MapPin className="h-2.5 w-2.5" />
                                  {row.loginGeofenceName || "Map"}
                                  {row.loginDistanceMeters != null
                                    ? ` (${formatDistanceLabel(row.loginDistanceMeters)})`
                                    : ""}
                                  <ExternalLink className="h-2 w-2" />
                                </a>
                              ) : null}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-muted-foreground">
                              {firstBreak ? `${firstBreak.requestedAt} (${firstBreak.type})` : "—"}
                            </td>
                            <td className="px-3 py-2.5 font-mono">
                              {firstBreak?.startAt
                                ? `${firstBreak.startAt} → ${firstBreak.endAt || "Active"}`
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.isMissedPunchOut ? (
                                <div className="flex flex-col gap-1 items-start">
                                  <Badge className="bg-rose-100 text-rose-800 border border-rose-300 text-[10px] gap-1 py-0">
                                    <AlertTriangle className="h-2.5 w-2.5" />
                                    Missed Punch-Out
                                  </Badge>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOverrideReason("");
                                      setOverrideDialog({ action: "logout", workDate: row.date });
                                    }}
                                    className="text-[10px] font-semibold text-amber-700 hover:underline cursor-pointer"
                                  >
                                    Admin Punch-Out
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="font-mono">
                                    {row.isToday ? todayLogoutTime || "Active" : row.logoutTime || "—"}
                                  </div>
                                  {row.logoutSource === "admin_override" ? (
                                    <span
                                      className="inline-flex items-center gap-0.5 text-[10px] text-amber-700 font-medium"
                                      title={row.logoutOverrideReason || "Admin override"}
                                    >
                                      <ShieldAlert className="h-2.5 w-2.5" />
                                      Admin Override
                                    </span>
                                  ) : buildGoogleMapsUrl(row.logoutLatitude, row.logoutLongitude) ? (
                                    <a
                                      href={buildGoogleMapsUrl(row.logoutLatitude, row.logoutLongitude)!}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 text-[10px] text-primary hover:underline"
                                    >
                                      <MapPin className="h-2.5 w-2.5" />
                                      {row.logoutGeofenceName || "Map"}
                                      {row.logoutDistanceMeters != null
                                        ? ` (${formatDistanceLabel(row.logoutDistanceMeters)})`
                                        : ""}
                                      <ExternalLink className="h-2 w-2" />
                                    </a>
                                  ) : null}
                                </>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                              {row.netMinutes > 0 ? formatMinutesToHours(row.netMinutes) : "—"}
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusBadge tone={getStatusBadgeTone(row.status)}>
                                {row.status}
                              </StatusBadge>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              {canEditWeekOff ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs cursor-pointer"
                                  onClick={() => openEditWeekOff(row.date)}
                                >
                                  <Pencil className="h-3 w-3 mr-1" />
                                  Edit
                                </Button>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly" className="mt-0">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                <div>
                  <h3 className="text-sm font-bold">Monthly Attendance Overview ({summaryYear})</h3>
                  <p className="text-xs text-muted-foreground">
                    Every month summary of present/worked days, week offs, leaves taken, and average hours. Click any month to view.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">Year:</span>
                  <Select
                    value={String(summaryYear)}
                    onValueChange={(v) => setSummaryYear(Number(v))}
                  >
                    <SelectTrigger className="h-8 w-[100px] text-xs cursor-pointer">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2026">2026</SelectItem>
                      <SelectItem value="2025">2025</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2 font-semibold">Month</th>
                      <th className="px-3 py-2 text-center font-semibold">Present / Worked Days</th>
                      <th className="px-3 py-2 text-center font-semibold">Week Offs Taken</th>
                      <th className="px-3 py-2 text-center font-semibold">Leaves Taken</th>
                      <th className="px-3 py-2 text-right font-semibold">Avg Working Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {yearlyData.map((m) => {
                      const isActiveMonth =
                        summaryYear === selectedYear && m.monthIdx === selectedMonth;
                      return (
                        <tr
                          key={m.monthLabel}
                          onClick={() => {
                            setSelectedYear(summaryYear);
                            setSelectedMonth(m.monthIdx);
                            setActiveSubTab("calendar");
                          }}
                          className={cn(
                            "border-b last:border-0 cursor-pointer hover:bg-muted/30",
                            isActiveMonth && "bg-primary/5",
                          )}
                        >
                          <td className="px-3 py-2 font-semibold text-foreground">{m.monthLabel}</td>
                          <td className="px-3 py-2 text-center font-semibold text-emerald-600 tabular-nums">
                            {m.presentDays} / {m.scheduledWorkingDays}
                          </td>
                          <td className="px-3 py-2 text-center font-semibold text-indigo-600 tabular-nums">
                            {m.weekOffDays}
                          </td>
                          <td className="px-3 py-2 text-center font-semibold text-rose-600 tabular-nums">
                            {m.leaveDays}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatMinutesToHours(m.avgWorkingMinutes)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog: Break Start Request */}
      <Dialog open={isBreakRequestOpen} onOpenChange={setIsBreakRequestOpen}>
        <DialogContent className="sm:max-w-sm bg-background">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Break Start Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Break Type</Label>
              <Select
                value={breakRequestType}
                onValueChange={(v) => setBreakRequestType(v as BreakType)}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Lunch">Lunch Break</SelectItem>
                  <SelectItem value="Short Break">Short Break</SelectItem>
                  <SelectItem value="Personal">Personal Break</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Duration</Label>
              <Select
                value={String(breakRequestDuration)}
                onValueChange={(v) => setBreakRequestDuration(Number(v))}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setIsBreakRequestOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSubmitBreakRequest} disabled={isSaving}>
                Submit Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Edit Week Off Date */}
      <Dialog
        open={Boolean(editingWeekOffDate)}
        onOpenChange={(o) => !o && setEditingWeekOffDate(null)}
      >
        <DialogContent className="sm:max-w-sm bg-background">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Edit Week Off Date</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="rounded-md bg-muted/40 p-2.5 flex items-center justify-between">
              <span className="text-muted-foreground">Current Week Off:</span>
              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {editingWeekOffDate}
              </span>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Select New Week Off Date *</Label>
              <Select value={newWeekOffDate} onValueChange={setNewWeekOffDate}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Choose date" />
                </SelectTrigger>
                <SelectContent>
                  {availableTargetDatesForWeekOff.map((d) => (
                    <SelectItem key={d.date} value={d.date} className="text-xs font-mono">
                      {d.date} ({WEEKDAY_HEADERS[d.weekdayIndex]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Reason (Optional)</Label>
              <Input
                value={weekOffReason}
                onChange={(e) => setWeekOffReason(e.target.value)}
                placeholder="e.g. Shift coverage"
                className="h-9 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setEditingWeekOffDate(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => void handleSaveWeekOffChange()}
                disabled={!newWeekOffDate || isSaving}
              >
                Save Week Off
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Apply Leave */}
      <Dialog open={isApplyLeaveOpen} onOpenChange={setIsApplyLeaveOpen}>
        <DialogContent className="sm:max-w-sm bg-background">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Apply Leave</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Leave Duration</Label>
              <Select
                value={applyLeaveType}
                onValueChange={(v) => setApplyLeaveType(v as LeaveRequestItem["type"])}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Full Day Leave" className="text-xs">
                    Full Day Leave
                  </SelectItem>
                  <SelectItem value="Half Day Leave" className="text-xs">
                    Half Day Leave
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">From Date *</Label>
                <Input
                  type="date"
                  value={applyLeaveFrom}
                  onChange={(e) => setApplyLeaveFrom(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">To Date (Optional)</Label>
                <Input
                  type="date"
                  value={applyLeaveTo}
                  onChange={(e) => setApplyLeaveTo(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Reason *</Label>
              <Input
                value={applyLeaveReason}
                onChange={(e) => setApplyLeaveReason(e.target.value)}
                placeholder="Reason for leave..."
                className="h-9 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setIsApplyLeaveOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => void handleApplyLeaveSubmit()}
                disabled={isSaving}
              >
                Submit
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Edit or Cancel Upcoming Leave */}
      <Dialog
        open={Boolean(editingLeaveDate)}
        onOpenChange={(o) => {
          if (!o) {
            setEditingLeaveDate(null);
            setEditingLeaveReqId(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-sm bg-background">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Edit or Cancel Leave</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Leave Duration</Label>
              <Select
                value={editLeaveType}
                onValueChange={(v) => setEditLeaveType(v as LeaveRequestItem["type"])}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Full Day Leave" className="text-xs">
                    Full Day Leave
                  </SelectItem>
                  <SelectItem value="Half Day Leave" className="text-xs">
                    Half Day Leave
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">From Date *</Label>
                <Input
                  type="date"
                  value={editLeaveFrom}
                  onChange={(e) => setEditLeaveFrom(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">To Date (Optional)</Label>
                <Input
                  type="date"
                  value={editLeaveTo}
                  onChange={(e) => setEditLeaveTo(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Reason</Label>
              <Input
                value={editLeaveReason}
                onChange={(e) => setEditLeaveReason(e.target.value)}
                placeholder="Reason for leave..."
                className="h-9 text-xs"
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isSaving}
                onClick={() => void handleCancelEditedLeave()}
              >
                Cancel Leave
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingLeaveDate(null);
                    setEditingLeaveReqId(null);
                  }}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => void handleSaveEditedLeave()}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Admin Override Punch-In / Punch-Out Dialog */}
      <Dialog
        open={Boolean(overrideDialog)}
        onOpenChange={(open) => {
          if (!open && !isSaving) setOverrideDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-800">
              <ShieldAlert className="h-5 w-5" />
              {overrideDialog?.action === "login"
                ? "Admin Override Punch-In"
                : "Admin Override Punch-Out"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleConfirmAdminOverride} className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Record this{" "}
              <strong>
                {overrideDialog?.action === "login" ? "punch-in" : "punch-out"}
              </strong>{" "}
              for <strong>{staffName}</strong>
              {overrideDialog?.workDate ? ` on ${overrideDialog.workDate}` : " for today"}.
              No GPS is required; it will be marked as <strong>Admin Override</strong>.
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Override Reason *</Label>
              <Textarea
                rows={3}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g. Emergency customer site visit outside geofence zone"
                required
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOverrideDialog(null)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="bg-amber-600 hover:bg-amber-500 text-white"
              >
                {isSaving
                  ? "Recording..."
                  : overrideDialog?.action === "login"
                    ? "Confirm Punch-In"
                    : "Confirm Punch-Out"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

