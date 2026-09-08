import { createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customers } from "@/lib/mock-data";
import { CustomerDetailPage } from "@/features/customers/components/CustomerDetailPage";

export const Route = createFileRoute("/customers/$id")({
  loader: ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { customer: c };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.customer.name ?? "Customer"} — Service360` },
      {
        name: "description",
        content:
          "Full 360° customer profile with timeline, products, invoices, AMC and service history.",
      },
    ],
  }),
  component: CustomerDetailPage,
  notFoundComponent: () => (
    <AppShell title="Customer not found">
      <p className="text-muted-foreground">This record doesn't exist.</p>
    </AppShell>
  ),
});
