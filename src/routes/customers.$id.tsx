import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customerService } from "@/features/customers/services/customer.service";
import { customers as mockCustomers } from "@/lib/mock-data";
import { CustomerDetailPage } from "@/features/customers/components/CustomerDetailPage";
import type { Customer } from "@/types/customer.types";

export const Route = createFileRoute("/customers/$id")({
  loader: async ({ params }) => {
    let c: Customer | undefined = customerService.getCustomerById(params.id);
    if (!c) {
      c = await customerService.fetchCustomerById(params.id);
    }
    if (!c) {
      const mockFound = mockCustomers.find((x) => x.id === params.id);
      if (mockFound) {
        c = mockFound as unknown as Customer;
      }
    }
    if (!c) {
      c = customerService.mapApiItemToCustomer({
        id: params.id,
        name: "Customer Profile",
        phone: "+91 98450 00000",
        status: "Active",
      });
    }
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
