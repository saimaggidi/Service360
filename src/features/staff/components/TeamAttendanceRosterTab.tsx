import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  staffAttendanceService,
  type TeamMonthlyRosterResponse,
  type TeamRosterDay,
} from "../services/staff-attendance.service";
import { pad2 } from "../utils/staff-attendance-mock";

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

function getReferenceTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function TeamAttendanceRosterTab() {
  const todayDateObj = useMemo(() => new Date(), []);
  const referenceTodayIso = useMemo(() => getReferenceTodayIso(), []);

  const [selectedYear, setSelectedYear] = useState<number>(todayDateObj.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(todayDateObj.getMonth());
  const [staffTypeFilter, setStaffTypeFilter] = useState<string>("all");
  const [selectedStaffFilter, setSelectedStaffFilter] = useState<string>("all");

  const [roster, setRoster] = useState<TeamMonthlyRosterResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Day-click Manage Roster modal
  const [activeDayDate, setActiveDayDate] = useState<string | null>(null);
  const [modalActionTab, setModalActionTab] = useState<"week_off" | "leave">("week_off");
  const [targetStaffId, setTargetStaffId] = useState<string>("");
  const [leaveType, setLeaveType] = useState<"Full Day Leave" | "Half Day Leave">(
    "Full Day Leave",
  );
  const [leaveFromDate, setLeaveFromDate] = useState<string>("");
  const [leaveToDate, setLeaveToDate] = useState<string>("");
  const [leaveReason, setLeaveReason] = useState<string>("");

  const loadTeamRoster = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await staffAttendanceService.getTeamMonthlyRoster(
        selectedYear,
        selectedMonth + 1,
        {
          staffType: staffTypeFilter,
          staffId: selectedStaffFilter,
        },
      );
      setRoster(data);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : "Failed to load team attendance roster");
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear, selectedMonth, staffTypeFilter, selectedStaffFilter]);

  useEffect(() => {
    void loadTeamRoster();
  }, [loadTeamRoster]);

  const staffOptions = useMemo(() => {
    const all = roster?.staff ?? [];
    if (staffTypeFilter === "all") return all;
    return all.filter((s) => s.staffType === staffTypeFilter);
  }, [roster, staffTypeFilter]);

  // Reset selectedStaffFilter if it is no longer in the filtered staffType list
  useEffect(() => {
    if (
      selectedStaffFilter !== "all" &&
      staffOptions.length > 0 &&
      !staffOptions.some((s) => s.staffId === selectedStaffFilter)
    ) {
      setSelectedStaffFilter("all");
    }
  }, [staffOptions, selectedStaffFilter]);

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

  const handleJumpToday = () => {
    setSelectedYear(todayDateObj.getFullYear());
    setSelectedMonth(todayDateObj.getMonth());
  };

  const openDayModal = (day: TeamRosterDay) => {
    setActiveDayDate(day.date);
    setModalActionTab("week_off");
    setLeaveFromDate(day.date);
    setLeaveToDate("");
    setLeaveReason("");
    setTargetStaffId("");
  };

  const activeDayObj = useMemo(
    () => roster?.days.find((d) => d.date === activeDayDate) ?? null,
    [roster, activeDayDate],
  );

  const handleMarkWeekOffForStaff = async () => {
    if (!activeDayDate || !targetStaffId) {
      toast.error("Please select a staff member.");
      return;
    }
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(targetStaffId, {
        action: "mark",
        date: activeDayDate,
      });
      await loadTeamRoster();
      toast.success(`Week Off marked for ${activeDayDate}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to mark week off");
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyLeaveForStaff = async () => {
    if (!targetStaffId) {
      toast.error("Please select a staff member.");
      return;
    }
    if (!leaveFromDate) {
      toast.error("Please select a From date.");
      return;
    }
    if (!leaveReason.trim()) {
      toast.error("Please enter a reason for leave.");
      return;
    }
    const effectiveTo = leaveToDate || leaveFromDate;
    if (effectiveTo < leaveFromDate) {
      toast.error("End date must be on or after start date.");
      return;
    }
    setIsSaving(true);
    try {
      await staffAttendanceService.applyLeave(targetStaffId, {
        leaveType,
        fromDate: leaveFromDate,
        toDate: effectiveTo,
        reason: leaveReason.trim(),
      });
      await loadTeamRoster();
      setLeaveReason("");
      toast.success("Leave request applied and shown on calendar");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to apply leave");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveWeekOff = async (staffId: string, date: string) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.updateWeekOffs(staffId, { action: "remove", date });
      await loadTeamRoster();
      toast.info("Week Off removed");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to remove week off");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLeaveAction = async (
    staffId: string,
    leaveId: string,
    action: "approve" | "reject" | "cancel",
  ) => {
    setIsSaving(true);
    try {
      await staffAttendanceService.updateLeave(staffId, leaveId, { action });
      await loadTeamRoster();
      toast.success(
        action === "approve"
          ? "Leave Approved"
          : action === "reject"
            ? "Leave Rejected"
            : "Leave Cancelled",
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update leave");
    } finally {
      setIsSaving(false);
    }
  };

  const days = roster?.days ?? [];
  const leadingBlankCells = days[0]?.weekdayIndex ?? 0;

  return (
    <div className="space-y-4 mt-4">
      {/* 1. Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Staff in View"
          value={String(roster?.summary.totalStaff ?? 0)}
          hint={staffTypeFilter === "all" ? "All active staff" : staffTypeFilter}
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="Scheduled Week Offs"
          value={String(roster?.summary.weekOffEntries ?? 0)}
          hint={`${MONTH_NAMES[selectedMonth]} ${selectedYear}`}
          icon={CalendarDays}
          tone="info"
        />
        <StatCard
          label="Leave Days"
          value={String(roster?.summary.leaveEntries ?? 0)}
          hint="Pending & approved in month"
          icon={CalendarPlus}
          tone="warning"
        />
        <StatCard
          label="Pending Leave Requests"
          value={String(roster?.summary.pendingLeaveRequests ?? 0)}
          hint="Click any date to review"
          icon={Check}
          tone="destructive"
        />
      </div>

      {loadError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-xs text-destructive">
          <span>{loadError}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadTeamRoster()}
            className="h-7 text-xs cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 2. Top Filters Bar */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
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

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs font-semibold cursor-pointer"
              onClick={handleJumpToday}
            >
              Today
            </Button>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select value={staffTypeFilter} onValueChange={setStaffTypeFilter}>
              <SelectTrigger className="h-8 w-[170px] text-xs font-medium cursor-pointer">
                <SelectValue placeholder="Staff Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff Types</SelectItem>
                <SelectItem value="Field Agent">Field Agents</SelectItem>
                <SelectItem value="Office / Sales Staff">Office / Sales Staff</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedStaffFilter} onValueChange={setSelectedStaffFilter}>
              <SelectTrigger className="h-8 w-[200px] text-xs font-medium cursor-pointer">
                <SelectValue placeholder="Filter by Staff Name" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff ({staffOptions.length})</SelectItem>
                {staffOptions.map((s) => (
                  <SelectItem key={s.staffId} value={s.staffId} className="text-xs">
                    {s.name} ({s.staffType === "Field Agent" ? "Field" : "Office"})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* 3. Full-Page Big Calendar */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-primary" />
                {MONTH_NAMES[selectedMonth]} {selectedYear} — Team Attendance &amp; Roster Calendar
              </h3>
              <p className="text-xs text-muted-foreground">
                Click any date (including empty dates) to assign a Week Off or apply Leave for selected staff.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> On Duty / Present
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Week Off
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Leave
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {WEEKDAY_HEADERS.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingBlankCells }).map((_, idx) => (
              <div key={`blank-${idx}`} className="min-h-[108px] rounded-lg bg-muted/15" />
            ))}

            {days.map((day) => {
              const presentStaff = day.presentStaff ?? [];
              const combinedItems = [
                ...presentStaff.map((ps) => ({
                  key: `present-${ps.staffId}`,
                  kind: "present" as const,
                  staffName: ps.staffName,
                  isOnDuty: ps.isOnDuty,
                  label: `${ps.isOnDuty ? "On Duty" : "Present"} · ${ps.staffName}`,
                  title: `${ps.staffName} — ${ps.isOnDuty ? "Currently On Duty" : "Present"}`,
                })),
                ...day.entries.map((entry, idx) => ({
                  key: `${entry.staffId}-${entry.kind}-${idx}`,
                  kind: entry.kind,
                  staffName: entry.staffName,
                  isOnDuty: false,
                  label: `${entry.kind === "week_off" ? "WO" : "LV"} · ${entry.staffName}${
                    entry.kind === "leave" && entry.leaveStatus === "Pending" ? " (Req)" : ""
                  }`,
                  title: `${entry.staffName} — ${
                    entry.kind === "week_off" ? "Week Off" : entry.leaveType || "Leave"
                  }`,
                })),
              ];
              const visibleItems = combinedItems.slice(0, 3);
              const overflowCount = Math.max(0, combinedItems.length - 3);
              const onDutyCount = presentStaff.filter((p) => p.isOnDuty).length;
              return (
                <div
                  key={day.date}
                  onClick={() => openDayModal(day)}
                  className={cn(
                    "group min-h-[108px] rounded-lg border p-2 flex flex-col justify-between cursor-pointer transition-colors hover:border-primary/60 hover:bg-muted/20",
                    day.isToday
                      ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                      : "border-border/70 bg-background",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "text-xs font-bold tabular-nums",
                          day.isToday &&
                            "rounded-full bg-primary text-primary-foreground px-1.5 py-0.5",
                        )}
                      >
                        {day.dayOfMonth}
                      </span>
                      {day.presentCount > 0 && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {day.isToday && onDutyCount > 0
                            ? `${onDutyCount} on duty`
                            : `${day.presentCount} present`}
                        </span>
                      )}
                    </div>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-0.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      <Plus className="h-2.5 w-2.5" />
                      Assign
                    </span>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    {visibleItems.length === 0 ? (
                      <span className="block text-[10px] text-muted-foreground/60">
                        {day.presentCount > 0 ? `${day.presentCount} present` : "—"}
                      </span>
                    ) : (
                      visibleItems.map((item) => (
                        <div
                          key={item.key}
                          className={cn(
                            "truncate rounded px-1.5 py-0.5 text-[10px] font-semibold",
                            item.kind === "present"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : item.kind === "week_off"
                              ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300",
                          )}
                          title={item.title}
                        >
                          {item.label}
                        </div>
                      ))
                    )}
                    {overflowCount > 0 && (
                      <span className="block text-[10px] font-semibold text-muted-foreground">
                        +{overflowCount} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 4. Click-Any-Date Manage Roster Dialog */}
      <Dialog open={Boolean(activeDayDate)} onOpenChange={(o) => !o && setActiveDayDate(null)}>
        <DialogContent className="sm:max-w-lg bg-background max-h-[88dvh] sm:max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              Manage Roster — {activeDayDate}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1 text-xs">
            {/* Working / On-Duty Staff on this Date */}
            {activeDayObj && (activeDayObj.presentStaff?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Working / On Duty Staff on {activeDayDate} ({activeDayObj.presentStaff?.length ?? 0})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeDayObj.presentStaff ?? []).map((ps) => (
                    <span
                      key={ps.staffId}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {ps.staffName}
                      <span className="text-[10px] opacity-80">
                        ({ps.isOnDuty ? "On Duty" : ps.staffType})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Existing Week Offs & Leaves on this Date */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Scheduled Offs &amp; Leaves on {activeDayDate}
              </div>
              {!activeDayObj || activeDayObj.entries.length === 0 ? (
                <div className="rounded-md border border-dashed p-3 text-center text-muted-foreground">
                  No week offs or leaves assigned on this date yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {activeDayObj.entries.map((entry, idx) => (
                    <div
                      key={`${entry.staffId}-${entry.kind}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-md border bg-muted/20 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground truncate">
                            {entry.staffName}
                          </span>
                          <Badge variant="outline" className="text-[10px] py-0">
                            {entry.staffType === "Field Agent" ? "Field" : "Office"}
                          </Badge>
                          <StatusBadge
                            tone={
                              entry.kind === "week_off"
                                ? "info"
                                : entry.leaveStatus === "Approved"
                                  ? "success"
                                  : "warning"
                            }
                          >
                            {entry.kind === "week_off"
                              ? "Week Off"
                              : `${entry.leaveType || "Leave"} (${entry.leaveStatus || "Pending"})`}
                          </StatusBadge>
                        </div>
                        {entry.leaveReason && (
                          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                            {entry.leaveReason}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {entry.kind === "week_off" &&
                          activeDayDate &&
                          activeDayDate >= referenceTodayIso && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isSaving}
                              className="h-7 px-2 text-[11px] text-destructive cursor-pointer"
                              onClick={() =>
                                void handleRemoveWeekOff(entry.staffId, activeDayDate)
                              }
                            >
                              <X className="h-3 w-3 mr-1" />
                              Remove
                            </Button>
                          )}
                        {entry.kind === "leave" &&
                          entry.leaveRequestId &&
                          entry.leaveStatus === "Pending" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                className="h-7 px-2 text-[11px] text-emerald-700 cursor-pointer"
                                onClick={() =>
                                  void handleLeaveAction(
                                    entry.staffId,
                                    entry.leaveRequestId!,
                                    "approve",
                                  )
                                }
                              >
                                <Check className="h-3 w-3 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                className="h-7 px-2 text-[11px] text-destructive cursor-pointer"
                                onClick={() =>
                                  void handleLeaveAction(
                                    entry.staffId,
                                    entry.leaveRequestId!,
                                    "reject",
                                  )
                                }
                              >
                                <X className="h-3 w-3 mr-1" />
                                Reject
                              </Button>
                            </>
                          )}
                        {entry.kind === "leave" &&
                          entry.leaveRequestId &&
                          entry.leaveStatus === "Approved" &&
                          activeDayDate &&
                          activeDayDate >= referenceTodayIso && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isSaving}
                              className="h-7 px-2 text-[11px] text-destructive cursor-pointer"
                              onClick={() =>
                                void handleLeaveAction(
                                  entry.staffId,
                                  entry.leaveRequestId!,
                                  "cancel",
                                )
                              }
                            >
                              Cancel Leave
                            </Button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Assign Week Off / Apply Leave */}
            <div className="space-y-3 border-t pt-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Select Staff Member *</Label>
                <Select value={targetStaffId} onValueChange={setTargetStaffId}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Choose staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffOptions.map((s) => (
                      <SelectItem key={s.staffId} value={s.staffId} className="text-xs">
                        {s.name} ({s.staffType})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Tabs
                value={modalActionTab}
                onValueChange={(v) => setModalActionTab(v as "week_off" | "leave")}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="week_off" className="text-xs font-semibold cursor-pointer">
                    Assign Week Off
                  </TabsTrigger>
                  <TabsTrigger value="leave" className="text-xs font-semibold cursor-pointer">
                    Apply Leave
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="week_off" className="mt-3 space-y-3">
                  <p className="text-[11px] text-muted-foreground">
                    Mark <strong>{activeDayDate}</strong> as a scheduled Week Off for the selected staff member.
                  </p>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveDayDate(null)}
                    >
                      Close
                    </Button>
                    <Button
                      size="sm"
                      disabled={isSaving || !targetStaffId}
                      onClick={() => void handleMarkWeekOffForStaff()}
                    >
                      Mark as Week Off
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="leave" className="mt-3 space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Leave Duration</Label>
                    <Select
                      value={leaveType}
                      onValueChange={(v) =>
                        setLeaveType(v as "Full Day Leave" | "Half Day Leave")
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Full Day Leave">Full Day Leave</SelectItem>
                        <SelectItem value="Half Day Leave">Half Day Leave</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">From Date *</Label>
                      <Input
                        type="date"
                        value={leaveFromDate}
                        onChange={(e) => setLeaveFromDate(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">To Date (Optional)</Label>
                      <Input
                        type="date"
                        value={leaveToDate}
                        onChange={(e) => setLeaveToDate(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Reason *</Label>
                    <Input
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      placeholder="Reason for leave..."
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveDayDate(null)}
                    >
                      Close
                    </Button>
                    <Button
                      size="sm"
                      disabled={isSaving || !targetStaffId}
                      onClick={() => void handleApplyLeaveForStaff()}
                    >
                      Apply Leave
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

