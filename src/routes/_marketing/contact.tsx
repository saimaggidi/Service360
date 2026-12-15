import { createFileRoute } from "@tanstack/react-router";
import { ContactPage } from "@/marketing";

export const Route = createFileRoute("/_marketing/contact")({
  head: () => ({
    meta: [{ title: "Contact Us — Vyavastha ERP" }],
  }),
  component: ContactPage,
});
