import { createFileRoute } from "@tanstack/react-router";
import { QuotationDetailPage } from "@/features/quotations/components/QuotationDetailPage";

export const Route = createFileRoute("/quotations_/$id")({
  loader: ({ params }) => {
    return { quoteId: params.id };
  },
  head: ({ params }) => ({
    meta: [
      { title: `Quotation (${params.id}) — Service360` },
      { name: "description", content: "View quotation details, items, tax breakdown, and status." },
    ],
  }),
  component: QuotationDetailPage,
});
