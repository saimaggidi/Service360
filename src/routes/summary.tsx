import { createFileRoute } from "@tanstack/react-router";
import { SummaryPage } from "@/features/summary/components/SummaryPage";

export const Route = createFileRoute("/summary")({
  head: () => ({
    meta: [
      { title: "Business Summary & Insights — Service360" },
      {
        name: "description",
        content: "High-level overview of business metrics, financials, leads, and products.",
      },
    ],
  }),
  component: SummaryPage,
});
