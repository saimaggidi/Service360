import { createFileRoute } from "@tanstack/react-router";
import { StaffSparePartsManagePage } from "@/features/staff-spares";

export const Route = createFileRoute("/staff-spares_/$staffMemberId")({
  head: () => ({
    meta: [
      { title: "Manage Staff Spare Parts — Service360" },
    ],
  }),
  component: StaffSparePartsManagePage,
});
