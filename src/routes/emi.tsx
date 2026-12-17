import { createFileRoute } from "@tanstack/react-router";
import { withUnderDevelopmentNotice } from "@/components/shared/UnderDevelopmentModal";
import { EMIPage } from "@/features/finance/components/EMIPage";

export const Route = createFileRoute("/emi")({
  head: () => ({
    meta: [
      { title: "EMI & Installments — Nexus ERP" },
      {
        name: "description",
        content: "Track customer loan installations, monthly payments, interest rates, and active schedules.",
      },
    ],
  }),
  component: withUnderDevelopmentNotice(EMIPage, "EMI & Installments"),
});
