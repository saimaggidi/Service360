import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/features/dashboard/components/DashboardPage";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard — Vyavastha ERP" },
      {
        name: "description",
        content:
          "Live business command center for sales, service operations, inventory, and finance.",
      },
    ],
  }),
  component: DashboardPage,
});
