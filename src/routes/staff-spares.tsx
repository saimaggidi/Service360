import { createFileRoute } from "@tanstack/react-router";
import { StaffSparePartsDashboardPage } from "@/features/staff-spares";

export const Route = createFileRoute("/staff-spares")({
  head: () => ({
    meta: [
      { title: "Staff Spare Parts Handling — Service360" },
      {
        name: "description",
        content: "Centralized field staff spare parts stock, issue, return, usage, and daily movement.",
      },
    ],
  }),
  component: StaffSparePartsDashboardPage,
});
