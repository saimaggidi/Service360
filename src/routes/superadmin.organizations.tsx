import { createFileRoute } from "@tanstack/react-router";
import { OrganizationsListPage } from "@/app/modules/superadmin/organizations/OrganizationsListPage";

export const Route = createFileRoute("/superadmin/organizations")({
  component: OrganizationsListPage,
});
