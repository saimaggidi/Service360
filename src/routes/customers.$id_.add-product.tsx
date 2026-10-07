import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customerService } from "@/features/customers/services/customer.service";
import { AddCustomerProductPage } from "@/features/customers/components/AddCustomerProductPage";

export const Route = createFileRoute("/customers/$id_/add-product")({
  loader: async ({ params }) => {
    const customer = await customerService.resolveCustomer(params.id);
    return { customer };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Add Product for ${loaderData?.customer?.name ?? "Customer"} — Service360` },
    ],
  }),
  component: AddCustomerProductPage,
  notFoundComponent: () => (
    <AppShell title="Customer not found">
      <p className="text-muted-foreground">This customer record doesn't exist.</p>
    </AppShell>
  ),
});
