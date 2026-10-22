import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/features/inventory";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [
      { title: "Parts & Inventory — Service360" },
      {
        name: "description",
        content: "Inventory stock management, spare parts tracking and low-stock alerts.",
      },
    ],
  }),
  component: InventoryPage,
});
