import { createFileRoute } from "@tanstack/react-router";
import { UserDetailPage } from "@/features/users/components/UserDetailPage";

export const Route = createFileRoute("/users_/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Employee Profile (${params.id}) — Service360` },
      { name: "description", content: "ERP Employee user account, accesses, attendance records, TA/DA, and service statistics." },
    ],
  }),
  component: UserDetailPage,
});
