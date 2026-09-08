import { createFileRoute } from "@tanstack/react-router";
import { PaymentsPage } from "@/features/finance/components/PaymentsPage";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Service360" },
      {
        name: "description",
        content: "Track customer payment transactions, receipts, and payment logs.",
      },
    ],
  }),
  component: PaymentsPage,
});
