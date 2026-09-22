import { createFileRoute } from "@tanstack/react-router";
import { AddStaffPage } from "@/features/staff/components/AddStaffPage";

export const Route = createFileRoute("/staff-list_/new")({
  head: () => ({
    meta: [
      { title: "Add New Staff Member — Service360" },
      {
        name: "description",
        content: "Create a new staff profile with role, zone, compensation, shift roster, skills, and identity documents.",
      },
    ],
  }),
  component: AddStaffPage,
});
