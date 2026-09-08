import { createFileRoute } from "@tanstack/react-router";
import { ComplaintsPage } from "@/features/contracts/components/ComplaintsPage";

export const Route = createFileRoute("/complaints")({
  head: () => ({
    meta: [
      { title: "Complaints — Service360" },
      {
        name: "description",
        content: "Priority-based complaint queue with SLA tracking and escalation.",
      },
      { property: "og:title", content: "Complaints — Service360" },
      { property: "og:description", content: "Customer complaint resolution." },
    ],
  }),
  component: ComplaintsPage,
});
