import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

const STATUS_BADGE: Record<string, string> = {
  Present: "bg-emerald-100 text-emerald-800",
  Late: "bg-amber-100 text-amber-800",
  "Half Day": "bg-orange-100 text-orange-800",
  Absent: "bg-rose-100 text-rose-800",
  "Week Off": "bg-slate-100 text-slate-600",
  Leave: "bg-sky-100 text-sky-800",
  Upcoming: "bg-slate-50 text-slate-400",
};

export function StaffPortalAttendancePage() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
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

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Please enter a leave reason");
      return;
    }
    try {
      setSubmitting(true);
      await staffPortalService.applyLeave({ fromDate, toDate, reason: reason.trim() });
      toast.success("Leave request submitted");
      setLeaveOpen(false);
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

          <Card className="border-slate-200">
            <CardContent className="p-0 divide-y divide-slate-100">
              {(data?.days ?? [])
                .filter(
                  (d: any) =>
                    !d.isFuture ||
                    d.isToday ||
                    d.status === "Week Off" ||
                    d.status === "Leave",
                )
                .slice()
                .reverse()
                .map((day: any) => (
                  <div key={day.date} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CalendarDays className="h-4 w-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">
                          {day.date}
                          {day.isFuture && !day.isToday && (
                            <span className="ml-1.5 text-[10px] font-medium text-sky-600">
                              (Upcoming)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {day.status === "Leave"
                            ? `${day.leaveType || "Leave"}${day.leaveStatus ? ` (${day.leaveStatus})` : ""}${day.leaveReason ? ` · ${day.leaveReason}` : ""}`
                            : day.status === "Week Off"
                              ? day.weekOffMovedReason
                                ? `Week Off · ${day.weekOffMovedReason}`
                                : "Scheduled Week Off"
                              : `${day.loginTime ? `In ${day.loginTime}` : "No punch"}${day.logoutTime ? ` · Out ${day.logoutTime}` : ""}`}
                        </div>
                      </div>
                    </div>
                    <Badge className={`border-0 text-[10px] shrink-0 ${STATUS_BADGE[day.status] ?? "bg-slate-100"}`}>
                      {day.status}
                    </Badge>
                  </div>
                ))}
            </CardContent>
          </Card>
        </>
      )}

      <Sheet open={leaveOpen} onOpenChange={setLeaveOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl max-w-2xl mx-auto">
          <SheetHeader>
            <SheetTitle>Apply for Leave</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleApplyLeave} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">From Date</Label>
                <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs">To Date</Label>
                <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} required />
              </div>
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
