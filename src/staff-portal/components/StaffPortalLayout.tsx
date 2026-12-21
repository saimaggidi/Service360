import React, { useCallback, useEffect, useRef, useState } from "react";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Bell,
  BellRing,
  CalendarDays,
  ChevronRight,
  Home,
  IndianRupee,
  KeyRound,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Target,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { authService } from "@/features/auth/services/auth.service";
import { getActiveUser } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { playLoudNotificationSound, unlockNotificationAudio } from "@/lib/notification-sound";
import { staffPortalService } from "../services/staff-portal.service";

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
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{
      id: string;
      requestNumber: string;
      customerName: string;
      productName?: string | null;
      scheduledDate?: string;
      timeSlot?: string;
      read: boolean;
      createdAt: number;
    }>
  >([]);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported",
  );
  const initializedRef = useRef(false);

  const playChime = useCallback(() => {
    playLoudNotificationSound();
  }, []);

  useEffect(() => {
    unlockNotificationAudio();
  }, []);

  const checkNewAssignments = useCallback(async () => {
    if (!isFieldAgent) return;
    try {
      const res = await staffPortalService.listServices("assigned_open");
      const items: any[] = res?.items ?? [];
      const staffKey = activeUser.staffContext?.staffMemberId || activeUser.id || "agent";
      const seenStorageKey = getOrgScopedStorageKey(`staff_seen_assigned_${staffKey}`);
      const listStorageKey = getOrgScopedStorageKey(`staff_notifs_${staffKey}`);
      if (!seenStorageKey || !listStorageKey) return;

      let seenIds: string[] = [];
      try {
        seenIds = JSON.parse(localStorage.getItem(seenStorageKey) || "[]");
      } catch {
        seenIds = [];
      }
      const seenSet = new Set(seenIds);

      let storedList: typeof notifications = [];
      try {
        storedList = JSON.parse(localStorage.getItem(listStorageKey) || "[]");
      } catch {
        storedList = [];
      }

      if (!initializedRef.current && seenIds.length === 0) {
        // First time ever on this device: seed current assigned items as notifications
        const seeded = items.slice(0, 5).map((sr) => ({
          id: sr.serviceRequestId,
          requestNumber: sr.requestNumber,
          customerName: sr.customerName || "Customer",
          productName: sr.productName || null,
          scheduledDate: sr.scheduledDate,
          timeSlot: sr.timeSlot,
          read: false,
          createdAt: Date.now(),
        }));
        localStorage.setItem(seenStorageKey, JSON.stringify(items.map((i) => i.serviceRequestId)));
        localStorage.setItem(listStorageKey, JSON.stringify(seeded));
        setNotifications(seeded);
        initializedRef.current = true;
        return;
      }

      initializedRef.current = true;
      const newlyAssigned = items.filter((sr) => !seenSet.has(sr.serviceRequestId));
      if (newlyAssigned.length > 0) {
        const added = newlyAssigned.map((sr) => ({
          id: sr.serviceRequestId,
          requestNumber: sr.requestNumber,
          customerName: sr.customerName || "Customer",
          productName: sr.productName || null,
          scheduledDate: sr.scheduledDate,
          timeSlot: sr.timeSlot,
          read: false,
          createdAt: Date.now(),
        }));
        const nextList = [...added, ...storedList.filter((n) => !added.some((a) => a.id === n.id))].slice(0, 20);
        const nextSeen = Array.from(new Set([...seenIds, ...items.map((i) => i.serviceRequestId)]));
        localStorage.setItem(seenStorageKey, JSON.stringify(nextSeen));
        localStorage.setItem(listStorageKey, JSON.stringify(nextList));
        setNotifications(nextList);

        playChime();
        const latest = newlyAssigned[0];
        const titleMsg =
          newlyAssigned.length === 1
            ? `New Service Assigned: ${latest.requestNumber}`
            : `${newlyAssigned.length} New Services Assigned`;
        const bodyMsg = `${latest.customerName || "Customer"}${latest.productName ? ` · ${latest.productName}` : ""}`;
        toast.info(`${titleMsg} — ${bodyMsg}`);

        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          try {
            new Notification(titleMsg, { body: bodyMsg, icon: "/brand/vyavast-icon.png" });
          } catch {
            // ignore Notification constructor errors
          }
        }
      } else {
        setNotifications(storedList);
      }
    } catch {
      // silent polling failure
    }
  }, [isFieldAgent, activeUser.staffContext?.staffMemberId, activeUser.id, playChime]);

  useEffect(() => {
    if (!isFieldAgent) return;
    void checkNewAssignments();
    const timer = window.setInterval(() => {
      void checkNewAssignments();
    }, 25000);
    return () => window.clearInterval(timer);
  }, [isFieldAgent, checkNewAssignments]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    const staffKey = activeUser.staffContext?.staffMemberId || activeUser.id || "agent";
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    const listKey = getOrgScopedStorageKey(`staff_notifs_${staffKey}`);
    if (listKey) localStorage.setItem(listKey, JSON.stringify(updated));
  };

  const isActive = (to: string) => {
    if (to === "/staff-portal") return pathname === "/staff-portal";
    if (to === "/staff-portal/attendance" && isFieldAgent) {
      return (
        pathname.startsWith("/staff-portal/attendance") ||
        pathname.startsWith("/staff-portal/payroll") ||
        pathname.startsWith("/staff-portal/targets")
      );
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  const handleLogout = () => {
    authService.logout();
    void router.navigate({ to: "/login" });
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
                    pathname.startsWith("/staff-portal/targets"))) ||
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
              <div className="min-w-0">
                <SheetTitle className="text-sm font-bold text-white truncate">
                  {activeUser.name || "Staff Portal"}
                </SheetTitle>
                <p className="text-[11px] text-sky-200/80 truncate">
                  {activeUser.staffContext?.staffType || activeUser.role || "Staff Member"}
                </p>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            <div className="space-y-1">
              <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                HR &amp; Performance
              </div>
              {[
                { label: "Attendance", to: "/staff-portal/attendance", icon: CalendarDays },
                { label: "Payrolls", to: "/staff-portal/payroll", icon: IndianRupee },
                { label: "Targets", to: "/staff-portal/targets", icon: Target },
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

            <div className="border-t border-slate-100 pt-4 space-y-1">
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

          <div className="border-t border-slate-200 p-3">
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
            {notifPermission === "default" && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                <span>Enable browser notifications for instant new service alerts.</span>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 text-xs shrink-0"
                  onClick={async () => {
                    try {
                      const perm = await Notification.requestPermission();
                      setNotifPermission(perm);
                    } catch {
                      // ignore
                    }
                  }}
                >
                  Enable
                </Button>
              </div>
            )}

            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No new notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    const staffKey = activeUser.staffContext?.staffMemberId || activeUser.id || "agent";
                    const updated = notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x));
                    setNotifications(updated);
                    const listKey = getOrgScopedStorageKey(`staff_notifs_${staffKey}`);
                    if (listKey) localStorage.setItem(listKey, JSON.stringify(updated));
                    setNotifOpen(false);
                    void router.navigate({
                      to: "/staff-portal/services/$serviceId",
                      params: { serviceId: n.id },
                    });
                  }}
                  className={cn(
                    "w-full text-left rounded-xl border p-3 transition-colors",
                    n.read ? "bg-white border-slate-200" : "bg-blue-50/60 border-blue-200",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Recently Assigned: {n.requestNumber}
                    </span>
                    {!n.read && <Badge className="bg-blue-600 text-white text-[9px] px-1.5 py-0">New</Badge>}
                  </div>
                  <div className="text-xs text-slate-700 mt-0.5">
                    {n.customerName}
                    {n.productName ? ` · ${n.productName}` : ""}
                  </div>
                  {(n.scheduledDate || n.timeSlot) && (
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {n.scheduledDate} {n.timeSlot ? `· ${n.timeSlot}` : ""}
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Self-Service Change Password Dialog */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="sm:max-w-sm">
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
    </div>
  );
}
