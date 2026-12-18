import { createFileRoute } from "@tanstack/react-router";
import { SuperAdminSupportPage } from "@/app/modules/superadmin/support/SuperAdminSupportPage";

export const Route = createFileRoute("/superadmin/support")({
  component: SuperAdminSupportPage,
});
