import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/reports/components/ReportsPage";

export const Route = createFileRoute("/gst-filing")({
  component: () => <ReportsPage initialReportKey="gst-filing" />,
});
