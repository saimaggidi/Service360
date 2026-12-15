import { createFileRoute } from "@tanstack/react-router";
import { FieldAgentPaymentsPage } from "@/staff-portal/pages/FieldAgentPaymentsPage";

export const Route = createFileRoute("/staff-portal/payments")({
  head: () => ({ meta: [{ title: "Payment Submissions — Staff Portal" }] }),
  component: FieldAgentPaymentsPage,
});
