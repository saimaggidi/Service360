import { createFileRoute } from "@tanstack/react-router";
import { SupplierDetailPage } from "@/features/suppliers/components/SupplierDetailPage";

export const Route = createFileRoute("/suppliers_/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Supplier Profile (${params.id}) — Service360` },
      { name: "description", content: "Vendor profile details, transactions, purchase orders, payments, and financial ledger." },
    ],
  }),
  component: SupplierDetailPage,
});
