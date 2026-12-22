import { createFileRoute } from "@tanstack/react-router";
import { DatabaseUsagePage } from "@/app/modules/superadmin/usage/DatabaseUsagePage";

export const Route = createFileRoute("/superadmin/database-usage")({
  component: DatabaseUsagePage,
});
