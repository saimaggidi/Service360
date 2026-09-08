import { createFileRoute } from "@tanstack/react-router";
import { DraftPurchasePage } from "@/features/finance/components/DraftPurchasePage";

export const Route = createFileRoute("/purchase_/draft")({
  head: () => ({
    meta: [
      { title: "Draft Invoice — Service360" },
      { name: "description", content: "View, share, or download your saved draft purchase order." },
    ],
  }),
  component: DraftPurchasePage,
});
