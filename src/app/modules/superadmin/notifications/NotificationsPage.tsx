import { useCallback, useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { AlertTriangle, Bell, Building2, CheckCheck, LifeBuoy, Loader2, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";
import type { SuperAdminNotificationItem } from "../shared-components/SuperAdminNotificationsSheet";

export function NotificationsPage() {
  const router = useRouter();
  const [platformAlerts, setPlatformAlerts] = useState<SuperAdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [failedEvents, setFailedEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [notifRes, loginRes] = await Promise.all([
        superAdminApi.getSuperAdminNotifications(60),
        superAdminApi.listLoginEvents({ result: "failure", limit: 30 }),
      ]);
      setPlatformAlerts(Array.isArray(notifRes?.items) ? notifRes.items : []);
      setUnreadCount(Number(notifRes?.unreadCount ?? 0));
      setFailedEvents(loginRes.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleMarkAllRead = async () => {
    await superAdminApi.markAllSuperAdminNotificationsRead().catch(() => {});
    setPlatformAlerts((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnreadCount(0);
    toast.success("All notifications marked as read");
  };

  const handleOpenAlert = async (item: SuperAdminNotificationItem) => {
    if (!item.isRead) {
      void superAdminApi.markSuperAdminNotificationRead(item.id).catch(() => {});
      setPlatformAlerts((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (item.referenceRoute) {
      void router.navigate({ to: item.referenceRoute as never });
    }
  };

  return (
    <SuperAdminLayout title="Security & Platform Notifications" breadcrumb="Notifications">
      <Tabs defaultValue="support" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="h-auto flex-wrap gap-1">
            <TabsTrigger value="support" className="text-xs gap-1.5">
              Support &amp; Enquiries
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="security" className="text-xs gap-1.5">
              Security Alerts
              <Badge variant="secondary" className="text-[10px]">
                {failedEvents.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleMarkAllRead()}
              className="h-8 text-xs gap-1.5 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </Button>
          )}
        </div>

        <TabsContent value="support">
          <Card>
            <CardContent className="p-0 divide-y divide-border/60">
              {loading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading notifications...
                </div>
              ) : platformAlerts.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto opacity-30 mb-2" />
                  No support feedback or enquiry notifications yet.
                </div>
              ) : (
                platformAlerts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleOpenAlert(item)}
                    className={`w-full text-left p-4 flex items-start justify-between gap-3 text-xs hover:bg-muted/30 transition-colors cursor-pointer ${
                      !item.isRead ? "bg-primary/5" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0">
                        {item.eventType === "support_ticket_created" ? (
                          <LifeBuoy className="h-4 w-4" />
                        ) : item.eventType === "demo_enquiry_created" ? (
                          <Sparkles className="h-4 w-4" />
                        ) : item.eventType === "organization_status_changed" ? (
                          <Building2 className="h-4 w-4" />
                        ) : (
                          <Mail className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-foreground flex items-center gap-2">
                          <span className="truncate">{item.title}</span>
                          {!item.isRead && (
                            <Badge variant="default" className="text-[9px] h-4 px-1.5">
                              New
                            </Badge>
                          )}
                        </div>
                        <div className="text-muted-foreground mt-0.5">{item.message}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-muted-foreground">
                        {formatUnixDateTime(item.createdAt)}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardContent className="p-0 divide-y divide-border/60">
              {loading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading security alerts...
                </div>
              ) : failedEvents.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto opacity-30 mb-2" />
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
                        <div className="font-bold text-foreground">
                          Failed Login Attempt: {ev.usernameOrEmail}
                        </div>
                        <div className="text-muted-foreground mt-0.5">
                          {ev.organizationName || "Unknown Org"} · Reason: {ev.failureReasonCode || "INVALID_CREDENTIALS"} · {ev.deviceType} ({ev.browserInfo})
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge className="bg-rose-100 text-rose-800 border-0 text-[10px]">Alert</Badge>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {formatUnixDateTime(ev.eventTimestamp)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </SuperAdminLayout>
  );
}
