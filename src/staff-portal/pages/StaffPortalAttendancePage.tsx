import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, Loader2, Plus } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

const toLocalIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const formatDisplayDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS_BADGE: Record<string, string> = {
  Present: "bg-emerald-100 text-emerald-800",
  Late: "bg-amber-100 text-amber-800",
  "Half Day": "bg-orange-100 text-orange-800",
  Absent: "bg-rose-100 text-rose-800",
  "Week Off": "bg-indigo-100 text-indigo-800",
  Leave: "bg-sky-100 text-sky-800",
  Upcoming: "bg-slate-100 text-slate-600",
};

const CALENDAR_CELL_TONE: Record<string, string> = {
  Present: "border-emerald-300 bg-emerald-50/90 text-emerald-900",
  Late: "border-amber-300 bg-amber-50/90 text-amber-900",
  "Half Day": "border-orange-300 bg-orange-50/90 text-orange-900",
  Absent: "border-rose-300 bg-rose-50/90 text-rose-900",
  "Week Off": "border-indigo-300 bg-indigo-50/90 text-indigo-900",
  Leave: "border-sky-300 bg-sky-50/90 text-sky-900",
  Upcoming: "border-slate-200 border-dashed bg-slate-50/70 text-slate-600",
};

export function StaffPortalAttendancePage() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<"Full Day Leave" | "Half Day Leave">("Full Day Leave");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const today = new Date();
    return { from: today, to: today };
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await staffPortalService.getAttendance(month);
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    void load();
  }, [load]);

  const calendarGrid = useMemo(() => {
    const days: any[] = data?.days ?? [];
    const [y, m] = month.split("-").map(Number);
    const firstDow = y && m ? new Date(y, m - 1, 1).getDay() : 1;
    const leadingBlankCells = (firstDow + 6) % 7;
    return { days, leadingBlankCells };
  }, [data?.days, month]);

  useEffect(() => {
    const days: any[] = data?.days ?? [];
    if (days.length === 0) return;
    if (!days.some((d) => d.date === selectedDate)) {
      const todayCell = days.find((d) => d.isToday);
      setSelectedDate(todayCell ? todayCell.date : days[0].date);
    }
  }, [data?.days, selectedDate]);

  const selectedDay = useMemo(
    () => (data?.days ?? []).find((d: any) => d.date === selectedDate) ?? null,
    [data?.days, selectedDate],
  );

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Please enter a leave reason");
      return;
    }
    if (!dateRange?.from) {
      toast.error("Please select a date or date range");
      return;
    }
    try {
      setSubmitting(true);
      const fromIso = toLocalIso(dateRange.from);
      const toIso =
        leaveType === "Half Day Leave" || !dateRange.to
          ? fromIso
          : toLocalIso(dateRange.to);
      await staffPortalService.applyLeave({
        leaveType,
        fromDate: fromIso,
        toDate: toIso,
        reason: reason.trim(),
      });
      toast.success("Leave request submitted");
      setLeaveOpen(false);
      setLeaveType("Full Day Leave");
      const today = new Date();
      setDateRange({ from: today, to: today });
      setReason("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit leave request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StaffPortalLayout title="Attendance & Leaves" subtitle="Monthly shift logs & leave requests">
      <div className="flex items-center justify-between gap-2">
        <Input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="h-10 w-44 bg-white"
        />
        <Button
          size="sm"
          onClick={() => setLeaveOpen(true)}
          className="h-10 bg-[#1e3a5f] hover:bg-[#162d4a] text-white gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Apply Leave
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e3a5f]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Present", val: data?.summary?.presentDays ?? 0, tone: "text-emerald-600" },
              { label: "Late", val: data?.summary?.lateDays ?? 0, tone: "text-amber-600" },
              { label: "Leaves", val: data?.summary?.leaveDays ?? 0, tone: "text-sky-600" },
              { label: "Absent", val: data?.summary?.absentDays ?? 0, tone: "text-rose-600" },
            ].map((stat) => (
              <Card key={stat.label} className="border-slate-200">
                <CardContent className="p-3 text-center">
                  <div className={`text-lg font-extrabold ${stat.tone}`}>{stat.val}</div>
                  <div className="text-[11px] text-slate-500 font-medium">{stat.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Calendar View */}
          <Card className="border-slate-200">
            <CardContent className="p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <CalendarDays className="h-4 w-4 text-[#1e3a5f]" />
                  <span>Attendance Calendar</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Active
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Week-Off
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Leave
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-slate-400 bg-slate-100" /> Upcoming
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="py-1">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: calendarGrid.leadingBlankCells }).map((_, idx) => (
                  <div key={`blank-${idx}`} className="h-14 rounded-lg bg-slate-50/70" />
                ))}

                {calendarGrid.days.map((day: any) => {
                  const dayNum = Number(day.dayOfMonth ?? String(day.date).split("-")[2]);
                  const isUpcoming = day.status === "Upcoming" || (day.isFuture && !day.isToday && day.status !== "Week Off" && day.status !== "Leave");
                  const effectiveKey = isUpcoming ? "Upcoming" : day.status;
                  const cellTone =
                    CALENDAR_CELL_TONE[effectiveKey] ?? "border-slate-200 bg-white text-slate-800";
                  const isSelected = day.date === selectedDate;
                  const shortLabel =
                    day.status === "Week Off"
                      ? "W-Off"
                      : day.status === "Leave"
                        ? day.leaveStatus === "Pending"
                          ? "Leave*"
                          : "Leave"
                        : isUpcoming
                          ? "Upcmg"
                          : day.status === "Present"
                            ? "Active"
                            : day.status === "Half Day"
                              ? "Half"
                              : day.status;

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDate(day.date)}
                      className={`h-14 rounded-lg border p-1 flex flex-col items-start justify-between text-left transition cursor-pointer ${cellTone} ${
                        day.isToday ? "ring-2 ring-[#1e3a5f]" : ""
                      } ${isSelected ? "outline outline-2 outline-offset-1 outline-slate-900" : ""}`}
                    >
                      <span className="text-[11px] font-bold leading-none tabular-nums">{dayNum}</span>
                      <span className="w-full truncate text-[9px] font-semibold leading-tight">
                        {shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedDay && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{selectedDay.date}</span>
                      {selectedDay.isToday && (
                        <span className="text-[10px] font-semibold text-[#1e3a5f]">(Today)</span>
                      )}
                      {selectedDay.isFuture && !selectedDay.isToday && (
                        <span className="text-[10px] font-semibold text-sky-600">(Upcoming)</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {selectedDay.status === "Leave" ? (
                        <>
                          {selectedDay.leaveType || "Leave"}
                          {selectedDay.leaveStatus ? ` · ${selectedDay.leaveStatus}` : ""}
                          {selectedDay.leaveReason ? ` · ${selectedDay.leaveReason}` : ""}
                        </>
                      ) : selectedDay.status === "Week Off" ? (
                        selectedDay.weekOffMovedReason
                          ? `Week Off · ${selectedDay.weekOffMovedReason}`
                          : "Scheduled Week Off"
                      ) : selectedDay.isFuture && !selectedDay.isToday ? (
                        "Upcoming scheduled working day"
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {selectedDay.loginTime ? `In ${selectedDay.loginTime}` : "No punch"}
                          {selectedDay.logoutTime ? ` · Out ${selectedDay.logoutTime}` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge className={`border-0 text-[10px] shrink-0 ${STATUS_BADGE[selectedDay.status] ?? "bg-slate-100"}`}>
                    {selectedDay.status === "Leave" && selectedDay.leaveStatus === "Pending"
                      ? "Leave (Pending)"
                      : selectedDay.status === "Present"
                        ? "Active"
                        : selectedDay.status}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {(data?.leaveRequests ?? []).length > 0 && (
            <Card className="border-slate-200">
              <CardContent className="p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Leave Requests ({data.leaveRequests.length})
                </div>
                <div className="space-y-2">
                  {data.leaveRequests.map((lv: any) => (
                    <div
                      key={lv.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {lv.type} · {lv.from} → {lv.to}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{lv.reason}</div>
                      </div>
                      <Badge
                        className={`border-0 text-[10px] shrink-0 ${
                          lv.status === "Approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : lv.status === "Pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {lv.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Sheet open={leaveOpen} onOpenChange={setLeaveOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl max-w-2xl mx-auto">
          <SheetHeader>
            <SheetTitle>Apply for Leave</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleApplyLeave} className="mt-4 space-y-3">
            <div>
              <Label className="text-xs">Leave Type</Label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {(["Full Day Leave", "Half Day Leave"] as const).map((lt) => (
                  <button
                    key={lt}
                    type="button"
                    onClick={() => {
                      setLeaveType(lt);
                      if (lt === "Half Day Leave" && dateRange?.from) {
                        setDateRange({ from: dateRange.from, to: dateRange.from });
                      }
                    }}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      leaveType === lt
                        ? "border-[#1e3a5f] bg-[#1e3a5f] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {lt}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-xs">
                {leaveType === "Half Day Leave"
                  ? "Select Date"
                  : "Select Date or Date Range"}
              </Label>
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-1 w-full justify-between font-normal text-xs h-10 bg-white"
                  >
                    <span className="truncate">
                      {dateRange?.from
                        ? leaveType === "Half Day Leave" ||
                          !dateRange.to ||
                          toLocalIso(dateRange.from) === toLocalIso(dateRange.to)
                          ? formatDisplayDate(dateRange.from)
                          : `${formatDisplayDate(dateRange.from)} → ${formatDisplayDate(dateRange.to)}`
                        : "Pick a date or range"}
                    </span>
                    <CalendarDays className="h-4 w-4 text-slate-500 shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  {leaveType === "Half Day Leave" ? (
                    <Calendar
                      mode="single"
                      selected={dateRange?.from}
                      onSelect={(day) => {
                        if (day) {
                          setDateRange({ from: day, to: day });
                          setDatePickerOpen(false);
                        }
                      }}
                      initialFocus
                    />
                  ) : (
                    <Calendar
                      mode="range"
                      selected={dateRange}
                      onSelect={(range) => setDateRange(range)}
                      numberOfMonths={1}
                      initialFocus
                    />
                  )}
                </PopoverContent>
              </Popover>
              <p className="mt-1 text-[11px] text-slate-500">
                {leaveType === "Half Day Leave"
                  ? "Single date (0.5 day)"
                  : "Click one date for a single day, or click start & end dates for a range."}
              </p>
            </div>
            <div>
              <Label className="text-xs">Reason</Label>
              <Textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for leave..."
                required
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full min-h-11 bg-[#1e3a5f] text-white">
              {submitting ? "Submitting..." : "Submit Leave Request"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </StaffPortalLayout>
  );
}
