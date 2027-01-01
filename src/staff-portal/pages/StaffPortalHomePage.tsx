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
  MapPin,
  Package,
  RefreshCw,
  Target,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  formatDistanceLabel,
  haversineDistanceMeters,
} from "@/features/masters/services/geofences.service";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { formatDisplayDateTime } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  const [confirmShift, setConfirmShift] = useState<{
    action: "login" | "logout" | "break_start" | "break_end";
    breakType?: "Lunch" | "Short Break";
  } | null>(null);
  const [geoPolicy, setGeoPolicy] = useState<{
    geofenceMode: "everywhere" | "restricted";
    locations: Array<{
      id: string;
      name: string;
      latitude: number | null;
      longitude: number | null;
      radiusMeters: number;
    }>;
  } | null>(null);
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const captureGps = useCallback((): Promise<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null> => {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        setGpsError("GPS is not supported on this device.");
        resolve(null);
        return;
      }
      setLocating(true);
      setGpsError(null);

      const finishSuccess = (pos: GeolocationPosition) => {
        const fix = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setCoords(fix);
        setLocating(false);
        resolve(fix);
      };

      const finishError = (err: GeolocationPositionError) => {
        const friendly =
          err.code === 1
            ? "Location permission denied. Allow location access in browser settings."
            : err.code === 3
              ? "GPS timed out. Move near a window or turn on High Accuracy location and retry."
              : "Location unavailable. Check that GPS / Location Services are turned on.";
        setGpsError(friendly);
        setLocating(false);
        resolve(null);
      };

      // Stage 1: Try high-accuracy GPS (reusing a recent fix up to 30s old)
      navigator.geolocation.getCurrentPosition(
        finishSuccess,
        (err) => {
          // Stage 2: On timeout (3) or unavailable (2), fall back to faster Wi-Fi / network location
          if (err.code === 2 || err.code === 3) {
            navigator.geolocation.getCurrentPosition(finishSuccess, finishError, {
              enableHighAccuracy: false,
              timeout: 12000,
              maximumAge: 60000,
            });
            return;
          }
          finishError(err);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
      );
    });
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [res, geo] = await Promise.all([
        staffPortalService.getDashboard(),
        staffPortalService.getGeofenceStatus().catch(() => null),
      ]);
      setData(res);
      if (geo) setGeoPolicy(geo);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load Staff Portal dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    void captureGps();
    const onFocus = () => {
      void load();
      void captureGps();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load, captureGps]);

  const geofenceCheck = (() => {
    if (!geoPolicy || geoPolicy.geofenceMode === "everywhere") {
      return { restricted: false, allowed: true, label: "Everywhere · GPS Tracking Active" };
    }
    if (!coords) {
      return {
        restricted: true,
        allowed: false,
        label: gpsError || (locating ? "Fetching GPS location..." : "Waiting for GPS fix"),
      };
    }
    const locs = geoPolicy.locations.filter((l) => l.latitude !== null && l.longitude !== null);
    if (locs.length === 0) {
      return {
        restricted: true,
        allowed: false,
        label: "No allowed location assigned. Contact admin.",
      };
    }
    let nearestName = locs[0].name;
    let nearestDist = Infinity;
    let nearestRadius = locs[0].radiusMeters;
    const buffer = Math.min(Math.max(coords.accuracy || 0, 0), 30);
    for (const loc of locs) {
      const dist = haversineDistanceMeters(
        coords.latitude,
        coords.longitude,
        loc.latitude!,
        loc.longitude!,
      );
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestName = loc.name;
        nearestRadius = loc.radiusMeters;
      }
      if (dist <= loc.radiusMeters + buffer) {
        return {
          restricted: true,
          allowed: true,
          label: `Inside ${loc.name} (${formatDistanceLabel(dist)} / ${formatDistanceLabel(loc.radiusMeters)})`,
        };
      }
    }
    return {
      restricted: true,
      allowed: false,
      label: `Outside ${nearestName} (${formatDistanceLabel(nearestDist)} away · max ${formatDistanceLabel(nearestRadius)})`,
    };
  })();

  const handleShiftAction = async (
    action: "login" | "logout" | "break_start" | "break_end",
    breakType?: "Lunch" | "Short Break",
  ) => {
    try {
      setActing(true);
      let latestCoords = coords;
      if (action === "login" || action === "logout") {
        const fresh = await captureGps();
        if (fresh) latestCoords = fresh;
      }
      await staffPortalService.recordShiftAction({
        action,
        breakType,
        location: "Mobile Staff Portal",
        latitude: latestCoords?.latitude ?? null,
        longitude: latestCoords?.longitude ?? null,
        accuracyMeters: latestCoords?.accuracy ?? null,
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

          <div className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-3 py-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin
                className={`h-3.5 w-3.5 shrink-0 ${
                  geofenceCheck.allowed ? "text-emerald-300" : "text-rose-300"
                }`}
              />
              <span className="truncate font-medium text-white/95">{geofenceCheck.label}</span>
            </div>
            <button
              type="button"
              onClick={() => void captureGps()}
              disabled={locating}
              className="shrink-0 text-sky-200 hover:text-white cursor-pointer"
              title="Refresh GPS location"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${locating ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {todayState === "not_logged_in" && (
              <Button
                disabled={acting || (geofenceCheck.restricted && !geofenceCheck.allowed)}
                onClick={() => setConfirmShift({ action: "login" })}
                className="flex-1 min-h-12 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-2 text-sm disabled:opacity-60"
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
                  onClick={() => setConfirmShift({ action: "break_start", breakType: "Short Break" })}
                  className="flex-1 min-h-11 bg-white/15 hover:bg-white/25 text-white border-0 font-semibold gap-1.5"
                >
                  <Coffee className="h-4 w-4" />
                  Take Break
                </Button>
                <Button
                  disabled={acting || (geofenceCheck.restricted && !geofenceCheck.allowed)}
                  onClick={() => setConfirmShift({ action: "logout" })}
                  className="flex-1 min-h-11 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  Punch Out
                </Button>
              </>
            )}

            {(todayState === "on_break" || todayState === "break_requested") && (
              <Button
                disabled={acting}
                onClick={() => setConfirmShift({ action: "break_end" })}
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

      {/* Shift Action Confirmation Pop-up */}
      <AlertDialog
        open={confirmShift !== null}
        onOpenChange={(open) => {
          if (!open && !acting) setConfirmShift(null);
        }}
      >
        <AlertDialogContent className="inset-x-auto bottom-auto left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5 sm:p-6 data-[state=closed]:slide-out-to-bottom-0 data-[state=open]:slide-in-from-bottom-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 [&>div:first-child]:hidden">
          <AlertDialogHeader className="text-center sm:text-center">
            <AlertDialogTitle>
              {confirmShift?.action === "login"
                ? "Punch In?"
                : confirmShift?.action === "logout"
                  ? "Punch Out?"
                  : confirmShift?.action === "break_start"
                    ? "Start Break?"
                    : "Resume Shift?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmShift?.action === "login"
                ? "Are you sure you want to punch in for today's shift?"
                : confirmShift?.action === "logout"
                  ? "Are you sure you want to punch out and end today's shift?"
                  : confirmShift?.action === "break_start"
                    ? "Are you sure you want to start your break?"
                    : "Are you sure you want to end your break and resume shift?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-center">
            <AlertDialogCancel disabled={acting} className="cursor-pointer">
              No
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={acting}
              className="cursor-pointer gap-1.5"
              onClick={async (e) => {
                e.preventDefault();
                if (!confirmShift || acting) return;
                await handleShiftAction(confirmShift.action, confirmShift.breakType);
                setConfirmShift(null);
              }}
            >
              {acting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Yes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
