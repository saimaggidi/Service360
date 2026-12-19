import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Bell, BellRing, CheckCheck, LifeBuoy, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  enableSuperAdminPushNotifications,
  getPlatformPushGuidance,
  isCurrentDeviceSubscribed,
  sendSuperAdminTestPush,
} from "@/lib/push-notifications";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { playLoudNotificationSound, unlockNotificationAudio } from "@/lib/notification-sound";
import { cn } from "@/lib/utils";
import { formatUnixDateTime, superAdminApi } from "./superadmin-api";

export interface SuperAdminNotificationItem {
  id: string;
  eventType: string;
  title: string;
  message: string;
  organizationName?: string | null;
  actorName?: string | null;
  referenceId?: string | null;
  referenceRoute?: string | null;
  isRead: boolean;
  createdAt: number;
}

export function SuperAdminNotificationsBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SuperAdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);
  const prevUnreadRef = useRef<number | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const payload = await superAdminApi.getSuperAdminNotifications(30);
      const nextItems = Array.isArray(payload?.items) ? payload.items : [];
      const nextUnread = Number(payload?.unreadCount ?? 0);

      if (prevUnreadRef.current !== null && nextUnread > prevUnreadRef.current) {
        playLoudNotificationSound();
        if (
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          const newest = nextItems.find((i) => !i.isRead);
          if (newest) {
            try {
              new Notification(newest.title, { body: newest.message });
            } catch {
              // ignore browser notification errors
            }
          }
        }
      }

      prevUnreadRef.current = nextUnread;
      setItems(nextItems);
      setUnreadCount(nextUnread);
    } catch {
      // non-blocking
    }
  }, []);

  useEffect(() => {
    unlockNotificationAudio();
    void fetchNotifications();
    void isCurrentDeviceSubscribed().then(setPushSubscribed);
    const timer = window.setInterval(() => {
      void fetchNotifications();
    }, 20_000);
    const onFocus = () => void fetchNotifications();
    const onForegroundPush = () => void fetchNotifications();
    window.addEventListener("focus", onFocus);
    window.addEventListener("vyavast-push-foreground", onForegroundPush);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("vyavast-push-foreground", onForegroundPush);
    };
  }, [fetchNotifications]);

  const handleEnableSaPush = async () => {
    try {
      setEnablingPush(true);
      await enableSuperAdminPushNotifications();
      setPushSubscribed(true);
      toast.success("Background push enabled for this Super Admin device!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not enable push");
    } finally {
      setEnablingPush(false);
    }
  };

  const handleMarkRead = async (item: SuperAdminNotificationItem) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
      void superAdminApi.markSuperAdminNotificationRead(item.id).catch(() => {});
    }
    if (item.referenceRoute) {
      setOpen(false);
      void router.navigate({ to: item.referenceRoute as never });
    }
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnreadCount(0);
    await superAdminApi.markAllSuperAdminNotificationsRead().catch(() => {});
  };

  const renderIcon = (eventType: string) => {
    if (eventType === "support_ticket_created") {
      return (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-orange-500/10 text-orange-600">
          <LifeBuoy className="h-4 w-4" />
        </span>
      );
    }
    if (eventType === "demo_enquiry_created") {
      return (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
          <Sparkles className="h-4 w-4" />
        </span>
      );
    }
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-500/10 text-sky-600">
        <Mail className="h-4 w-4" />
      </span>
    );
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Notifications"
        className="relative h-9 w-9 cursor-pointer"
        onClick={() => {
          setOpen(true);
          void fetchNotifications();
        }}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold leading-none text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0 overflow-hidden">
          <SheetHeader className="px-5 pt-5 pb-4 border-b bg-muted/20">
            <div className="flex items-center justify-between gap-2 pr-6">
              <div>
                <SheetTitle className="text-base font-bold flex items-center gap-2">
                  Platform Notifications
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="text-[10px]">
                      {unreadCount} New
                    </Badge>
                  )}
                </SheetTitle>
                <SheetDescription className="text-xs mt-0.5">
                  Support &amp; feedback tickets, demo requests, and enquiries.
                </SheetDescription>
              </div>
              {unreadCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleMarkAllRead()}
                  className="h-7 text-[11px] gap-1 shrink-0 cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-2">
              {!pushSubscribed ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={enablingPush || !getPlatformPushGuidance().supported}
                  onClick={() => void handleEnableSaPush()}
                  className="h-7 text-[11px] gap-1.5 cursor-pointer"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {enablingPush ? "Enabling..." : "Enable Background Push"}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void sendSuperAdminTestPush()
                      .then(() => toast.success("Test background push dispatched!"))
                      .catch((e) => toast.error(e instanceof Error ? e.message : "Test failed"))
                  }
                  className="h-7 text-[11px] gap-1.5 cursor-pointer"
                >
                  <BellRing className="h-3.5 w-3.5 text-emerald-600" />
                  Test Background Push
                </Button>
              )}
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto divide-y">
            {items.length === 0 ? (
              <div className="py-16 px-6 text-center text-xs text-muted-foreground space-y-2">
                <Bell className="h-8 w-8 mx-auto opacity-30" />
                <p>No support or enquiry notifications yet.</p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleMarkRead(item)}
                  className={cn(
                    "w-full text-left px-5 py-3.5 flex items-start gap-3 hover:bg-muted/30 transition-colors cursor-pointer",
                    !item.isRead && "bg-primary/5",
                  )}
                >
                  {renderIcon(item.eventType)}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{item.title}</span>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-[10px] text-muted-foreground/80">
                      {formatUnixDateTime(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t px-5 py-3 bg-muted/10 flex justify-end">
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-7 text-xs px-0 cursor-pointer"
              onClick={() => {
                setOpen(false);
                void router.navigate({ to: "/superadmin/notifications" });
              }}
            >
              View all notifications →
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
