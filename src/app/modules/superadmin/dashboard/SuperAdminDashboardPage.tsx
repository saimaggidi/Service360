import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  PauseCircle,
  PlusCircle,
  RefreshCw,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBytes } from "../shared-components/format-bytes";
import {
  formatDuration,
  formatUnixDateTime,
  superAdminApi,
} from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

const PRESETS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "custom", label: "Custom" },
] as const;

export function SuperAdminDashboardPage() {
  const [preset, setPreset] = useState<string>("7d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<any | null>(null);
  const [supportSummary, setSupportSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [kpiModal, setKpiModal] = useState<{
    title: string;
    metric: string;
    loading: boolean;
    items: Array<{
      id: string;
      organizationId?: string | null;
      title: string;
      subtitle: string;
      badge: string;
      timestamp: number;
    }>;
  } | null>(null);

  const kpiRequestSeq = useRef(0);

  const openKpiModal = async (metric: string, title: string) => {
    const reqId = ++kpiRequestSeq.current;
    setKpiModal({ title, metric, loading: true, items: [] });
    try {
      const res = await superAdminApi.getDashboardKpiDetails({
        metric,
        preset,
        fromDate: preset === "custom" ? fromDate : undefined,
        toDate: preset === "custom" ? toDate : undefined,
      });
      if (kpiRequestSeq.current !== reqId) return;
      setKpiModal({ title, metric, loading: false, items: res?.items ?? [] });
    } catch (err) {
      if (kpiRequestSeq.current !== reqId) return;
      toast.error(err instanceof Error ? err.message : "Failed to load details");
      setKpiModal((prev) => (prev ? { ...prev, loading: false } : null));
    }
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [res, supRes] = await Promise.all([
        superAdminApi.getDashboard({
          preset,
          fromDate: preset === "custom" ? fromDate : undefined,
          toDate: preset === "custom" ? toDate : undefined,
        }),
        superAdminApi.getSupportSummary().catch(() => null),
      ]);
      setData(res);
      setSupportSummary(supRes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load Super Admin dashboard");
    } finally {
      setLoading(false);
    }
  }, [preset, fromDate, toDate]);

  useEffect(() => {
    if (preset === "custom" && (!fromDate || !toDate)) return;
    void load();
  }, [load, preset, fromDate, toDate]);

  const kpis = data?.kpis ?? {};
  const loginLogout = data?.loginLogoutAnalytics ?? {};
  const userAnalytics = data?.userAnalytics ?? {};
  const orgAnalytics = data?.organizationAnalytics ?? {};

  const kpiCards = [
    { metric: "total_organizations", label: "Total Organizations", value: kpis.totalOrganizations ?? 0, icon: Building2, tone: "text-indigo-600 bg-indigo-50" },
    { metric: "active_organizations", label: "Active Organizations", value: kpis.activeOrganizations ?? 0, icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50" },
    { metric: "inactive_organizations", label: "Inactive Organizations", value: kpis.inactiveOrganizations ?? 0, icon: XCircle, tone: "text-slate-600 bg-slate-100" },
    { metric: "suspended_organizations", label: "Suspended Organizations", value: kpis.suspendedOrganizations ?? 0, icon: PauseCircle, tone: "text-rose-600 bg-rose-50" },
    { metric: "total_users", label: "Total Registered Users", value: kpis.totalRegisteredUsers ?? 0, icon: Users, tone: "text-blue-600 bg-blue-50" },
    { metric: "currently_active_users", label: "Currently Active Users", value: kpis.currentlyActiveUsers ?? 0, icon: Activity, tone: "text-emerald-600 bg-emerald-50" },
    { metric: "total_logins_today", label: "Total Logins Today", value: kpis.totalLoginsToday ?? 0, icon: LogIn, tone: "text-sky-600 bg-sky-50" },
    { metric: "orgs_logged_in_today", label: "Orgs Logged In Today", value: kpis.organizationsLoggedInToday ?? 0, icon: Building2, tone: "text-cyan-600 bg-cyan-50" },
    { metric: "total_logouts_today", label: "Total Logouts Today", value: kpis.totalLogoutsToday ?? 0, icon: LogOut, tone: "text-violet-600 bg-violet-50" },
    { metric: "new_organizations_today", label: "New Organizations Today", value: kpis.newOrganizationsToday ?? 0, icon: PlusCircle, tone: "text-teal-600 bg-teal-50" },
    { metric: "failed_login_attempts", label: "Failed Login Attempts", value: kpis.failedLoginAttempts ?? 0, icon: AlertTriangle, tone: "text-amber-600 bg-amber-50" },
  ];

  return (
    <SuperAdminLayout title="Global Platform Dashboard" breadcrumb="Dashboard">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={preset === p.id ? "default" : "outline"}
              className="h-8 text-xs"
              onClick={() => setPreset(p.id)}
            >
              {p.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {preset === "custom" && (
            <>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 w-36 text-xs"
              />
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 w-36 text-xs"
              />
            </>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card
              key={c.metric}
              onClick={() => void openKpiModal(c.metric, c.label)}
              className="border-slate-200 cursor-pointer hover:border-indigo-300 hover:shadow-sm transition"
            >
              <CardContent className="p-4 flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">{c.label}</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {loading && !data ? "—" : Number(c.value).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${c.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center py-12 text-slate-500 text-sm">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading analytics...
        </div>
      ) : (
        <>
          {/* Login/Logout + User Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-indigo-600" />
                  Login &amp; Logout Session Analytics
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Total Sessions</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">{loginLogout.totalSessions ?? 0}</div>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3">
                  <div className="text-emerald-700">Active Sessions</div>
                  <div className="text-lg font-bold text-emerald-900 mt-0.5">{loginLogout.currentlyActiveSessions ?? 0}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Avg Session Duration</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">
                    {formatDuration(loginLogout.avgSessionDurationSeconds)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">First Login</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {formatUnixDateTime(loginLogout.firstLoginAt)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Last Login</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {formatUnixDateTime(loginLogout.lastLoginAt)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Last Logout</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {formatUnixDateTime(loginLogout.lastLogoutAt)}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Recently Registered Users
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 text-xs">
                {(userAnalytics.recentUsers ?? []).length === 0 ? (
                  <div className="text-slate-500 py-4 text-center">No users registered yet.</div>
                ) : (
                  (userAnalytics.recentUsers ?? []).map((u: any) => (
                    <div key={u.userId} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{u.fullName}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {u.email} · {u.organizationName || "—"}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {formatUnixDateTime(u.createdDate)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Organization Activity & Registration Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2 border-slate-200">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold">Organization Activity &amp; User Distribution</CardTitle>
                <Link to="/superadmin/organizations" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View All
                </Link>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[11px] uppercase text-slate-500">
                      <th className="py-2 pr-3">Organization</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3 text-right">Users</th>
                      <th className="py-2 pr-3 text-right">Sessions</th>
                      <th className="py-2 text-right">Last Login</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(orgAnalytics.topOrganizations ?? []).map((org: any) => (
                      <tr key={org.organizationId} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">
                          <Link
                            to="/superadmin/organizations/$orgId"
                            params={{ orgId: org.organizationId }}
                            className="hover:text-indigo-600 hover:underline"
                          >
                            {org.organizationName}
                          </Link>
                          <div className="text-[10px] text-slate-500">{org.organizationCode}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge
                            className={
                              org.status === "active"
                                ? "bg-emerald-100 text-emerald-800 border-0"
                                : org.status === "suspended"
                                  ? "bg-rose-100 text-rose-800 border-0"
                                  : "bg-slate-100 text-slate-700 border-0"
                            }
                          >
                            {org.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{org.userCount}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-semibold">{org.sessionCount}</td>
                        <td className="py-2.5 text-right text-slate-500">{formatUnixDateTime(org.lastLoginAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">Daily Org Registrations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {(orgAnalytics.registrationTrend ?? []).length === 0 ? (
                  <div className="text-slate-500 py-6 text-center">No registrations in selected range.</div>
                ) : (
                  (orgAnalytics.registrationTrend ?? []).map((pt: any) => (
                    <div key={pt.day} className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 tabular-nums">{pt.day}</span>
                      <div className="flex items-center gap-2 flex-1 max-w-[160px]">
                        <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${Math.min(100, pt.registrations * 20)}%` }} />
                        <span className="font-bold text-slate-900 tabular-nums">{pt.registrations}</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Free Demo Requests & Support Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-slate-200">
              <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold">
                  Request Free Demo ({supportSummary?.demoRequestsTotal ?? 0})
                </CardTitle>
                <Link
                  to="/superadmin/support"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View All
                </Link>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {!(supportSummary?.recentDemos?.length > 0) ? (
                  <div className="text-slate-500 py-6 text-center">
                    No free demo requests received yet.
                  </div>
                ) : (
                  supportSummary.recentDemos.map((d: any) => (
                    <div
                      key={d.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {d.fullName} {d.organizationName ? `· ${d.organizationName}` : ""}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {d.email} {d.phone ? `· ${d.phone}` : ""}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {d.status || "New"}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold">
                  Recent Support &amp; Feedback ({supportSummary?.supportTicketsOpen ?? 0} Open)
                </CardTitle>
                <Link
                  to="/superadmin/support"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Manage Tickets
                </Link>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {!(supportSummary?.recentTickets?.length > 0) ? (
                  <div className="text-slate-500 py-6 text-center">
                    No organization or staff support tickets yet.
                  </div>
                ) : (
                  supportSummary.recentTickets.map((t: any) => (
                    <div
                      key={t.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {t.ticketNumber} · {t.subject}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {t.organizationName} · {t.submittedByName} ({t.portalSource})
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {t.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
          {/* Resource Consumption & High Storage / Recent Orgs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">Platform Resource Consumption</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Logical DB Usage</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {formatBytes(data?.resourceConsumption?.logicalDatabaseBytes)}
                  </div>
                </div>
                <div className="rounded-lg bg-indigo-50 p-3">
                  <div className="text-indigo-700">File Storage</div>
                  <div className="text-base font-bold text-indigo-900 mt-0.5">
                    {formatBytes(data?.resourceConsumption?.fileStorageBytes)}
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3">
                  <div className="text-emerald-700">Total Storage</div>
                  <div className="text-base font-bold text-emerald-900 mt-0.5">
                    {formatBytes(data?.resourceConsumption?.totalStorageBytes)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Total Customers</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {Number(data?.resourceConsumption?.totalCustomers ?? 0).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Total Invoices</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {Number(data?.resourceConsumption?.totalInvoices ?? 0).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-slate-500">Total Products</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {Number(data?.resourceConsumption?.totalProducts ?? 0).toLocaleString("en-IN")}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold">High Storage Organizations</CardTitle>
                <Link to="/superadmin/database-usage" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View Storage
                </Link>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {(data?.activityOverview?.highStorageOrganizations ?? []).length === 0 ? (
                  <div className="text-slate-500 py-6 text-center">No organization usage snapshots yet.</div>
                ) : (
                  (data?.activityOverview?.highStorageOrganizations ?? []).map((o: any) => (
                    <div
                      key={o.organizationId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5"
                    >
                      <Link
                        to="/superadmin/organizations/$orgId"
                        params={{ orgId: o.organizationId }}
                        className="font-semibold text-slate-900 hover:text-indigo-600 hover:underline truncate"
                      >
                        {o.organizationName}
                      </Link>
                      <div className="text-right shrink-0 tabular-nums">
                        <span className="font-bold text-slate-900">{formatBytes(o.totalStorageBytes)}</span>
                        <span className="text-[10px] text-slate-500 ml-1.5">
                          (DB {formatBytes(o.databaseSizeBytes)} · Files {formatBytes(o.fileStorageBytes)})
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
      <Dialog open={Boolean(kpiModal)} onOpenChange={(o) => !o && setKpiModal(null)}>
        <DialogContent className="sm:max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {kpiModal?.title} {!kpiModal?.loading && `(${kpiModal?.items.length ?? 0})`}
            </DialogTitle>
          </DialogHeader>
          {kpiModal?.loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading details...
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs">
              {(kpiModal?.items ?? []).length === 0 ? (
                <div className="py-8 text-center text-slate-500">No records found for this metric.</div>
              ) : (
                (kpiModal?.items ?? []).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      {item.organizationId ? (
                        <Link
                          to="/superadmin/organizations/$orgId"
                          params={{ orgId: item.organizationId }}
                          onClick={() => setKpiModal(null)}
                          className="font-bold text-slate-900 hover:text-indigo-600 hover:underline truncate block"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <div className="font-bold text-slate-900 truncate">{item.title}</div>
                      )}
                      <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant="outline" className="text-[10px]">
                        {item.badge}
                      </Badge>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {formatUnixDateTime(item.timestamp)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
