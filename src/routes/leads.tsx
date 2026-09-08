import { createFileRoute } from "@tanstack/react-router";
import { LeadsPage, leadService } from "@/features/leads";

export const leadRows = leadService.getLeads();

export const Route = createFileRoute("/leads")({
  head: () => ({
    meta: [
      { title: "Leads Management — Service360" },
      {
        name: "description",
        content: "Track leads, quotations shared and lead-to-customer conversion with follow-up scheduling.",
      },
      { property: "og:title", content: "Leads Management — Service360" },
      { property: "og:description", content: "Enterprise leads pipeline with follow-up tracking." },
    ],
  }),
  component: LeadsPage,
});
