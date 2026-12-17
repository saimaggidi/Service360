import { createFileRoute } from "@tanstack/react-router";
import { LoginActivityPage } from "@/app/modules/superadmin/login-history/LoginActivityPage";

export const Route = createFileRoute("/superadmin/login-history")({
  component: () => <LoginActivityPage mode="login" />,
});
