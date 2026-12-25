import { createFileRoute } from "@tanstack/react-router";
import { SupportUsPage } from "@/features/support/components/SupportUsPage";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [{ title: "Support Us — Service360" }],
  }),
  component: () => <SupportUsPage portal="admin" />,
});
