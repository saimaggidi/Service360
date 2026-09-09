import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/auth/components/LoginPage";

function RegisterRouteComponent() {
  return <LoginPage initialTab="register" />;
}

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Register Organization — Service360" },
      {
        name: "description",
        content: "Register your enterprise organization and master administrator account on Service360.",
      },
    ],
  }),
  component: RegisterRouteComponent,
});
