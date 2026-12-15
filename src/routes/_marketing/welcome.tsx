import { createFileRoute } from "@tanstack/react-router";
import { MarketingHomePage } from "@/marketing";

export const Route = createFileRoute("/_marketing/welcome")({
  head: () => ({
    meta: [{ title: "Vyavastha ERP — Sales, Service & Operations Platform" }],
  }),
  component: MarketingHomePage,
});
