import { createFileRoute } from "@tanstack/react-router";
import { MastersPage } from "@/features/masters/components/MastersPage";

export const Route = createFileRoute("/masters")({
  head: () => ({
    meta: [
      { title: "Masters — Nexus ERP" },
      { name: "description", content: "Central master data configuration for all dropdowns, statuses, pricing and business rules across the ERP." },
      { property: "og:title", content: "Master Management — Nexus ERP" },
      { property: "og:description", content: "One source of truth for every dropdown across Sales, Service, Finance and Inventory." },
    ],
  }),
  component: MastersPage,
});
