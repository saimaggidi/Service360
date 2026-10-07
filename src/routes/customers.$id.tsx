import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customerService } from "@/features/customers/services/customer.service";
import { customers as mockCustomers } from "@/lib/mock-data";
import { CustomerDetailPage } from "@/features/customers/components/CustomerDetailPage";
import type { Customer } from "@/types/customer.types";

export const Route = createFileRoute("/customers/$id")({
  loader: async ({ params }) => {
    const customer = await customerService.resolveCustomer(params.id);
    return { customer };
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
