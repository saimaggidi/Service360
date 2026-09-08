import { createFileRoute } from "@tanstack/react-router";
import { QuotationsPage } from "@/features/quotations";

export const Route = createFileRoute("/quotations")({
  head: () => ({
    meta: [
      { title: "Quotations — Service360" },
      {
        name: "description",
        content: "Sales proposals and quotations management dashboard.",
      },
    ],
  }),
  component: QuotationsPage,
});
