import { createFileRoute } from "@tanstack/react-router";
import { UserDetailPage } from "@/features/users/components/UserDetailPage";

export const Route = createFileRoute("/users_/$id")({
  head: ({ params }) => ({
    meta: [
      { title: "User Profile — Service360" },
      { name: "description", content: "ERP user account, role-based access, and activity." },
    ],
  }),
  component: UserDetailPage,
});
