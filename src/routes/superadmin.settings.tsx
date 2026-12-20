import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/app/modules/superadmin/settings/SettingsPage";

export const Route = createFileRoute("/superadmin/settings")({
  component: SettingsPage,
});
