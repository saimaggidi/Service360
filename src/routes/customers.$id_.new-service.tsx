import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customerService } from "@/features/customers/services/customer.service";
import { NewCustomerServicePage } from "@/features/customers/components/NewCustomerServicePage";

export const Route = createFileRoute("/customers/$id_/new-service")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    customerProductId?: string;
    lockProduct?: boolean;
    productName?: string;
    serialNumber?: string;
  } => ({
    customerProductId: typeof search.customerProductId === "string" ? search.customerProductId : undefined,
    lockProduct: search.lockProduct === true || search.lockProduct === "true",
    productName: typeof search.productName === "string" ? search.productName : undefined,
    serialNumber: typeof search.serialNumber === "string" ? search.serialNumber : undefined,
  }),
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
