import { createFileRoute } from "@tanstack/react-router";
import { FeaturesPage } from "@/marketing";

export const Route = createFileRoute("/_marketing/features")({
  head: () => ({
    meta: [{ title: "Features & Modules — Vyavastha ERP" }],
  }),
  component: FeaturesPage,
});
