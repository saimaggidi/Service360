import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { authService } from "@/features/auth";
import { DashboardPage } from "@/features/dashboard/components/DashboardPage";
import { MarketingHomePage } from "@/marketing";

function RootIndexPage() {
  const [mounted, setMounted] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      setAuthenticated(authService.isAuthenticated());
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
  }, []);

  if (!mounted || !authenticated) {
    return <MarketingHomePage />;
  }

  return <DashboardPage />;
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
