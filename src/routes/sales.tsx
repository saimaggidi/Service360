import { createFileRoute } from "@tanstack/react-router";
import { SalesPage } from "@/features/sales";

export const Route = createFileRoute("/sales")({
  head: () => ({
    meta: [
      { title: "Sales Transactions — Service360" },
      {
        name: "description",
        content: "Overview of sales transactions, orders, and revenue tracking.",
      },
    ],
  }),
  component: SalesPage,
});
