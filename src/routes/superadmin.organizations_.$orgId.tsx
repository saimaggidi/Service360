import { createFileRoute } from "@tanstack/react-router";
import { OrganizationDetailPage } from "@/app/modules/superadmin/organizations/OrganizationDetailPage";

export const Route = createFileRoute("/superadmin/organizations_/$orgId")({
  component: OrganizationDetailPage,
});
