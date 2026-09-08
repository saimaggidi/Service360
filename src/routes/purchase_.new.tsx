import { createFileRoute } from "@tanstack/react-router";
import { NewPurchasePage } from "@/features/finance/components/NewPurchasePage";

export const Route = createFileRoute("/purchase_/new")({
  head: () => ({
    meta: [
      { title: "Raise Purchase Order — Service360" },
      { name: "description", content: "Create a new purchase order for stock procurement." },
    ],
  }),
  component: NewPurchasePage,
});
