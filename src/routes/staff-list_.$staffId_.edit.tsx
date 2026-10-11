import { createFileRoute } from "@tanstack/react-router";
import { AddStaffPage } from "@/features/staff/components/AddStaffPage";

export const Route = createFileRoute("/staff-list_/$staffId_/edit")({
  loader: ({ params }) => {
    return { staffId: params.staffId };
  },
  head: ({ params }) => ({
    meta: [
      { title: `Edit Staff Member (${params.staffId}) — Service360` },
      {
        name: "description",
        content: "Update staff profile with role, roster, compensation, shift roster, skills, and identity documents.",
      },
    ],
  }),
  component: () => <AddStaffPage mode="edit" />,
});
