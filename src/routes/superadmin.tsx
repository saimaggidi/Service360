import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SuperAdminGuard } from "@/app/modules/superadmin/auth/SuperAdminGuard";

export const Route = createFileRoute("/superadmin")({
  component: () => (
    <SuperAdminGuard>
      <Outlet />
    </SuperAdminGuard>
  ),
});
