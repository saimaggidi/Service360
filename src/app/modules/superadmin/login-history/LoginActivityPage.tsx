import { useCallback, useEffect, useState } from "react";
import { Loader2, Search, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDuration, formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { LOGIN_EVENT_LABELS, loginEventLabel } from "../shared-components/login-events";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function LoginActivityPage({ mode = "login" }: { mode?: "login" | "logout" }) {
  const [search, setSearch] = useState("");
  const [eventType, setEventType] = useState("all");
  const [events, setEvents] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [evRes, sesRes] = await Promise.all([
        superAdminApi.listLoginEvents({
          eventType: mode === "logout" ? "logout" : eventType,
          search: search.trim() || undefined,
          limit: 50,
        }),
        superAdminApi.listSessions({
          status: mode === "logout" ? "logged_out" : undefined,
          limit: 50,
        }),
      ]);
      setEvents(evRes.items ?? []);
      setSessions(sesRes.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load activity");
    } finally {
      setLoading(false);
    }
  }, [mode, search, eventType]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRevoke = async (sessionId: string) => {
    try {
      await superAdminApi.revokeSession(sessionId);
      toast.success("Session revoked");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke session");
    }
  };

  return (
    <SuperAdminLayout
      title={mode === "logout" ? "Logout & Session Closure Activity" : "Login & Session Activity"}
      breadcrumb={mode === "logout" ? "Logout Activity" : "Login Activity"}
    >
      <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Filter by email, org, failure reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
        <Button variant="outline" size="sm" className="h-9 text-xs" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="sessions" className="space-y-4">
        <TabsList className="bg-white border border-slate-200 p-1">
          <TabsTrigger value="sessions" className="text-xs">
            {mode === "logout" ? "Closed / Confirmed Logouts" : "User Sessions"}
          </TabsTrigger>
          <TabsTrigger value="events" className="text-xs">
            Authentication Events ({events.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading sessions...
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Organization</th>
                      <th className="px-4 py-3">Login Time</th>
                      <th className="px-4 py-3">Logout / Last Seen</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Device / IP</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sessions.map((s) => (
                      <tr key={s.sessionId} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{s.fullName || "—"}</div>
                          <div className="text-[11px] text-slate-500">{s.email}</div>
                        </td>
                        <td className="px-4 py-3">{s.organizationName || "—"}</td>
                        <td className="px-4 py-3">{formatUnixDateTime(s.loginAt)}</td>
                        <td className="px-4 py-3">
                          {s.logoutAt ? formatUnixDateTime(s.logoutAt) : formatUnixDateTime(s.lastSeenAt)}
                          {s.logoutType && <div className="text-[10px] text-slate-500">{s.logoutType}</div>}
                        </td>
                        <td className="px-4 py-3">{formatDuration(s.durationSeconds)}</td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              s.sessionStatus === "active"
                                ? "bg-emerald-100 text-emerald-800 border-0"
                                : s.sessionStatus === "logged_out"
                                  ? "bg-slate-100 text-slate-700 border-0"
                                  : "bg-amber-100 text-amber-800 border-0"
                            }
                          >
                            {s.sessionStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-slate-500">
                          {s.deviceType} · {s.browserInfo}
                          {s.ipAddress ? <div>{s.ipAddress}</div> : null}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {s.sessionStatus === "active" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] text-rose-700 border-rose-200"
                              onClick={() => void handleRevoke(s.sessionId)}
                            >
                              <ShieldOff className="h-3 w-3 mr-1" /> Revoke
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events" className="space-y-3">
          {mode === "login" && (
            <Select value={eventType} onValueChange={setEventType}>
              <SelectTrigger className="h-9 w-56 bg-white text-xs" aria-label="Filter by event">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All events</SelectItem>
                {Object.entries(LOGIN_EVENT_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value} className="text-xs">{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                    <th className="px-4 py-3">User / Email</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Device / IP</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((ev) => (
                    <tr key={ev.logId} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold">{ev.usernameOrEmail}</td>
                      <td className="px-4 py-3">{ev.organizationName || "—"}</td>
                      <td className="px-4 py-3">{loginEventLabel(ev.eventType)}</td>
                      <td className="px-4 py-3">
                        <Badge
                          className={
                            ev.authenticationResult === "success"
                              ? "bg-emerald-100 text-emerald-800 border-0"
                              : "bg-rose-100 text-rose-800 border-0"
                          }
                        >
                          {ev.authenticationResult}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{ev.failureReasonCode || "—"}</td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        {ev.deviceType} · {ev.browserInfo}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatUnixDateTime(ev.eventTimestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </SuperAdminLayout>
  );
}
