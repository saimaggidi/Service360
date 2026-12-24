import { createFileRoute } from "@tanstack/react-router";
import { PurchasePage } from "@/features/finance/components/PurchasePage";

export const Route = createFileRoute("/purchase")({
  head: () => ({
    meta: [
      { title: "Purchase Orders & Stock Procurement — Service360" },
      {
        name: "description",
        content: "Manage supplier purchase orders, goods receipt notes (GRN), inventory inbound logs and billing reconciliation.",
      },
    ],
  }),
  component: PurchasePage,
});
