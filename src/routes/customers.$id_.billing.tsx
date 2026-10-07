import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customerService } from "@/features/customers/services/customer.service";
import { CustomerBillingPage } from "@/features/customers/components/CustomerBillingPage";

export const Route = createFileRoute("/customers/$id_/billing")({
  loader: async ({ params }) => {
    const customer = await customerService.resolveCustomer(params.id);
    return { customer };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Create Invoice for ${loaderData?.customer?.name ?? "Customer"} — Service360` },
    ],
  }),
  component: CustomerBillingPage,
  notFoundComponent: () => (
    <AppShell title="Customer not found">
      <p className="text-muted-foreground">This customer record doesn't exist.</p>
    </AppShell>
  ),
});
