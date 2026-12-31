import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PaginationBar, StatCard } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  buildGoogleMapsUrl,
  formatDistanceLabel,
  geofencesService,
  type GeofenceLocationDto,
} from "@/features/masters/services/geofences.service";
import {
  staffAttendanceService,
  type GlobalAttendanceLogItem,
  type GlobalAttendanceLogsResponse,
} from "../services/staff-attendance.service";
import { formatMinutesToHours } from "../utils/staff-attendance-mock";

function LocationPinLink({
  lat,
  lng,
  label,
  distanceMeters,
  source,
  overrideReason,
}: {
  lat: number | null;
  lng: number | null;
  label: string | null;
  distanceMeters: number | null;
  source: string | null;
  overrideReason: string | null;
}) {
  const url = buildGoogleMapsUrl(lat, lng);
  if (source === "admin_override") {
    return (
      <div className="space-y-0.5">
        <Badge
          variant="outline"
          className="bg-amber-50 text-amber-800 border-amber-300 text-[10px] gap-1"
          title={overrideReason || "Administrator override"}
        >
          <ShieldAlert className="h-3 w-3" />
          Admin Override
        </Badge>
        {overrideReason && (
          <div className="text-[10px] text-muted-foreground max-w-[170px] truncate" title={overrideReason}>
            {overrideReason}
          </div>
        )}
      </div>
    );
  }
  if (!url) {
    return (
      <span className="text-[11px] text-muted-foreground">
        {label || "—"}
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium"
      title={`Open ${lat?.toFixed(5)}, ${lng?.toFixed(5)} in Google Maps`}
    >
      <MapPin className="h-3 w-3 shrink-0" />
      <span className="truncate max-w-[130px]">{label || "View Map"}</span>
      {distanceMeters !== null && (
        <span className="text-[10px] text-muted-foreground">
          ({formatDistanceLabel(distanceMeters)})
        </span>
      )}
      <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
    </a>
  );
}

export function GlobalAttendanceListTab() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [geofenceId, setGeofenceId] = useState("all");
  const [source, setSource] = useState<"all" | "staff_portal" | "admin_override">("all");
  const [missedOnly, setMissedOnly] = useState(false);
  const [search, setSearch] = useState("");

  const [geofences, setGeofences] = useState<GeofenceLocationDto[]>([]);
  const [result, setResult] = useState<GlobalAttendanceLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Admin Override Punch-Out modal
  const [overrideTarget, setOverrideTarget] = useState<GlobalAttendanceLogItem | null>(null);
  const [overrideReason, setOverrideReason] = useState("");
  const [submittingOverride, setSubmittingOverride] = useState(false);

  useEffect(() => {
    geofencesService
      .listOptions()
      .then((rows) => setGeofences(Array.isArray(rows) ? rows : []))
      .catch(() => setGeofences([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await staffAttendanceService.getGlobalAttendanceLogs({
        page,
        limit: pageSize,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        geofenceId: geofenceId !== "all" ? geofenceId : undefined,
        source,
        missedPunchOutOnly: missedOnly,
        search,
      });
      setResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load attendance list");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, fromDate, toDate, geofenceId, source, missedOnly, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleConfirmOverridePunchOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget) return;
    if (overrideReason.trim().length < 3) {
      toast.error("Please enter a reason (at least 3 characters).");
      return;
    }
    setSubmittingOverride(true);
    try {
      await staffAttendanceService.recordShiftAction(overrideTarget.staffId, {
        action: "logout",
        workDate: overrideTarget.workDate,
        overrideReason: overrideReason.trim(),
        location: "Admin Override",
      });
      toast.success(`Punch-out recorded for ${overrideTarget.staffName} (Admin Override).`);
      setOverrideTarget(null);
      setOverrideReason("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record punch-out override");
    } finally {
      setSubmittingOverride(false);
    }
  };

  const summary = result?.summary ?? {
    totalLogs: 0,
    activeOnShift: 0,
    missedPunchOuts: 0,
    adminOverrides: 0,
  };
  const rows = result?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Logs" value={String(summary.totalLogs)} icon={Users} />
        <StatCard label="On Shift Today" value={String(summary.activeOnShift)} icon={Clock} tone="success" />
        <StatCard
          label="Admin Overrides"
          value={String(summary.adminOverrides)}
          icon={ShieldAlert}
          tone="warning"
        />
        <StatCard
          label="Missed Punch-Outs"
          value={String(summary.missedPunchOuts)}
          icon={AlertTriangle}
          tone={summary.missedPunchOuts > 0 ? "destructive" : "muted"}
        />
      </div>

      {/* Filters */}
      <Card className="border-border/70">
        <CardContent className="p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
            <div className="lg:col-span-2 relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search staff name, code, or location..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase text-muted-foreground">From</Label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase text-muted-foreground">To</Label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase text-muted-foreground">Geofence</Label>
              <Select
                value={geofenceId}
                onValueChange={(v) => {
                  setGeofenceId(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {geofences
                    .filter((g) => !g.isEverywhere)
                    .map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] uppercase text-muted-foreground">Source</Label>
              <Select
                value={source}
                onValueChange={(v) => {
                  setSource(v as "all" | "staff_portal" | "admin_override");
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="staff_portal">Staff GPS</SelectItem>
                  <SelectItem value="admin_override">Admin Override</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <Switch
                checked={missedOnly}
                onCheckedChange={(v) => {
                  setMissedOnly(v);
                  setPage(1);
                }}
              />
              <span className="text-rose-700 font-semibold">Show Missed Punch-Outs Only</span>
            </label>
            <Button variant="outline" size="sm" onClick={() => void load()} className="h-8 gap-1.5 text-xs">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden border-border/70">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 border-b text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2.5">Date</th>
                <th className="text-left px-3 py-2.5">Staff</th>
                <th className="text-left px-3 py-2.5">Punch In &amp; Location</th>
                <th className="text-left px-3 py-2.5">Punch Out &amp; Location</th>
                <th className="text-right px-3 py-2.5">Net Hours</th>
                <th className="text-left px-3 py-2.5">Policy</th>
                <th className="text-right px-3 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin inline-block mr-2" />
                    Loading attendance logs...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    No attendance logs match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.isMissedPunchOut
                        ? "bg-rose-50/70 hover:bg-rose-50"
                        : "hover:bg-muted/20"
                    }
                  >
                    <td className="px-3 py-2.5 font-medium whitespace-nowrap">{row.workDate}</td>
                    <td className="px-3 py-2.5">
                      <Link
                        to="/staff-list/$staffId"
                        params={{ staffId: row.staffId }}
                        className="font-semibold text-foreground hover:text-primary hover:underline block"
                      >
                        {row.staffName}
                      </Link>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {row.staffCode} · {row.staffType}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-foreground">{row.loginTime || "—"}</div>
                      <LocationPinLink
                        lat={row.loginLatitude}
                        lng={row.loginLongitude}
                        label={row.loginGeofenceName || row.location}
                        distanceMeters={row.loginDistanceMeters}
                        source={row.loginSource}
                        overrideReason={row.loginOverrideReason}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      {row.logoutTime ? (
                        <>
                          <div className="font-semibold text-foreground">{row.logoutTime}</div>
                          <LocationPinLink
                            lat={row.logoutLatitude}
                            lng={row.logoutLongitude}
                            label={row.logoutGeofenceName}
                            distanceMeters={row.logoutDistanceMeters}
                            source={row.logoutSource}
                            overrideReason={row.logoutOverrideReason}
                          />
                        </>
                      ) : row.isMissedPunchOut ? (
                        <Badge className="bg-rose-100 text-rose-800 border border-rose-300 text-[10px] gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Missed Punch-Out
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                          On Shift
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                      {row.netMinutes > 0 ? formatMinutesToHours(row.netMinutes) : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="outline" className="text-[10px]">
                        {row.geofenceMode === "restricted" ? "Restricted" : "Everywhere"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {!row.logoutTime && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setOverrideTarget(row);
                            setOverrideReason("");
                          }}
                          className="h-7 gap-1 text-[11px] border-amber-300 text-amber-800 hover:bg-amber-50"
                        >
                          <LogOut className="h-3 w-3" />
                          Punch Out
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={page}
          pageSize={pageSize}
          totalItems={result?.total ?? 0}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setPageSize(sz);
            setPage(1);
          }}
        />
      </Card>

      <Dialog
        open={Boolean(overrideTarget)}
        onOpenChange={(open) => {
          if (!open && !submittingOverride) setOverrideTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-800">
              <ShieldAlert className="h-5 w-5" />
              Admin Override Punch-Out
            </DialogTitle>
            <DialogDescription>
              Manually record punch-out for{" "}
              <strong>{overrideTarget?.staffName}</strong> ({overrideTarget?.workDate}). This will
              be tagged as <strong>Admin Override</strong> in attendance logs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmOverridePunchOut} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Override Reason *</Label>
              <Textarea
                rows={3}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g. Emergency customer visit outside geofence zone; staff forgot to punch out"
                required
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOverrideTarget(null)}
                disabled={submittingOverride}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingOverride} className="bg-amber-600 hover:bg-amber-500 text-white">
                {submittingOverride ? "Recording..." : "Confirm Punch-Out"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
