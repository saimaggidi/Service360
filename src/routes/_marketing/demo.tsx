import { createFileRoute } from "@tanstack/react-router";
import { DemoPage } from "@/marketing";

export const Route = createFileRoute("/_marketing/demo")({
  head: () => ({
    meta: [{ title: "Free Demo — Vyavastha ERP" }],
  }),
  component: DemoPage,
});
