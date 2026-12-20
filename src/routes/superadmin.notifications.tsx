import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/app/modules/superadmin/notifications/NotificationsPage";

export const Route = createFileRoute("/superadmin/notifications")({
  component: NotificationsPage,
});
