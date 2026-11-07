import { createFileRoute } from "@tanstack/react-router";
import { AddCustomerPage } from "@/features/customers";

type CustomerNewSearch = {
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  leadId?: string;
  value?: string;
  id?: string;
  editId?: string;
  segment?: string;
  customerSegment?: string;
};

export const Route = createFileRoute("/customers/new")({
  validateSearch: (search: Record<string, unknown>): CustomerNewSearch => {
    return {
      name: (search.name as string) || undefined,
      phone: (search.phone as string) || undefined,
      address: (search.address as string) || undefined,
      source: (search.source as string) || undefined,
      leadId: (search.leadId as string) || undefined,
      value: (search.value as string) || undefined,
      id: (search.id as string) || undefined,
      editId: (search.editId as string) || undefined,
      segment: (search.segment as string) || (search.customerSegment as string) || undefined,
      customerSegment: (search.customerSegment as string) || (search.segment as string) || undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Add New Customer — Service360" },
      {
        name: "description",
        content: "Create a detailed customer account with address, profile and compliance records.",
      },
    ],
  }),
  component: AddCustomerRouteComponent,
});

function AddCustomerRouteComponent() {
  const search = Route.useSearch();
  return <AddCustomerPage initialValues={search} />;
}
