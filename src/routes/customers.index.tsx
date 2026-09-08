import { createFileRoute } from "@tanstack/react-router";
import { CustomersPage } from "@/features/customers";

export const Route = createFileRoute("/customers/")({
  head: () => ({
    meta: [
      { title: "Customer Accounts — Service360" },
      {
        name: "description",
        content: "Manage customer accounts, installed products, billing, and AMC coverage.",
      },
    ],
  }),
  component: CustomersPage,
});
