import { createFileRoute } from "@tanstack/react-router";
import { NewQuotationPage } from "@/features/quotations/components/NewQuotationPage";

type QuotationNewSearch = {
  customer?: string;
  name?: string;
  customerId?: string;
  phone?: string;
  address?: string;
  product?: string;
  source?: string;
  referrerName?: string;
  referrerPhone?: string;
  leadId?: string;
  mrp?: string;
  rate?: string;
  value?: string;
  dealValue?: string;
};

export const Route = createFileRoute("/quotations_/new")({
  validateSearch: (search: Record<string, unknown>): QuotationNewSearch => {
    return {
      customer: (search.customer as string) || (search.name as string) || undefined,
      name: (search.name as string) || (search.customer as string) || undefined,
      customerId: (search.customerId as string) || undefined,
      phone: (search.phone as string) || undefined,
      address: (search.address as string) || undefined,
      product: (search.product as string) || undefined,
      source: (search.source as string) || undefined,
      referrerName: (search.referrerName as string) || undefined,
      referrerPhone: (search.referrerPhone as string) || undefined,
      leadId: (search.leadId as string) || undefined,
      mrp: (search.mrp as string) || undefined,
      rate: (search.rate as string) || undefined,
      value: (search.value as string) || undefined,
      dealValue: (search.dealValue as string) || undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Create New Quotation — Service360" },
      {
        name: "description",
        content: "Draft commercial price quote with line items, tax and terms.",
      },
    ],
  }),
  component: NewQuotationPage,
});
