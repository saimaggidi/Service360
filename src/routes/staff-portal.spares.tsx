import { createFileRoute } from "@tanstack/react-router";
import { FieldAgentSparesPage } from "@/staff-portal/pages/FieldAgentSparesPage";

export const Route = createFileRoute("/staff-portal/spares")({
  head: () => ({ meta: [{ title: "Trunk Spares — Staff Portal" }] }),
  component: FieldAgentSparesPage,
});
