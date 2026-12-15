import React, { useEffect, useState } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { ShieldAlert, ArrowLeft, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authService } from "@/features/auth/services/auth.service";
import {
  canAccessRoute,
  getFirstAuthorizedRoute,
  getRequiredPermissionsForRoute,
  isPublicRoute,
} from "@/lib/route-permissions";
import { getActiveUser, hasPermission } from "@/lib/permissions";

/**
 * Centralized route-level RBAC and authentication guard mounted in `__root.tsx`.
 * - Redirects unauthenticated users to `/login` for non-public routes.
 * - Refreshes live permissions from `GET /api/auth/me` once per mount.
 * - Blocks rendering of unauthorized routes and displays a 403 Access Denied screen.
 */
export function RoutePermissionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [, setVersion] = useState(0);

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
  }, [pathname, router]);

  if (typeof window === "undefined") {
    return <>{children}</>;
  }

  if (isPublicRoute(pathname)) {
    return <>{children}</>;
  }

  const authenticated = authService.isAuthenticated();
  if (!authenticated) {
    if (pathname === "/") {
      return <>{children}</>;
    }
    return null;
  }

  const activeUser = getActiveUser();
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

  if (pathname === "/staff-portal" || pathname.startsWith("/staff-portal/")) {
    if (activeUser.staffContext) {
      return <>{children}</>;
    }
    // ERP-only user trying to open staff-portal -> fall through to 403 or ERP home
  } else if (portalAccess === "staff_only") {
    void router.navigate({ to: "/staff-portal" as never });
    return null;
  }

  const allowed = canAccessRoute(pathname, hasPermission);
  if (!allowed) {
    const required = getRequiredPermissionsForRoute(pathname) ?? [];
    const fallbackRoute = getFirstAuthorizedRoute(hasPermission);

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
