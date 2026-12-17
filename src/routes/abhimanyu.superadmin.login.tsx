import { createFileRoute } from "@tanstack/react-router";
import { SuperAdminLoginPage } from "@/app/modules/superadmin/auth/SuperAdminLoginPage";

export const Route = createFileRoute("/abhimanyu/superadmin/login")({
  component: SuperAdminLoginPage,
});
