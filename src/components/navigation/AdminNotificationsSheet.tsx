import { useCallback, useEffect, useRef, useState } from "react";
import { authService } from "@/features/auth/services/auth.service";
import { useRouter } from "@tanstack/react-router";
import { Bell, CalendarDays, CheckCheck, CheckCircle2, LifeBuoy, LogIn, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { apiClient } from "@/services/api/api-client";
import { playLoudNotificationSound, unlockNotificationAudio } from "@/lib/notification-sound";
import { PUSH_RECEIVED_MESSAGE, isPushActiveOnThisDevice } from "@/lib/push-notifications";
import { PushNotificationToggle } from "@/components/notifications/PushNotificationToggle";
import { cn } from "@/lib/utils";

export interface AdminNotificationItem {
  id: string;
  eventType:
    | "staff_punch_in"
    | "staff_punch_out"
    | "staff_leave_applied"
    | "service_completed"
    | "support_ticket_updated";
  title: string;
  message: string;
  actorName?: string | null;
  referenceId?: string | null;
  referenceRoute?: string | null;
  isRead: boolean;
  createdAt: number;
}

export function AdminNotificationsBell({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevUnreadRef = useRef<number | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await apiClient.get<{
        success?: boolean;
        data?: { items: AdminNotificationItem[]; unreadCount: number };
        items?: AdminNotificationItem[];
        unreadCount?: number;
      }>("/api/notifications?limit=30");

      const payload = (res && "data" in res && res.data ? res.data : res) as {
        items?: AdminNotificationItem[];
        unreadCount?: number;
      };
      const nextItems = Array.isArray(payload?.items) ? payload.items : [];
      const nextUnread = Number(payload?.unreadCount ?? 0);

      if (prevUnreadRef.current !== null && nextUnread > prevUnreadRef.current) {
        playLoudNotificationSound();
        // With Web Push active, the service worker already showed a system notification.
        const pushActive = await isPushActiveOnThisDevice().catch(() => false);
        if (
          !pushActive &&
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          const newest = nextItems.find((i) => !i.isRead);
          if (newest) {
            try {
              new Notification(newest.title, { body: newest.message });
            } catch {
              // ignore notification errors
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
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    unlockNotificationAudio();
    void fetchNotifications();
    const timer = window.setInterval(() => {
      if (authService.canPoll()) void fetchNotifications();
    }, 30_000);
    const onFocus = () => void fetchNotifications();
    window.addEventListener("focus", onFocus);
    // A push arrived while this tab is open: refresh the bell immediately.
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === PUSH_RECEIVED_MESSAGE) void fetchNotifications();
    };
    const sw = typeof navigator !== "undefined" ? navigator.serviceWorker : undefined;
    sw?.addEventListener("message", onSwMessage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      sw?.removeEventListener("message", onSwMessage);
    };
  }, [enabled, fetchNotifications]);

  const handleMarkRead = async (item: AdminNotificationItem) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
      void apiClient.patch(`/api/notifications/${encodeURIComponent(item.id)}/read`, {}).catch(() => {});
    }
    if (item.referenceRoute) {
      setOpen(false);
      void router.navigate({ to: item.referenceRoute as never });
    }
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnreadCount(0);
    await apiClient.post("/api/notifications/read-all", {}).catch(() => {});
  };

  const renderIcon = (type: AdminNotificationItem["eventType"]) => {
    if (type === "staff_punch_in") {
      return (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
          <LogIn className="h-4 w-4" />
        </span>
      );
    }
    if (type === "staff_punch_out") {
      return (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-amber-600">
          <LogOut className="h-4 w-4" />
        </span>
      );
    }
    if (type === "staff_leave_applied") {
      return (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-500/10 text-indigo-600">
          <CalendarDays className="h-4 w-4" />
        </span>
      );
    }
    if (type === "support_ticket_updated") {
      return (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-500/10 text-violet-600">
          <LifeBuoy className="h-4 w-4" />
        </span>
      );
    }
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-500/10 text-sky-600">
        <CheckCircle2 className="h-4 w-4" />
      </span>
    );
  };

  if (!enabled) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Notifications"
        onClick={() => {
          setOpen(true);
          void fetchNotifications();
        }}
        className="relative h-10 w-10 md:h-9 md:w-9 cursor-pointer"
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
                  Notifications
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="text-[10px]">
                      {unreadCount} New
                    </Badge>
                  )}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Staff punch-in/out &amp; field service completion updates
                </SheetDescription>
              </div>
              {unreadCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleMarkAllRead()}
                  className="h-7 text-[11px] gap-1 cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
            <PushNotificationToggle description="staff punch in / punch out" />
            {items.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No staff punch-in, punch-out, or service completion notifications yet.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleMarkRead(item)}
                  className={cn(
                    "w-full text-left flex items-start gap-3 rounded-xl border p-3 transition-colors cursor-pointer",
                    item.isRead
                      ? "bg-card border-border/70 hover:bg-muted/40"
                      : "bg-primary/5 border-primary/25 hover:bg-primary/10",
                  )}
                >
                  {renderIcon(item.eventType)}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground truncate">
                        {item.title}
                      </span>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      {item.message}
                    </p>
                    <div className="text-[10px] text-muted-foreground/80 pt-0.5">
                      {new Date(item.createdAt * 1000).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
