import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/features/dashboard/components/DashboardPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard — Service360" },
      {
        name: "description",
        content:
          "Real-time KPIs, sales pipeline, service operations, technician performance and inventory analytics for multi-branch service businesses.",
      },
    ],
  }),
  component: DashboardPage,
});
