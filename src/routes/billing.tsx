import { createFileRoute } from "@tanstack/react-router";
import { BillingPage } from "@/features/billing";

export const Route = createFileRoute("/billing")({
  head: () => ({
    meta: [
      { title: "Billing & Invoicing — Service360" },
      {
        name: "description",
        content: "Manage customer billing, GST invoices, and balance dues.",
      },
    ],
  }),
  component: BillingPage,
});
