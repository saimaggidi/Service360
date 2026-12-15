import { createFileRoute } from "@tanstack/react-router";
import { FieldAgentServicesPage } from "@/staff-portal/pages/FieldAgentServicesPage";

export const Route = createFileRoute("/staff-portal/services")({
  head: () => ({ meta: [{ title: "Assigned Services — Staff Portal" }] }),
  component: FieldAgentServicesPage,
});
