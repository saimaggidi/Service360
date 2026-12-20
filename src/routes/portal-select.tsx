import { createFileRoute } from "@tanstack/react-router";
import { PortalSelectorPage } from "@/staff-portal/pages/PortalSelectorPage";

export const Route = createFileRoute("/portal-select")({
  head: () => ({ meta: [{ title: "Choose Workspace — Vyavastha ERP" }] }),
  component: PortalSelectorPage,
});
