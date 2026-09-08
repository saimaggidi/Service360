import { createFileRoute, notFound } from "@tanstack/react-router";
import { customers } from "@/lib/mock-data";
import { CustomerBillingPage } from "@/features/customers/components/CustomerBillingPage";

export const Route = createFileRoute("/customers/$id_/billing")({
  loader: ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { customer: c };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Create Invoice for ${loaderData?.customer.name ?? "Customer"} — Service360` },
    ],
  }),
  component: CustomerBillingPage,
});
