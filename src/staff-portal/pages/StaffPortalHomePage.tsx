import React, { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  Clock,
  Coffee,
  IndianRupee,
  Loader2,
  LogIn,
  LogOut,
  Package,
  Target,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { formatDisplayDateTime } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService, type StaffPortalDashboardDto } from "../services/staff-portal.service";

const formatInr = (val: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Number(val || 0),
  );

export function StaffPortalHomePage() {
  const [data, setData] = useState<StaffPortalDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await staffPortalService.getDashboard();
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load Staff Portal dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const handleShiftAction = async (
    action: "login" | "logout" | "break_start" | "break_end",
    breakType?: "Lunch" | "Short Break",
  ) => {
    try {
      setActing(true);
      await staffPortalService.recordShiftAction({
        action,
        breakType,
        location: "Mobile Staff Portal",
      });
      toast.success(
        action === "login"
          ? "Punched in for today's shift!"
          : action === "logout"
            ? "Punched out. Have a great evening!"
            : action === "break_start"
              ? "Break started."
              : "Back on shift!",
      );
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Shift action failed");
    } finally {
      setActing(false);
    }
  };

  if (loading && !data) {
    return (
      <StaffPortalLayout title="Staff Dashboard" subtitle="Loading your workspace...">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#1e3a5f]" />
        </div>
      </StaffPortalLayout>
    );
  }

  const todayState = data?.attendance.todayState ?? "not_logged_in";
  const isFieldAgent = data?.staff.staffType === "Field Agent";

  return (
    <StaffPortalLayout
      title={`Hi, ${data?.staff.name?.split(" ")[0] || "Team"}`}
      subtitle={`Shift ${data?.staff.shiftStartTime?.slice(0, 5) ?? "09:00"} – ${
        data?.staff.shiftEndTime?.slice(0, 5) ?? "18:00"
      }`}
    >
      {/* 1. Shift Punch-In / Punch-Out Hero Card */}
      <Card className="border-0 bg-gradient-to-br from-[#1e3a5f] to-[#0f223d] text-white shadow-lg overflow-hidden">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-sky-300" />
              <span className="text-xs font-bold uppercase tracking-wider text-sky-200">
                Today&apos;s Shift
              </span>
            </div>
            <Badge className="bg-white/15 text-white border-0 text-[11px]">
              {todayState === "not_logged_in" && "Not Punched In"}
              {todayState === "on_shift" && "On Shift"}
              {todayState === "on_break" && "On Break"}
              {todayState === "break_requested" && "Break Requested"}
              {todayState === "logged_out" && "Shift Completed"}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/10 p-3 text-xs">
            <div>
              <div className="text-sky-200/75">Punch In</div>
              <div className="text-sm font-bold mt-0.5">
                {data?.attendance.todayShift.loginTime || "--:--"}
              </div>
            </div>
            <div>
              <div className="text-sky-200/75">Punch Out</div>
              <div className="text-sm font-bold mt-0.5">
                {data?.attendance.todayShift.logoutTime || "--:--"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {todayState === "not_logged_in" && (
              <Button
                disabled={acting}
                onClick={() => void handleShiftAction("login")}
                className="flex-1 min-h-12 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-2 text-sm"
              >
                {acting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                Punch In Now
              </Button>
            )}

            {todayState === "on_shift" && (
              <>
                <Button
                  disabled={acting}
                  variant="secondary"
                  onClick={() => void handleShiftAction("break_start", "Short Break")}
                  className="flex-1 min-h-11 bg-white/15 hover:bg-white/25 text-white border-0 font-semibold gap-1.5"
                >
                  <Coffee className="h-4 w-4" />
                  Take Break
                </Button>
                <Button
                  disabled={acting}
                  onClick={() => void handleShiftAction("logout")}
                  className="flex-1 min-h-11 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5"
                >
                  <LogOut className="h-4 w-4" />
                  Punch Out
                </Button>
              </>
            )}

            {(todayState === "on_break" || todayState === "break_requested") && (
              <Button
                disabled={acting}
                onClick={() => void handleShiftAction("break_end")}
                className="flex-1 min-h-12 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-2"
              >
                Resume Shift
              </Button>
            )}

            {todayState === "logged_out" && (
              <div className="w-full rounded-lg bg-emerald-500/20 border border-emerald-400/30 px-3 py-2 text-center text-xs font-semibold text-emerald-100">
                Today&apos;s shift is complete. Great work!
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. Field Agent Quick Action Cards */}
      {isFieldAgent && data?.fieldOps && (
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Field Operations
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <Link to={"/staff-portal/services" as never}>
              <Card className="border-slate-200 hover:border-blue-300 transition-colors h-full">
                <CardContent className="p-3.5 flex flex-col justify-between h-full">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                    <Wrench className="h-4 w-4" />
                  </span>
                  <div className="mt-2.5">
                    <div className="text-xl font-extrabold text-slate-900">
                      {data.fieldOps.assignedOpenCount + data.fieldOps.inProgressCount}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">Active Jobs</div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link to={"/staff-portal/spares" as never}>
              <Card className="border-slate-200 hover:border-amber-300 transition-colors h-full">
                <CardContent className="p-3.5 flex flex-col justify-between h-full">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-600">
                    <Package className="h-4 w-4" />
                  </span>
                  <div className="mt-2.5">
                    <div className="text-xl font-extrabold text-slate-900">
                      {data.fieldOps.trunkStockItems}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">Trunk Spares</div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link to={"/staff-portal/payments" as never}>
              <Card className="border-slate-200 hover:border-emerald-300 transition-colors h-full">
                <CardContent className="p-3.5 flex flex-col justify-between h-full">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Wallet className="h-4 w-4" />
                  </span>
                  <div className="mt-2.5">
                    <div className="text-base font-extrabold text-slate-900 truncate">
                      {formatInr(data.fieldOps.pendingCashAmount)}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">Cash in Hand</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      )}

      {/* 3. Recent Assigned Services (Field Agent) / Monthly Overview (Office Staff) */}
      {isFieldAgent ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Assigned Services
            </div>
            <Link
              to={"/staff-portal/services" as never}
              className="text-xs font-semibold text-[#1e3a5f] hover:underline"
            >
              View All
            </Link>
          </div>
          {(data?.fieldOps?.recentAssignedServices ?? []).length === 0 ? (
            <Card className="border-dashed border-slate-300">
              <CardContent className="p-6 text-center text-xs text-slate-500">
                No active assigned services right now.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {(data?.fieldOps?.recentAssignedServices ?? []).map((sr) => (
                <Link
                  key={sr.serviceRequestId}
                  to={"/staff-portal/services/$serviceId" as never}
                  params={{ serviceId: sr.serviceRequestId } as never}
                >
                  <Card className="border-slate-200 hover:border-blue-300 transition-colors mb-2.5">
                    <CardContent className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-xs font-extrabold text-[#1e3a5f]">
                            {sr.requestNumber}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {sr.serviceType}
                          </Badge>
                          {sr.productCategoryName && (
                            <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {sr.productCategoryName}
                            </span>
                          )}
                        </div>
                        <Badge
                          className={
                            sr.status === "In Progress"
                              ? "bg-emerald-100 text-emerald-800 border-0 text-[10px]"
                              : "bg-blue-100 text-blue-800 border-0 text-[10px]"
                          }
                        >
                          {sr.status}
                        </Badge>
                      </div>
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {sr.customerName}
                      </div>
                      <div className="text-xs text-slate-600 truncate">
                        {sr.productName || sr.serviceCategory} · {sr.scheduledDate} ({sr.timeSlot})
                      </div>
                      {sr.createdDate ? (
                        <div className="text-[11px] text-slate-500">
                          Assigned: {formatDisplayDateTime(sr.createdDate)}
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Monthly Overview ({data?.attendance.monthYear})
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Link to={"/staff-portal/attendance" as never}>
              <Card className="border-slate-200 hover:border-slate-300 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Attendance</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {data?.attendance.summary.presentDays ?? 0} /{" "}
                      {data?.attendance.summary.scheduledWorkingDays ?? 0} days
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {data?.attendance.summary.leaveDays ?? 0} leaves ·{" "}
                      {data?.attendance.summary.lateDays ?? 0} late
                    </div>
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-600">
                    <CalendarCheck className="h-5 w-5" />
                  </span>
                </CardContent>
              </Card>
            </Link>

            {isFieldAgent && (
              <Link to={"/staff-portal/payroll" as never}>
                <Card className="border-slate-200 hover:border-slate-300 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-slate-500 font-medium">Est. Net Pay</div>
                      <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {formatInr(data?.payroll.netPay ?? 0)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Status: {data?.payroll.paymentStatus ?? "Draft"}
                      </div>
                    </div>
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                      <IndianRupee className="h-5 w-5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            )}

            <Link to={"/staff-portal/targets" as never}>
              <Card className="border-slate-200 hover:border-slate-300 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Target Attainment</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {Math.round(data?.performance.overallAttainmentPct ?? 0)}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Pace: {data?.performance.overallPaceStatus ?? "No Target"}
                    </div>
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Target className="h-5 w-5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      )}
    </StaffPortalLayout>
  );
}
