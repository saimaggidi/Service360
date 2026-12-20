import { createFileRoute } from "@tanstack/react-router";
import { GlobalUsersPage } from "@/app/modules/superadmin/users/GlobalUsersPage";

export const Route = createFileRoute("/superadmin/users")({
  component: GlobalUsersPage,
});
