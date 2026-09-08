import { createFileRoute, notFound } from "@tanstack/react-router";
import { customers } from "@/lib/mock-data";
import { NewCustomerServicePage } from "@/features/customers/components/NewCustomerServicePage";

export const Route = createFileRoute("/customers/$id_/new-service")({
  loader: ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { customer: c };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Create Service Request for ${loaderData?.customer.name ?? "Customer"} — Service360` },
    ],
  }),
  component: NewCustomerServicePage,
});
