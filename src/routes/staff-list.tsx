import { createFileRoute } from "@tanstack/react-router";
import { StaffListPage } from "@/features/staff/components/StaffListPage";

export const Route = createFileRoute("/staff-list")({
  head: () => ({
    meta: [
      { title: "Staff List — Nexus ERP" },
      { name: "description", content: "Staff management, designations, roles, skill matrix, and verified ID documents." },
      { property: "og:title", content: "Staff List — Nexus ERP" },
      { property: "og:description", content: "Staff roster, live availability, designation records and verified ID documents." },
    ],
  }),
  component: StaffListPage,
});
