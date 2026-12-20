import { createFileRoute } from "@tanstack/react-router";
import { UsageAnalyticsPage } from "@/app/modules/superadmin/usage-analytics/UsageAnalyticsPage";

export const Route = createFileRoute("/superadmin/usage-analytics")({
  component: UsageAnalyticsPage,
});
