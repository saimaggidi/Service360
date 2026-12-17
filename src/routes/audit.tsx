import { createFileRoute } from "@tanstack/react-router";
import { withUnderDevelopmentNotice } from "@/components/shared/UnderDevelopmentModal";
import { AuditPage } from "@/features/audit/components/AuditPage";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Audit Trail — Nexus ERP" },
      { name: "description", content: "Immutable audit trail of every create, update and delete across the ERP." },
      { property: "og:title", content: "Audit Trail — Nexus ERP" },
      { property: "og:description", content: "Complete change history with user, IP and diff." },
    ],
  }),
  component: withUnderDevelopmentNotice(AuditPage, "Audit Trails"),
});
