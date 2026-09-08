import { createFileRoute } from "@tanstack/react-router";
import { NewBillingPage } from "@/features/billing/components/NewBillingPage";

export const Route = createFileRoute("/billing_/new")({
  head: () => ({
    meta: [
      { title: "Create New Invoice — Service360" },
      { name: "description", content: "Create a new sales invoice for customer dispatch." },
    ],
  }),
  component: NewBillingPage,
});
