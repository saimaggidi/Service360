import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/settings/components/SettingsPage";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "ERP Settings — Service360" },
      { name: "description", content: "Configure company parameters, tax models, system integrations, and session values." },
    ],
  }),
  component: SettingsPage,
});
