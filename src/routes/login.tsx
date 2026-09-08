import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/auth/components/LoginPage";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — Service360" },
      {
        name: "description",
        content: "Access your staff member account on the Service360 Sales & Service Command Center.",
      },
    ],
  }),
  component: LoginPage,
});
