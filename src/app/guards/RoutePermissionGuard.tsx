import React, { useEffect, useState } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { ShieldAlert, ArrowLeft, KeyRound, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSessionTimeout } from "@/features/auth/hooks/useSessionTimeout";
import { authService } from "@/features/auth/services/auth.service";
import { apiClient } from "@/services/api/api-client";
import { staffPortalService } from "@/staff-portal/services/staff-portal.service";
import {
  canAccessRoute,
  getFirstAuthorizedRoute,
  getRequiredPermissionsForRoute,
  isPublicRoute,
} from "@/lib/route-permissions";
import { getActiveUser, hasPermission, setActiveUser } from "@/lib/permissions";

/**
 * Centralized route-level RBAC and authentication guard mounted in `__root.tsx`.
 * - Redirects unauthenticated users to `/login` for non-public routes.
 * - Refreshes live permissions from `GET /api/auth/me` once per mount.
 * - Blocks rendering of unauthorized routes and displays a 403 Access Denied screen.
 */
export function RoutePermissionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const [hasMounted, setHasMounted] = useState(false);
  const [, setVersion] = useState(0);

  useSessionTimeout(
    pathname,
    !isPublicRoute(pathname) &&
      !pathname.startsWith("/superadmin") &&
      !pathname.startsWith("/abhimanyu"),
  );

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener("storage", bump);
    window.addEventListener("rbac-user-changed", bump);
    return () => {
      window.removeEventListener("storage", bump);
      window.removeEventListener("rbac-user-changed", bump);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/superadmin") || pathname.startsWith("/abhimanyu")) return;
    if (isPublicRoute(pathname)) return;

    const authed = authService.isAuthenticated();
    if (!authed) {
      // Unauthenticated visitors on `/` see the public Vyavastha ERP marketing home page.
      if (pathname === "/") return;
      void router.navigate({ to: "/login" });
      return;
    }

    // Sync live permissions from backend so admin role edits apply without re-login
    void authService.refreshSession();

    const pingSession = () => {
      if (!authService.isAuthenticated()) return;
      void apiClient.post("/api/auth/heartbeat", {}).catch(() => {});
    };
    const intervalId = window.setInterval(() => {
      if (authService.canPoll()) pingSession();
    }, 15_000);
    const onFocus = () => pingSession();
    const onVisibility = () => {
      if (document.visibilityState === "visible") pingSession();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname, router]);

  if (pathname.startsWith("/superadmin") || pathname.startsWith("/abhimanyu")) {
    return <>{children}</>;
  }

  if (isPublicRoute(pathname)) {
    return <>{children}</>;
  }

  if (!hasMounted || typeof window === "undefined") {
    return pathname === "/" ? <>{children}</> : null;
  }

  const authenticated = authService.isAuthenticated();
  if (!authenticated) {
    if (pathname === "/") {
      return <>{children}</>;
    }
    return null;
  }

  const activeUser = getActiveUser();

  if (activeUser.mustChangePassword) {
    return (
      <ForcePasswordChangeScreen
        userName={activeUser.name}
        userEmail={activeUser.email}
        onCompleted={() => {
          setActiveUser({ ...activeUser, mustChangePassword: false });
        }}
        onLogout={() => {
          authService.logout();
          void router.navigate({ to: "/login" });
        }}
      />
    );
  }

  const portalAccess =
    activeUser.portalAccess ??
    (activeUser.staffContext ? (activeUser.securityRole ? "both" : "staff_only") : "erp_only");

  if (pathname === "/portal-select") {
    if (portalAccess === "staff_only") {
      void router.navigate({ to: "/staff-portal" as never });
      return null;
    }
    if (portalAccess === "erp_only") {
      void router.navigate({ to: getFirstAuthorizedRoute(hasPermission) as never });
      return null;
    }
    return <>{children}</>;
  }

  const isFieldAgentOnlyRoute =
    pathname === "/staff-portal/services" ||
    pathname.startsWith("/staff-portal/services/") ||
    pathname === "/staff-portal/spares" ||
    pathname.startsWith("/staff-portal/spares/") ||
    pathname === "/staff-portal/payments" ||
    pathname.startsWith("/staff-portal/payments/");

  if (pathname === "/staff-portal" || pathname.startsWith("/staff-portal/")) {
    if (activeUser.staffContext) {
      if (isFieldAgentOnlyRoute && activeUser.staffContext.staffType !== "Field Agent") {
        return (
          <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <div className="max-w-md w-full rounded-2xl border border-border/80 bg-card p-8 text-center shadow-lg">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-destructive/10 text-destructive">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-destructive">
                403 · Field Agent Access Only
              </div>
              <h1 className="mt-2 text-xl font-bold text-foreground">
                This page is restricted to Field Agents
              </h1>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Signed in as <span className="font-semibold text-foreground">{activeUser.name}</span> (
                <span className="font-semibold text-foreground">{activeUser.staffContext.staffType}</span>).
              </p>
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <Button
                  type="button"
                  onClick={() => void router.navigate({ to: "/staff-portal" as never })}
                  className="w-full sm:w-auto gap-1.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Go to Staff Portal Home
                </Button>
              </div>
            </div>
          </div>
        );
      }
      return <>{children}</>;
    }
    const erpFallback = getFirstAuthorizedRoute(hasPermission);
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md w-full rounded-2xl border border-border/80 bg-card p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="text-xs font-bold uppercase tracking-wider text-destructive">
            403 · Staff Portal Access Required
          </div>
          <h1 className="mt-2 text-xl font-bold text-foreground">
            No Staff Portal profile linked
          </h1>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            Signed in as <span className="font-semibold text-foreground">{activeUser.name}</span>.
            Only staff-linked accounts can access the Staff Portal.
          </p>
          <div className="mt-6 flex items-center justify-center">
            <Button
              type="button"
              onClick={() => void router.navigate({ to: erpFallback as never })}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Go to ERP Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  } else if (portalAccess === "staff_only") {
    void router.navigate({ to: "/staff-portal" as never });
    return null;
  }

  const allowed = canAccessRoute(pathname, hasPermission, searchStr);
  if (!allowed) {
    const required = getRequiredPermissionsForRoute(pathname, searchStr) ?? [];
    const fallbackRoute = getFirstAuthorizedRoute(hasPermission);

    if ((pathname === "/" || pathname === "/dashboard") && fallbackRoute !== pathname) {
      void router.navigate({ to: fallbackRoute as never });
      return null;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md w-full rounded-2xl border border-border/80 bg-card p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="text-xs font-bold uppercase tracking-wider text-destructive">
            403 · Access Denied
          </div>
          <h1 className="mt-2 text-xl font-bold text-foreground">
            You don&apos;t have permission to view this page
          </h1>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            Signed in as <span className="font-semibold text-foreground">{activeUser.name}</span> (
            <span className="font-semibold text-foreground">{activeUser.role}</span>).
            {required.length > 0 && (
              <>
                {" "}
                Required permission:{" "}
                <span className="font-mono text-foreground">{required.join(" or ")}</span>.
              </>
            )}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {fallbackRoute !== pathname && (
              <Button
                type="button"
                size="sm"
                onClick={() => void router.navigate({ to: fallbackRoute as never })}
                className="gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Go to Authorized Page
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                authService.logout();
                void router.navigate({ to: "/login" });
              }}
              className="gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Switch Account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function ForcePasswordChangeScreen({
  userName,
  userEmail,
  onCompleted,
  onLogout,
}: {
  userName: string;
  userEmail: string;
  onCompleted: () => void;
  onLogout: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }
    try {
      setSaving(true);
      await staffPortalService.changePassword({ currentPassword, newPassword });
      toast.success("Password updated successfully");
      onCompleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg space-y-5">
        <div className="text-center space-y-1.5">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-700">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Password Change Required</h1>
          <p className="text-xs text-slate-600">
            Signed in as <span className="font-semibold text-slate-900">{userName}</span> ({userEmail}).
            Please set a new password before continuing.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label className="text-xs">Current Password</Label>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">New Password (min 6 chars)</Label>
            <Input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Confirm New Password</Label>
            <Input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1"
            />
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Updating..." : "Update Password & Continue"}
          </Button>
        </form>

        <Button type="button" variant="ghost" size="sm" onClick={onLogout} className="w-full text-xs text-slate-500 gap-1.5">
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
