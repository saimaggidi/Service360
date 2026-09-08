import { createFileRoute } from "@tanstack/react-router";
import { SuppliersPage } from "@/features/suppliers/components/SuppliersPage";

export const Route = createFileRoute("/suppliers")({
  head: () => ({
    meta: [
      { title: "Supplier Directory — Service360" },
      { name: "description", content: "Manage wholesale vendors, supplier contracts, contacts and purchasing histories." },
    ],
  }),
  component: SuppliersPage,
});
