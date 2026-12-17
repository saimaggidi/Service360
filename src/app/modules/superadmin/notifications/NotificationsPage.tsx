import { useEffect, useState } from "react";
import { AlertTriangle, Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function NotificationsPage() {
  const [failedEvents, setFailedEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    superAdminApi
      .listLoginEvents({ result: "failure", limit: 30 })
      .then((res) => setFailedEvents(res.items ?? []))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load notifications"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <SuperAdminLayout title="Security & Platform Notifications" breadcrumb="Notifications">
      <Card>
        <CardContent className="p-0 divide-y divide-slate-100">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading security alerts...
            </div>
          ) : failedEvents.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Bell className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              No security alerts or failed login attempts recorded.
            </div>
          ) : (
            failedEvents.map((ev) => (
              <div key={ev.logId} className="p-4 flex items-start justify-between gap-3 text-xs">
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      Failed Login Attempt: {ev.usernameOrEmail}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {ev.organizationName || "Unknown Org"} · Reason: {ev.failureReasonCode || "INVALID_CREDENTIALS"} · {ev.deviceType} ({ev.browserInfo})
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <Badge className="bg-rose-100 text-rose-800 border-0 text-[10px]">Alert</Badge>
                  <div className="text-[11px] text-slate-500 mt-1">{formatUnixDateTime(ev.eventTimestamp)}</div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </SuperAdminLayout>
  );
}
