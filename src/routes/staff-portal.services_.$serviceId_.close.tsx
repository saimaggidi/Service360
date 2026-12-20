import { createFileRoute } from "@tanstack/react-router";
import { FieldAgentCompleteServicePage } from "@/staff-portal/pages/FieldAgentCompleteServicePage";

export const Route = createFileRoute("/staff-portal/services_/$serviceId_/close")({
  head: () => ({ meta: [{ title: "Close Service — Staff Portal" }] }),
  component: FieldAgentCompleteServicePage,
});
