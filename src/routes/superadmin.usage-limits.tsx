import { createFileRoute } from "@tanstack/react-router";
import { UsageLimitsPage } from "@/app/modules/superadmin/usage/UsageLimitsPage";

export const Route = createFileRoute("/superadmin/usage-limits")({
  component: UsageLimitsPage,
});
