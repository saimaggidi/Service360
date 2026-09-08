import { createFileRoute } from "@tanstack/react-router";
import { PublicLeadFormPage } from "@/features/leads";

export const Route = createFileRoute("/leads_/public-form")({
  head: () => ({
    meta: [
      { title: "Product Quote & Demo Request — Service360" },
      {
        name: "description",
        content: "Submit your inquiry details and get customized quotes for our water purifier lineup.",
      },
    ],
  }),
  component: PublicLeadFormPage,
});
