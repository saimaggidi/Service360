import { createFileRoute } from "@tanstack/react-router";
import { ReturnProductsPage } from "@/features/billing/components/ReturnProductsPage";

export const Route = createFileRoute("/billing_/$id_/return")({
  loader: ({ params }) => {
    return { invoiceId: params.id };
  },
  head: ({ params }) => ({
    meta: [
      { title: `Product Return (${params.id}) — Service360` },
      { name: "description", content: "Process product return, inspection, and refund against sales invoice." },
    ],
  }),
  component: ReturnProductsPage,
});
