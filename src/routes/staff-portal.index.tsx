import { createFileRoute } from "@tanstack/react-router";
import { StaffPortalHomePage } from "@/staff-portal/pages/StaffPortalHomePage";

export const Route = createFileRoute("/staff-portal/")({
  head: () => ({ meta: [{ title: "Staff Portal — Vyavastha" }] }),
  component: StaffPortalHomePage,
});
