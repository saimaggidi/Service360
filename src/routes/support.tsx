import { createFileRoute } from "@tanstack/react-router";
import { SupportUsPage } from "@/features/support/components/SupportUsPage";

export const Route = createFileRoute("/support")({
  component: () => <SupportUsPage portal="admin" />,
});
