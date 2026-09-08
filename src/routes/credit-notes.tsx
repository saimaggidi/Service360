import { createFileRoute } from "@tanstack/react-router";
import { CreditNotesPage } from "@/features/credit-notes";

export const Route = createFileRoute("/credit-notes")({
  head: () => ({
    meta: [
      { title: "Credit Notes — Service360" },
      { name: "description", content: "Generate customer credit notes with advance adjustment and convert them into GST invoices." },
      { property: "og:title", content: "Credit Notes — Service360" },
      { property: "og:description", content: "Credit note issuance, advance tracking and invoice conversion." },
    ],
  }),
  component: CreditNotesPage,
});
