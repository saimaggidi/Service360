import { createFileRoute } from "@tanstack/react-router";
import { SuperAdminDashboardPage } from "@/app/modules/superadmin/dashboard/SuperAdminDashboardPage";

export const Route = createFileRoute("/superadmin/dashboard")({
  component: SuperAdminDashboardPage,
});
