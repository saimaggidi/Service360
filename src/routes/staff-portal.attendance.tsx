import { createFileRoute } from "@tanstack/react-router";
import { StaffPortalAttendancePage } from "@/staff-portal/pages/StaffPortalAttendancePage";

export const Route = createFileRoute("/staff-portal/attendance")({
  head: () => ({ meta: [{ title: "Attendance & Leaves — Staff Portal" }] }),
  component: StaffPortalAttendancePage,
});
