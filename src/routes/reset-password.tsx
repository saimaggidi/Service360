import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/features/auth/components/ResetPasswordPage";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set Password — Service360" },
      {
        name: "description",
        content: "Activate your Service360 staff portal account and set your password.",
      },
    ],
  }),
  component: ResetPasswordPage,
});
