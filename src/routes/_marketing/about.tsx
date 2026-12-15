import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/marketing";

export const Route = createFileRoute("/_marketing/about")({
  head: () => ({
    meta: [{ title: "About Vyavastha ERP" }],
  }),
  component: AboutPage,
});
