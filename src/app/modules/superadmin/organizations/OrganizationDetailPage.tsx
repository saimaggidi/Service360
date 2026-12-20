import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDuration, formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function OrganizationDetailPage() {
  const { orgId } = useParams({ from: "/superadmin/organizations_/$orgId" });
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await superAdminApi.getOrganizationDetail(orgId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load organization details");
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  const org = data?.organization;
  const userSummary = data?.userSummary ?? {};
  const usage = data?.usageSummary ?? {};

  return (
    <SuperAdminLayout
      title={org?.name || "Organization Details"}
      breadcrumb={`Organizations / ${org?.slug || orgId}`}
    >
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" asChild className="h-8 text-xs">
          <Link to="/superadmin/organizations">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Organizations
          </Link>
        </Button>
        {org && (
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
        )}
      </div>

      {loading || !data ? (
        <div className="flex items-center justify-center py-14 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading organization profile...
        </div>
      ) : (
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="bg-white border border-slate-200 p-1 flex-wrap h-auto">
            <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
            <TabsTrigger value="users" className="text-xs">Users ({data.users?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="login-history" className="text-xs">Login History</TabsTrigger>
            <TabsTrigger value="activity-logs" className="text-xs">Activity Logs</TabsTrigger>
            <TabsTrigger value="usage" className="text-xs">Usage Analytics</TabsTrigger>
            <TabsTrigger value="details" className="text-xs">Organization Details</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Total Users</div><div className="text-xl font-bold mt-1">{userSummary.totalUsers ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Active Users</div><div className="text-xl font-bold text-emerald-700 mt-1">{userSummary.activeUsers ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Inactive Users</div><div className="text-xl font-bold text-slate-600 mt-1">{userSummary.inactiveUsers ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Last Login</div><div className="text-xs font-semibold mt-2">{formatUnixDateTime(userSummary.lastLoginAt)}</div></CardContent></Card>
            </div>

            <Card>
              <CardHeader><CardTitle className="text-sm font-bold">Organization Administrator &amp; Summary</CardTitle></CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-500">Admin Name:</span> <span className="font-semibold">{data.owner?.fullName || "—"}</span></div>
                <div><span className="text-slate-500">Admin Email:</span> <span className="font-semibold">{data.owner?.email || org.contactEmail || "—"}</span></div>
                <div><span className="text-slate-500">Registered:</span> <span className="font-semibold">{formatUnixDateTime(org.createdDate)}</span></div>
                <div><span className="text-slate-500">Plan:</span> <span className="font-semibold">{org.planName}</span></div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Role</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Last Login</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.users ?? []).map((u: any) => (
                      <tr key={u.userId}>
                        <td className="px-4 py-2.5 font-semibold">{u.fullName}</td>
                        <td className="px-4 py-2.5">{u.email}</td>
                        <td className="px-4 py-2.5">{u.roleName || "—"}</td>
                        <td className="px-4 py-2.5">
                          <Badge className={u.isActive ? "bg-emerald-100 text-emerald-800 border-0" : "bg-slate-100 text-slate-600 border-0"}>
                            {u.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">{formatUnixDateTime(u.lastLoginDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="login-history">
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                      <th className="px-4 py-2.5">User</th>
                      <th className="px-4 py-2.5">Event</th>
                      <th className="px-4 py-2.5">Result</th>
                      <th className="px-4 py-2.5">Device / Browser</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.loginHistory ?? []).map((l: any) => (
                      <tr key={l.logId}>
                        <td className="px-4 py-2.5 font-semibold">{l.usernameOrEmail}</td>
                        <td className="px-4 py-2.5">{l.eventType}</td>
                        <td className="px-4 py-2.5">
                          <Badge className={l.authenticationResult === "success" ? "bg-emerald-100 text-emerald-800 border-0" : "bg-rose-100 text-rose-800 border-0"}>
                            {l.authenticationResult}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">{l.deviceType} · {l.browserInfo}</td>
                        <td className="px-4 py-2.5 text-slate-500">{formatUnixDateTime(l.eventTimestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity-logs">
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Admin</th>
                      <th className="px-4 py-2.5">Result</th>
                      <th className="px-4 py-2.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.activityLogs ?? []).length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">No Super Admin audit actions recorded for this organization.</td></tr>
                    ) : (
                      (data.activityLogs ?? []).map((a: any) => (
                        <tr key={a.auditId}>
                          <td className="px-4 py-2.5 font-semibold">{a.action}</td>
                          <td className="px-4 py-2.5">{a.superAdminUsername || "—"}</td>
                          <td className="px-4 py-2.5">{a.result}</td>
                          <td className="px-4 py-2.5 text-slate-500">{formatUnixDateTime(a.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="usage" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Customers</div><div className="text-xl font-bold mt-1">{usage.customers ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Purchases</div><div className="text-xl font-bold mt-1">{usage.purchases ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Sales</div><div className="text-xl font-bold mt-1">{usage.sales ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Services</div><div className="text-xl font-bold mt-1">{usage.services ?? 0}</div></CardContent></Card>
              <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Invoices</div><div className="text-xl font-bold mt-1">{usage.invoices ?? 0}</div></CardContent></Card>
            </div>
            <Card>
              <CardHeader><CardTitle className="text-sm font-bold">Recent Sessions</CardTitle></CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                      <th className="px-4 py-2.5">User</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Login</th>
                      <th className="px-4 py-2.5">Logout / Type</th>
                      <th className="px-4 py-2.5">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.sessions ?? []).map((s: any) => (
                      <tr key={s.sessionId}>
                        <td className="px-4 py-2.5 font-semibold">{s.fullName || s.email}</td>
                        <td className="px-4 py-2.5">{s.sessionStatus}</td>
                        <td className="px-4 py-2.5">{formatUnixDateTime(s.loginAt)}</td>
                        <td className="px-4 py-2.5">{s.logoutAt ? formatUnixDateTime(s.logoutAt) : s.logoutType || "Active"}</td>
                        <td className="px-4 py-2.5">{formatDuration(s.durationSeconds)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="details">
            <Card>
              <CardContent className="p-5 grid sm:grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-500">Organization ID:</span> <span className="font-mono">{org.organizationId}</span></div>
                <div><span className="text-slate-500">Code / Slug:</span> <span className="font-semibold">{org.slug}</span></div>
                <div><span className="text-slate-500">Legal Name:</span> <span className="font-semibold">{org.legalName || "—"}</span></div>
                <div><span className="text-slate-500">GSTIN / PAN:</span> <span className="font-semibold">{org.gstin || "—"} / {org.pan || "—"}</span></div>
                <div><span className="text-slate-500">Contact Email:</span> <span className="font-semibold">{org.contactEmail || "—"}</span></div>
                <div><span className="text-slate-500">Contact Mobile:</span> <span className="font-semibold">{org.contactMobile || "—"}</span></div>
                <div className="sm:col-span-2"><span className="text-slate-500">Address:</span> <span className="font-semibold">{[org.addressLine1, org.addressLine2, org.city, org.state, org.zipCode].filter(Boolean).join(", ") || "—"}</span></div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </SuperAdminLayout>
  );
}
