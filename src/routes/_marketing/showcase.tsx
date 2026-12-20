import { createFileRoute } from "@tanstack/react-router";
import { ShowcasePage } from "@/marketing";

export const Route = createFileRoute("/_marketing/showcase")({
  head: () => ({
    meta: [{ title: "Product Showcase — Vyavastha ERP" }],
  }),
  component: ShowcasePage,
});
