import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/app/modules/superadmin/reports/ReportsPage";

export const Route = createFileRoute("/superadmin/reports")({
  component: ReportsPage,
});
