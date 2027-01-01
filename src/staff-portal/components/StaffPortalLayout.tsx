import React, { useCallback, useEffect, useRef, useState } from "react";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Bell,
  BellRing,
  CalendarDays,
  ChevronRight,
  Download,
  Home,
  IndianRupee,
  KeyRound,
  LifeBuoy,
  LogOut,
  Menu,
  MonitorOff,
  Package,
  PlusSquare,
  RotateCcw,
  Share,
  Target,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { authService } from "@/features/auth/services/auth.service";
import { getActiveUser } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { playLoudNotificationSound, unlockNotificationAudio } from "@/lib/notification-sound";
import { staffPortalService, type StaffNotificationItem } from "../services/staff-portal.service";
import { PUSH_RECEIVED_MESSAGE, isPushActiveOnThisDevice } from "@/lib/push-notifications";
import { PushNotificationToggle } from "@/components/notifications/PushNotificationToggle";
import { usePwaInstall } from "@/hooks/use-pwa-install";

interface FooterNavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  isMenuTrigger?: boolean;
}

const OFFICE_NAV_ITEMS: FooterNavItem[] = [
  { label: "Home", to: "/staff-portal", icon: Home },
  { label: "Attendance", to: "/staff-portal/attendance", icon: CalendarDays },
  { label: "Payroll", to: "/staff-portal/payroll", icon: IndianRupee },
  { label: "Targets", to: "/staff-portal/targets", icon: Target },
  { label: "Menu", to: "#menu", icon: Menu, isMenuTrigger: true },
];

const AGENT_NAV_ITEMS: FooterNavItem[] = [
  { label: "Home", to: "/staff-portal", icon: Home },
  { label: "Services", to: "/staff-portal/services", icon: Wrench },
  { label: "Spares", to: "/staff-portal/spares", icon: Package },
  { label: "Payments", to: "/staff-portal/payments", icon: Wallet },
  { label: "Menu", to: "#menu", icon: Menu, isMenuTrigger: true },
];

export function StaffPortalLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const activeUser = getActiveUser();
  const isFieldAgent = activeUser.staffContext?.staffType === "Field Agent";
  const hasDualPortal = activeUser.portalAccess === "both";
  const navItems = isFieldAgent ? AGENT_NAV_ITEMS : OFFICE_NAV_ITEMS;
  const [pwOpen, setPwOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [activeSessionCount, setActiveSessionCount] = useState<number | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    let active = true;
    void authService.getActiveSessionCount().then((count) => {
      if (active) setActiveSessionCount(count);
    });
    return () => {
      active = false;
    };
  }, [menuOpen]);
  const { isInstalled, iosGuideOpen, setIosGuideOpen, promptInstall } = usePwaInstall();
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<StaffNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevUnreadRef = useRef<number | null>(null);

  useEffect(() => {
    unlockNotificationAudio();
    // One-time cleanup of the old per-device notification list (now stored on the server).
    try {
      const staffKey = activeUser.staffContext?.staffMemberId || activeUser.id || "agent";
      for (const key of [`staff_seen_assigned_${staffKey}`, `staff_notifs_${staffKey}`]) {
        const scoped = getOrgScopedStorageKey(key);
        if (scoped) localStorage.removeItem(scoped);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeUser.staffContext?.staffMemberId, activeUser.id]);

  const fetchNotifications = useCallback(async () => {
    try {
      const { items, unreadCount: nextUnread } = await staffPortalService.listNotifications(30);
      const prev = prevUnreadRef.current;
      prevUnreadRef.current = nextUnread;
      setNotifications(items);
      setUnreadCount(nextUnread);

      // Alert in-app only when the count goes up after the first load.
      if (prev !== null && nextUnread > prev) {
        playLoudNotificationSound();
        const newest = items.find((n) => !n.isRead);
        if (newest) toast.info(`${newest.title} — ${newest.message}`);
        // With Web Push active, the service worker has already shown a system notification.
        const pushActive = await isPushActiveOnThisDevice().catch(() => false);
        if (
          !pushActive &&
          newest &&
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          try {
            new Notification(newest.title, { body: newest.message, icon: "/brand/vyavast-icon.png" });
          } catch {
            // ignore Notification constructor errors
          }
        }
      }
    } catch {
      // silent polling failure
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
    const timer = window.setInterval(() => {
      if (authService.canPoll()) void fetchNotifications();
    }, 25_000);
    const onFocus = () => void fetchNotifications();
    window.addEventListener("focus", onFocus);
    // A push arrived while this tab is open: refresh the inbox immediately.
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
  }, [fetchNotifications]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    prevUnreadRef.current = 0;
    void staffPortalService.markAllNotificationsRead().catch(() => {});
  };

  const openNotification = (n: StaffNotificationItem) => {
    if (!n.isRead) {
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
      prevUnreadRef.current = Math.max(0, (prevUnreadRef.current ?? 1) - 1);
      void staffPortalService.markNotificationRead(n.id).catch(() => {});
    }
    setNotifOpen(false);
    if (n.eventType === "service_assigned" && n.referenceId) {
      void router.navigate({
        to: "/staff-portal/services/$serviceId",
        params: { serviceId: n.referenceId },
      });
    } else if (n.referenceRoute?.startsWith("/staff-portal")) {
      void router.navigate({ to: n.referenceRoute as never });
    }
  };

  const isActive = (to: string) => {
    if (to === "/staff-portal") return pathname === "/staff-portal";
    if (to === "/staff-portal/attendance" && isFieldAgent) {
      return (
        pathname.startsWith("/staff-portal/attendance") ||
        pathname.startsWith("/staff-portal/payroll") ||
        pathname.startsWith("/staff-portal/targets") ||
        pathname.startsWith("/staff-portal/remarks")
      );
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  const handleLogout = () => {
    authService.logout();
    void router.navigate({ to: "/login" });
  };

  const handleDownloadApp = async () => {
    setMenuOpen(false);
    if (isInstalled) {
      toast.info("VYAVAST App is already installed on this device.");
      return;
    }
    const hasNativePrompt = typeof window !== "undefined" && Boolean(window.__pwaInstallPrompt);
    const isIos =
      typeof window !== "undefined" &&
      (/iPad|iPhone|iPod/.test(window.navigator.userAgent || "") ||
        (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1));
    if (hasNativePrompt || isIos) {
      await promptInstall();
      return;
    }
    setInstallHelpOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
      {/* Sticky Mobile-First Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#0b162d] text-white shadow-sm">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4">
          <Link to={"/staff-portal" as never} className="flex items-center gap-2.5 min-w-0">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white p-1">
              <img
                src="/brand/vyavast-icon.png"
                alt="VYAVAST"
                className="h-full w-full object-contain"
              />
            </div>
            <img
              src="/brand/vyavast-wordmark-white.png"
              alt="VYAVAST"
              className="h-4 w-auto max-w-[128px] object-contain object-left"
            />
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => setNotifOpen(true)}
              className="relative h-9 w-9 text-sky-100 hover:bg-white/15 hover:text-white"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Mobile-First Content Container */}
      <main className="mx-auto max-w-2xl px-4 py-4 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
        </div>

        {children}
      </main>

      {/* Persistent Mobile Bottom Footer Navigation */}
      <nav
        aria-label="Staff Portal Navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        <div
          className={cn(
            "mx-auto grid max-w-2xl h-16",
            navItems.length === 5 ? "grid-cols-5" : "grid-cols-4",
          )}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            if (item.isMenuTrigger) {
              const menuActive =
                menuOpen ||
                (isFieldAgent &&
                  (pathname.startsWith("/staff-portal/attendance") ||
                    pathname.startsWith("/staff-portal/payroll") ||
                    pathname.startsWith("/staff-portal/targets") ||
                    pathname.startsWith("/staff-portal/remarks"))) ||
                pathname.startsWith("/staff-portal/support");
              return (
                <button
                  key="hamburger-menu"
                  type="button"
                  aria-label="Open menu"
                  onClick={() => setMenuOpen(true)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors px-1 cursor-pointer",
                    menuActive ? "text-[#1e3a5f] font-bold" : "text-slate-500 hover:text-slate-900",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-7 w-11 place-items-center rounded-full transition-colors",
                      menuActive ? "bg-[#1e3a5f]/10 text-[#1e3a5f]" : "bg-transparent",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="truncate max-w-full">{item.label}</span>
                </button>
              );
            }
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to as never}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors px-1",
                  active ? "text-[#1e3a5f] font-bold" : "text-slate-500 hover:text-slate-900",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-11 place-items-center rounded-full transition-colors",
                    active ? "bg-[#1e3a5f]/10 text-[#1e3a5f]" : "bg-transparent",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Left Hamburger Navigation Drawer */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[290px] sm:w-[320px] p-0 flex flex-col">
          <SheetHeader className="bg-[#0b162d] text-white px-5 py-4 text-left border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white p-1">
                <img
                  src="/brand/vyavast-icon.png"
                  alt="VYAVAST"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 pr-7">
                <SheetTitle className="text-sm font-bold text-white truncate">
                  {activeUser.name || "Staff Portal"}
                </SheetTitle>
                <p className="text-[11px] text-sky-200/80 truncate">
                  {activeUser.staffContext?.staffType || activeUser.role || "Staff Member"}
                </p>
                {activeUser.email && (
                  <p className="text-[10px] text-sky-100/70 truncate mt-0.5">
                    {activeUser.email}
                  </p>
                )}
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {isFieldAgent && (
              <div className="space-y-1">
                <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  HR &amp; Performance
                </div>
                {[
                  { label: "Attendance", to: "/staff-portal/attendance", icon: CalendarDays },
                  { label: "Payrolls", to: "/staff-portal/payroll", icon: IndianRupee },
                  { label: "Targets", to: "/staff-portal/targets", icon: Target },
                  { label: "Remarks", to: "/staff-portal/remarks", icon: RotateCcw },
                ].map((entry) => {
                  const EntryIcon = entry.icon;
                  const active = pathname === entry.to || pathname.startsWith(`${entry.to}/`);
                  return (
                    <button
                      key={entry.to}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void router.navigate({ to: entry.to as never });
                      }}
                      className={cn(
                        "w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                        active
                          ? "bg-[#1e3a5f]/10 text-[#1e3a5f] font-semibold"
                          : "text-slate-700 hover:bg-slate-100",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <EntryIcon className="h-4 w-4 shrink-0" />
                        <span>{entry.label}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            )}

            <div className={cn(isFieldAgent && "border-t border-slate-100 pt-4", "space-y-1")}>
              <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Support &amp; Account
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void router.navigate({ to: "/staff-portal/support" as never });
                }}
                className={cn(
                  "w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                  pathname.startsWith("/staff-portal/support")
                    ? "bg-[#1e3a5f]/10 text-[#1e3a5f] font-semibold"
                    : "text-slate-700 hover:bg-slate-100",
                )}
              >
                <span className="flex items-center gap-3">
                  <LifeBuoy className="h-4 w-4 shrink-0" />
                  <span>Customer Support &amp; Feedback</span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setPwOpen(true);
                }}
                className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4 shrink-0" />
                  <span>Change Password</span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadApp()}
                className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-[#1e3a5f] hover:bg-[#1e3a5f]/5 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Download App</span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              {hasDualPortal && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void router.navigate({ to: "/portal-select" as never });
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <ArrowLeftRight className="h-4 w-4 shrink-0" />
                    <span>Switch Portal</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-amber-500" />
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 p-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setLogoutAllOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <MonitorOff className="h-4 w-4" />
              <span>Logout for all devices</span>
              {activeSessionCount !== null && (
                <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold leading-none text-rose-700 tabular-nums">
                  {activeSessionCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                handleLogout();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Notifications Sheet */}
      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl max-w-2xl mx-auto max-h-[80vh] overflow-y-auto">
          <SheetHeader className="flex flex-row items-center justify-between gap-2 pb-2 border-b">
            <SheetTitle className="flex items-center gap-2 text-base">
              <BellRing className="h-4 w-4 text-[#1e3a5f]" />
              Notifications
            </SheetTitle>
            {unreadCount > 0 && (
              <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={markAllRead}>
                Mark all read
              </Button>
            )}
          </SheetHeader>
          <div className="mt-3 space-y-2.5">
            <PushNotificationToggle description="new service calls assigned to you" />

            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openNotification(n)}
                  className={cn(
                    "w-full text-left rounded-xl border p-3 transition-colors",
                    n.isRead ? "bg-white border-slate-200" : "bg-blue-50/60 border-blue-200",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{n.title}</span>
                    {!n.isRead && <Badge className="bg-blue-600 text-white text-[9px] px-1.5 py-0">New</Badge>}
                  </div>
                  <div className="text-xs text-slate-700 mt-0.5">{n.message}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {new Date(n.createdAt * 1000).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </button>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Self-Service Change Password Dialog */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="inset-x-auto bottom-auto left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5 sm:p-6 data-[state=closed]:slide-out-to-bottom-0 data-[state=open]:slide-in-from-bottom-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 [&>div:first-child]:hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-[#1e3a5f]" />
              Change Password
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (newPassword.trim().length < 6) {
                toast.error("New password must be at least 6 characters");
                return;
              }
              try {
                setSavingPw(true);
                await staffPortalService.changePassword({
                  currentPassword,
                  newPassword: newPassword.trim(),
                });
                toast.success("Password updated successfully");
                setPwOpen(false);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Failed to update password");
              } finally {
                setSavingPw(false);
              }
            }}
            className="space-y-3 pt-1"
          >
            <div className="space-y-1">
              <Label className="text-xs">Current Password</Label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">New Password (min 6 chars)</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              disabled={savingPw}
              className="w-full min-h-10 bg-[#1e3a5f] text-white"
            >
              {savingPw ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Install App Guide (iOS / Browser Fallback) */}
      <Dialog
        open={iosGuideOpen || installHelpOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIosGuideOpen(false);
            setInstallHelpOpen(false);
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Download className="h-4 w-4 text-primary" />
              Download VYAVAST App
            </DialogTitle>
            <DialogDescription className="text-xs">
              Install VYAVAST on your device for fast, full-screen access:
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-1 text-xs text-foreground">
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <Share className="h-4 w-4 text-primary shrink-0" />
              <span>
                <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong>, then choose{" "}
                <strong>Add to Home Screen</strong>.
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <PlusSquare className="h-4 w-4 text-primary shrink-0" />
              <span>
                <strong>Android / Desktop (Chrome / Edge):</strong> Open the browser menu (⋮) and tap{" "}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Centered Logout All Devices Confirmation */}
      <AlertDialog
        open={logoutAllOpen}
        onOpenChange={(open) => {
          if (!open && !loggingOutAll) setLogoutAllOpen(false);
        }}
      >
        <AlertDialogContent className="inset-x-auto bottom-auto left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5 sm:p-6 data-[state=closed]:slide-out-to-bottom-0 data-[state=open]:slide-in-from-bottom-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 [&>div:first-child]:hidden">
          <AlertDialogHeader className="text-center sm:text-center">
            <AlertDialogTitle>Logout for all devices?</AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately sign you out from every device and browser where your account is currently logged in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-center">
            <AlertDialogCancel disabled={loggingOutAll} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={loggingOutAll}
              className="bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              onClick={async (e) => {
                e.preventDefault();
                setLoggingOutAll(true);
                try {
                  const result = await authService.logoutAllDevices();
                  if (result.ok) {
                    toast.success(
                      result.revokedSessions > 1
                        ? `Logged out from all ${result.revokedSessions} devices.`
                        : "Logged out from all devices.",
                    );
                  } else {
                    toast.warning(
                      "Signed out of this device, but could not revoke other devices. Please try again.",
                    );
                  }
                  setLogoutAllOpen(false);
                  void router.navigate({ to: "/login" });
                } finally {
                  setLoggingOutAll(false);
                }
              }}
            >
              {loggingOutAll ? "Logging out..." : "Logout All"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
