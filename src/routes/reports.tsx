import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/reports/components/ReportsPage";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Service360" },
      {
        name: "description",
        content: "Generate comprehensive reports for GST, billing, purchases, expenses, and product sales.",
      },
    ],
  }),
  component: ReportsPage,
});
