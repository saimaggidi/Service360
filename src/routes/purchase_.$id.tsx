import { createFileRoute } from "@tanstack/react-router";
import { PurchaseOrderDetailPage } from "@/features/finance/components/PurchaseOrderDetailPage";

export const Route = createFileRoute("/purchase_/$id")({
  loader: ({ params }) => {
    return { poId: params.id };
  },
  head: ({ params }) => ({
    meta: [
      { title: `Purchase Order (${params.id}) — Service360` },
      { name: "description", content: "View procurement purchase order details, line items, and consignment status." },
    ],
  }),
  component: PurchaseOrderDetailPage,
});

