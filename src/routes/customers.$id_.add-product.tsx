import { createFileRoute, notFound } from "@tanstack/react-router";
import { customers } from "@/lib/mock-data";
import { AddCustomerProductPage } from "@/features/customers/components/AddCustomerProductPage";

export const Route = createFileRoute("/customers/$id_/add-product")({
  loader: ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { customer: c };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Add Product for ${loaderData?.customer.name ?? "Customer"} — Service360` },
    ],
  }),
  component: AddCustomerProductPage,
});
