import { createFileRoute } from "@tanstack/react-router";
import { AssignedCallsPage } from "@/features/services/components/AssignedCallsPage";

export const Route = createFileRoute("/assigned-calls")({
  head: () => ({
    meta: [
      { title: "Assigned Calls — Service360" },
      {
        name: "description",
        content: "Table, calendar, map and technician views for all assigned service calls.",
      },
      { property: "og:title", content: "Assigned Calls — Service360" },
      { property: "og:description", content: "Multi-view dispatch board." },
    ],
  }),
  component: AssignedCallsPage,
});
