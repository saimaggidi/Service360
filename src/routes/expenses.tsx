import { createFileRoute } from "@tanstack/react-router";
import { ExpensesPage } from "@/features/finance/components/ExpensesPage";

export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { title: "Expenses — Service360" },
      {
        name: "description",
        content: "Track business expenses, vendor bills, petty cash, and payment vouchers.",
      },
    ],
  }),
  component: ExpensesPage,
});
