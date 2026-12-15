import { createFileRoute } from "@tanstack/react-router";
import { IndustriesPage } from "@/marketing";

export const Route = createFileRoute("/_marketing/industries")({
  head: () => ({
    meta: [{ title: "Industries — Vyavastha ERP" }],
  }),
  component: IndustriesPage,
});
