import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/app/modules/superadmin/settings/SettingsPage";

export const Route = createFileRoute("/superadmin/profile")({
  component: ProfilePage,
});
