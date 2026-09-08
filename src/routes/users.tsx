import { createFileRoute } from "@tanstack/react-router";
import { UsersPage } from "@/features/users/components/UsersPage";

export const Route = createFileRoute("/users")({
  head: () => ({
    meta: [
      { title: "Users & Roles — Service360" },
      { name: "description", content: "ERP User account administration, branch allocations and role-based access control." },
      { property: "og:title", content: "Users & Roles — Service360" },
      { property: "og:description", content: "RBAC dashboard for managing employee accesses." },
    ],
  }),
  component: UsersPage,
});
