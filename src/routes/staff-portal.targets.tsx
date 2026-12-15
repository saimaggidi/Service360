import { createFileRoute } from "@tanstack/react-router";
import { StaffPortalTargetsPage } from "@/staff-portal/pages/StaffPortalTargetsPage";

export const Route = createFileRoute("/staff-portal/targets")({
  head: () => ({ meta: [{ title: "Performance & Targets — Staff Portal" }] }),
  component: StaffPortalTargetsPage,
});
