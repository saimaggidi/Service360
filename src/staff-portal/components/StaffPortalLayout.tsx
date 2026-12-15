import React, { useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  CalendarDays,
  Home,
  IndianRupee,
  KeyRound,
  LogOut,
  Package,
  Target,
  UserCheck,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService } from "@/features/auth/services/auth.service";
import { getActiveUser } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { staffPortalService } from "../services/staff-portal.service";

interface FooterNavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const OFFICE_NAV_ITEMS: FooterNavItem[] = [
  { label: "Home", to: "/staff-portal", icon: Home },
  { label: "Attendance", to: "/staff-portal/attendance", icon: CalendarDays },
  { label: "Payroll", to: "/staff-portal/payroll", icon: IndianRupee },
  { label: "Targets", to: "/staff-portal/targets", icon: Target },
];

const AGENT_NAV_ITEMS: FooterNavItem[] = [
  { label: "Home", to: "/staff-portal", icon: Home },
  { label: "Services", to: "/staff-portal/services", icon: Wrench },
  { label: "Spares", to: "/staff-portal/spares", icon: Package },
  { label: "Payments", to: "/staff-portal/payments", icon: Wallet },
  { label: "My HR", to: "/staff-portal/attendance", icon: UserCheck },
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
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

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
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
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
            {hasDualPortal && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-8 gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs px-2.5"
                onClick={() => router.navigate({ to: "/portal-select" as never })}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Switch Portal</span>
                <span className="sm:hidden">ERP</span>
              </Button>
            )}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Change password"
              title="Change Password"
              onClick={() => {
                setCurrentPassword("");
                setNewPassword("");
                setPwOpen(true);
              }}
              className="h-8 w-8 text-sky-100 hover:bg-white/15 hover:text-white"
            >
              <KeyRound className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Sign out"
              onClick={handleLogout}
              className="h-8 w-8 text-sky-100 hover:bg-white/15 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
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

        {/* Field Agent quick sub-links when inside My HR */}
        {isFieldAgent &&
          (pathname.startsWith("/staff-portal/attendance") ||
            pathname.startsWith("/staff-portal/payroll") ||
            pathname.startsWith("/staff-portal/targets")) && (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-white p-1.5 border border-slate-200 shadow-2xs">
              {[
                { label: "Attendance", to: "/staff-portal/attendance" },
                { label: "Payroll", to: "/staff-portal/payroll" },
                { label: "Targets", to: "/staff-portal/targets" },
              ].map((sub) => (
                <Link
                  key={sub.to}
                  to={sub.to as never}
                  className={cn(
                    "rounded-lg py-2 text-center text-xs font-semibold transition-colors",
                    pathname === sub.to
                      ? "bg-[#1e3a5f] text-white"
                      : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          )}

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
