import { createFileRoute } from "@tanstack/react-router";
import { ActivityLogsPage } from "@/app/modules/superadmin/activity-logs/ActivityLogsPage";

export const Route = createFileRoute("/superadmin/activity-logs")({
  component: ActivityLogsPage,
});
