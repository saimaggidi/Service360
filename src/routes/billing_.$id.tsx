import { createFileRoute } from "@tanstack/react-router";
import { InvoiceDetailPage } from "@/features/billing/components/InvoiceDetailPage";

export const Route = createFileRoute("/billing_/$id")({
  loader: ({ params }) => {
    return { invoiceId: params.id };
  },
  head: ({ params }) => ({
    meta: [
      { title: `Invoice (${params.id}) — Service360` },
      { name: "description", content: "View GST sales invoice details, items, tax breakdown, and payments." },
    ],
  }),
  component: InvoiceDetailPage,
});

