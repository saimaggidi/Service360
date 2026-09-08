import { createFileRoute } from "@tanstack/react-router";
import { NewSalesPage } from "@/features/sales/components/NewSalesPage";

export const Route = createFileRoute("/sales_/new")({
  head: () => ({
    meta: [
      { title: "Create New Sales Order — Service360" },
      { name: "description", content: "Place a new customer sales order and record downstream deliverables." },
    ],
  }),
  component: NewSalesPage,
});
