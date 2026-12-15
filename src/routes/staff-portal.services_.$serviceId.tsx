import { createFileRoute } from "@tanstack/react-router";
import { FieldAgentServiceDetailPage } from "@/staff-portal/pages/FieldAgentServiceDetailPage";

export const Route = createFileRoute("/staff-portal/services_/$serviceId")({
  head: () => ({ meta: [{ title: "Service Details — Staff Portal" }] }),
  component: FieldAgentServiceDetailPage,
});
