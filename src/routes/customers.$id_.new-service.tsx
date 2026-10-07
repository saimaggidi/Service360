import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customerService } from "@/features/customers/services/customer.service";
import { NewCustomerServicePage } from "@/features/customers/components/NewCustomerServicePage";

export const Route = createFileRoute("/customers/$id_/new-service")({
  loader: async ({ params }) => {
    const customer = await customerService.resolveCustomer(params.id);
    return { customer };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Create Service Request for ${loaderData?.customer?.name ?? "Customer"} — Service360` },
    ],
  }),
  component: NewCustomerServicePage,
  notFoundComponent: () => (
    <AppShell title="Customer not found">
      <p className="text-muted-foreground">This customer record doesn't exist.</p>
    </AppShell>
  ),
});
