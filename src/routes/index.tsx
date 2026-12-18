import { useEffect, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { authService } from "@/features/auth";
import { hasPermission, getActiveUser } from "@/lib/permissions";
import { getFirstAuthorizedRoute } from "@/lib/route-permissions";
import { MarketingHomePage } from "@/marketing";

function RootIndexPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      const authed = authService.isAuthenticated();
      setAuthenticated(authed);
      if (authed) {
        const user = getActiveUser();
        const portalAccess =
          user.portalAccess ??
          (user.staffContext ? (user.securityRole ? "both" : "staff_only") : "erp_only");
        if (portalAccess === "staff_only") {
          void router.navigate({ to: "/staff-portal" as never, replace: true });
          return;
        }
        if (portalAccess === "both") {
          void router.navigate({ to: "/portal-select" as never, replace: true });
          return;
        }
        const target = getFirstAuthorizedRoute(hasPermission);
        void router.navigate({ to: target as never, replace: true });
      }
    };
    setMounted(true);
    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener("rbac-user-changed", syncAuth);
    window.addEventListener("auth:logout", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("rbac-user-changed", syncAuth);
      window.removeEventListener("auth:logout", syncAuth);
    };
  }, [router]);

  if (!mounted || !authenticated) {
    return <MarketingHomePage />;
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vyavastha ERP — Sales, Service & Operations Platform" },
      {
        name: "description",
        content:
          "Enterprise-grade Sales & Service ERP for water purifiers, solar, HVAC, CCTV, medical equipment and multi-branch service companies.",
      },
    ],
  }),
  component: RootIndexPage,
});
