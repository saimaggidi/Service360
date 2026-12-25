import { createFileRoute } from "@tanstack/react-router";
import { AuditPage } from "@/features/audit/components/AuditPage";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Audit Trail — Service360" },
      { name: "description", content: "Immutable audit trail of every create, update and delete across the ERP." },
      { property: "og:title", content: "Audit Trail — Service360" },
      { property: "og:description", content: "Complete change history with user, IP and diff." },
    ],
  }),
  component: AuditPage,
});
