import { createFileRoute } from "@tanstack/react-router";
import { SupportUsPage } from "@/features/support/components/SupportUsPage";

export const Route = createFileRoute("/staff-portal/support")({
  component: () => <SupportUsPage portal="staff" />,
});
