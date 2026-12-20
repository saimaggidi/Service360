import { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDuration, formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function GlobalUsersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [organizationId, setOrganizationId] = useState("all");
  const [orgsDropdown, setOrgsDropdown] = useState<any[]>([]);
  const [orgGroups, setOrgGroups] = useState<any[]>([]);
  const [expandedOrgs, setExpandedOrgs] = useState<Record<string, boolean>>({});
  const hasInitializedRef = useRef(false);
  const [loading, setLoading] = useState(true);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<any | null>(null);

  useEffect(() => {
    superAdminApi
      .listOrganizations({ limit: 100 })
      .then((r) => setOrgsDropdown(r.items ?? []))
      .catch(() => { });
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await superAdminApi.listUsersByOrganization({
        organizationId,
        status,
        search,
      });
      const list = res.organizations ?? [];
      setOrgGroups(list);
      if (list.length > 0 && !hasInitializedRef.current) {
        hasInitializedRef.current = true;
        setExpandedOrgs({ [list[0].organizationId]: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load organization users & staff");
    } finally {
      setLoading(false);
    }
  }, [organizationId, status, search]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedUserId) {
      setUserDetail(null);
      return;
    }
    superAdminApi.getUserDetail(selectedUserId).then(setUserDetail).catch(() => { });
  }, [selectedUserId]);

  const toggleOrg = (orgId: string) => {
    setExpandedOrgs((prev) => ({ ...prev, [orgId]: !prev[orgId] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const o of orgGroups) next[o.organizationId] = true;
    setExpandedOrgs(next);
  };

  const collapseAll = () => {
    setExpandedOrgs({});
  };

  return (
    <SuperAdminLayout title="Organization Users & Staff" breadcrumb="Organization Users">
      <Card className="border-slate-200">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search organization, user, or staff..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <Select value={organizationId} onValueChange={setOrganizationId}>
              <SelectTrigger className="h-9 w-48 text-xs">
                <SelectValue placeholder="All Organizations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Organizations</SelectItem>
                {orgsDropdown.map((o) => (
                  <SelectItem key={o.organizationId} value={o.organizationId}>
                    {o.organizationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-9 w-32 text-xs">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={expandAll}>
              Expand All
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={collapseAll}>
              Collapse All
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card className="border-slate-200">
          <CardContent className="py-12 text-center text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading organizations &amp; staff...
          </CardContent>
        </Card>
      ) : orgGroups.length === 0 ? (
        <Card className="border-slate-200">
          <CardContent className="py-12 text-center text-xs text-slate-500">
            <Users className="h-8 w-8 mx-auto text-slate-300 mb-2" />
            No organizations match the selected filters.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orgGroups.map((org) => {
            const isOpen = Boolean(expandedOrgs[org.organizationId]);
            return (
              <Card key={org.organizationId} className="border-slate-200 overflow-hidden">
                {/* Collapsible Organization Header Row */}
                <button
                  type="button"
                  onClick={() => toggleOrg(org.organizationId)}
                  className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-slate-50/80 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                      {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </span>
                    <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {org.organizationName}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {org.organizationCode}
                        </Badge>
                        <Badge
                          className={
                            org.status === "active"
                              ? "bg-emerald-100 text-emerald-800 border-0 text-[10px]"
                              : org.status === "suspended"
                                ? "bg-rose-100 text-rose-800 border-0 text-[10px]"
                                : "bg-slate-100 text-slate-700 border-0 text-[10px]"
                          }
                        >
                          {org.status}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Last Login: {formatUnixDateTime(org.lastLoginAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <div className="rounded-md bg-blue-50 text-blue-800 px-2.5 py-1 font-semibold">
                      {org.userCount} Users ({org.activeUserCount} active)
                    </div>
                    <div className="rounded-md bg-violet-50 text-violet-800 px-2.5 py-1 font-semibold">
                      {org.staffCount} Staff
                    </div>
                  </div>
                </button>

                {/* Expanded Content: Organization Staff List + Registered User Accounts */}
                {isOpen && (
                  <div className="border-t border-slate-200 bg-slate-50/60 p-4 space-y-5">
                    {/* 1. Organization Staff List */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
                        <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                        Organization Staff List ({org.staff?.length ?? 0})
                      </div>
                      {(org.staff?.length ?? 0) === 0 ? (
                        <div className="rounded-lg border border-dashed bg-white p-4 text-center text-xs text-slate-500">
                          No staff members added under this organization.
                        </div>
                      ) : (
                        <div className="rounded-lg border bg-white overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                                <th className="px-3.5 py-2.5">Code</th>
                                <th className="px-3.5 py-2.5">Staff Name</th>
                                <th className="px-3.5 py-2.5">Type</th>
                                <th className="px-3.5 py-2.5">Phone / Email</th>
                                <th className="px-3.5 py-2.5">Role</th>
                                <th className="px-3.5 py-2.5">Duty Status</th>
                                <th className="px-3.5 py-2.5">Account</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {org.staff.map((st: any) => (
                                <tr key={st.staffMemberId} className="hover:bg-slate-50">
                                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-600">{st.code}</td>
                                  <td className="px-3.5 py-2.5 font-semibold text-slate-900">{st.name}</td>
                                  <td className="px-3.5 py-2.5">
                                    <Badge variant="outline" className="text-[10px]">
                                      {st.staffType}
                                    </Badge>
                                  </td>
                                  <td className="px-3.5 py-2.5 text-slate-600">
                                    <div>{st.phone}</div>
                                    {st.email && <div className="text-[10px] text-slate-400">{st.email}</div>}
                                  </td>
                                  <td className="px-3.5 py-2.5">{st.roleName}</td>
                                  <td className="px-3.5 py-2.5">
                                    <Badge
                                      className={
                                        st.todayDutyStatus === "On Break"
                                          ? "bg-rose-100 text-rose-800 border-0 text-[10px]"
                                          : st.todayDutyStatus === "On Duty"
                                            ? "bg-emerald-100 text-emerald-800 border-0 text-[10px]"
                                            : "bg-slate-100 text-slate-600 border-0 text-[10px]"
                                      }
                                    >
                                      {st.todayDutyStatus}
                                    </Badge>
                                  </td>
                                  <td className="px-3.5 py-2.5">
                                    <Badge
                                      className={
                                        st.isActive
                                          ? "bg-emerald-100 text-emerald-800 border-0 text-[10px]"
                                          : "bg-slate-100 text-slate-600 border-0 text-[10px]"
                                      }
                                    >
                                      {st.isActive ? "Active" : "Inactive"}
                                    </Badge>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* 2. Registered Organization Users */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
                        <Users className="h-3.5 w-3.5 text-blue-600" />
                        Registered Users ({org.users?.length ?? 0})
                      </div>
                      {(org.users?.length ?? 0) === 0 ? (
                        <div className="rounded-lg border border-dashed bg-white p-4 text-center text-xs text-slate-500">
                          No registered users in this organization.
                        </div>
                      ) : (
                        <div className="rounded-lg border bg-white overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                                <th className="px-3.5 py-2.5">User</th>
                                <th className="px-3.5 py-2.5">Role</th>
                                <th className="px-3.5 py-2.5">Status</th>
                                <th className="px-3.5 py-2.5">Last Login</th>
                                <th className="px-3.5 py-2.5">Last Logout</th>
                                <th className="px-3.5 py-2.5 text-right">Details</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {org.users.map((u: any) => (
                                <tr key={u.userId} className="hover:bg-slate-50">
                                  <td className="px-3.5 py-2.5">
                                    <div className="font-semibold text-slate-900">{u.fullName}</div>
                                    <div className="text-[11px] text-slate-500">
                                      {u.email} {u.mobileNumber ? `· ${u.mobileNumber}` : ""}
                                    </div>
                                  </td>
                                  <td className="px-3.5 py-2.5">{u.roleName}</td>
                                  <td className="px-3.5 py-2.5">
                                    <Badge
                                      className={
                                        u.isActive
                                          ? "bg-emerald-100 text-emerald-800 border-0 text-[10px]"
                                          : "bg-slate-100 text-slate-600 border-0 text-[10px]"
                                      }
                                    >
                                      {u.isActive ? "Active" : "Inactive"}
                                    </Badge>
                                  </td>
                                  <td className="px-3.5 py-2.5 text-slate-600">{formatUnixDateTime(u.lastLoginAt)}</td>
                                  <td className="px-3.5 py-2.5 text-slate-600">{formatUnixDateTime(u.lastLogoutAt)}</td>
                                  <td className="px-3.5 py-2.5 text-right">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-[11px]"
                                      onClick={() => setSelectedUserId(u.userId)}
                                    >
                                      Inspect
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(selectedUserId)} onOpenChange={(o) => !o && setSelectedUserId(null)}>
        <DialogContent className="sm:max-w-2xl bg-white max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              User Profile &amp; Session History
            </DialogTitle>
          </DialogHeader>
          {!userDetail ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading user details...</div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3">
                <div><span className="text-slate-500">Name:</span> <span className="font-bold">{userDetail.user.fullName}</span></div>
                <div><span className="text-slate-500">Email:</span> <span className="font-semibold">{userDetail.user.email}</span></div>
                <div><span className="text-slate-500">Organization:</span> <span className="font-semibold">{userDetail.user.organizationName}</span></div>
                <div><span className="text-slate-500">Role:</span> <span className="font-semibold">{userDetail.user.roleName}</span></div>
              </div>
              <div>
                <div className="font-bold text-slate-700 mb-2">Recent Sessions</div>
                <div className="border rounded-lg overflow-x-auto">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b bg-slate-50 text-left text-slate-500">
                        <th className="px-3 py-2">Login</th>
                        <th className="px-3 py-2">Logout</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Duration</th>
                        <th className="px-3 py-2">Device</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {(userDetail.sessions ?? []).map((s: any) => (
                        <tr key={s.sessionId}>
                          <td className="px-3 py-2">{formatUnixDateTime(s.loginAt)}</td>
                          <td className="px-3 py-2">{formatUnixDateTime(s.logoutAt)}</td>
                          <td className="px-3 py-2">{s.sessionStatus}</td>
                          <td className="px-3 py-2">{formatDuration(s.durationSeconds)}</td>
                          <td className="px-3 py-2">{s.deviceType} · {s.browserInfo}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
