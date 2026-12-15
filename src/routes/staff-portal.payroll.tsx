import { createFileRoute } from "@tanstack/react-router";
import { StaffPortalPayrollPage } from "@/staff-portal/pages/StaffPortalPayrollPage";

export const Route = createFileRoute("/staff-portal/payroll")({
  head: () => ({ meta: [{ title: "Payroll & Allowances — Staff Portal" }] }),
  component: StaffPortalPayrollPage,
});
