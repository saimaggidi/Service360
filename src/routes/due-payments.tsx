import { createFileRoute } from "@tanstack/react-router";
import { DuePaymentsPage } from "@/features/finance/components/DuePaymentsPage";

export const Route = createFileRoute("/due-payments")({
  head: () => ({
    meta: [
      { title: "Due Payments — Service360" },
      {
        name: "description",
        content: "Track customer due balances, expected clearance dates, and settle due invoices.",
      },
    ],
  }),
  component: DuePaymentsPage,
});
