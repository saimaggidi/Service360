import { createFileRoute } from "@tanstack/react-router";
import { StaffPerformancePage } from "@/features/staff/components/StaffPerformancePage";

export const Route = createFileRoute("/performance")({
  head: () => ({
    meta: [
      { title: "Staff Performance — Service360" },
      { name: "description", content: "Track monthly targets vs achievement for field service technicians, sales staff and support teams with SLA, CSAT and productivity scores." },
      { property: "og:title", content: "Staff Performance — Service360" },
      { property: "og:description", content: "Monthly target vs achievement tracking for field service and sales teams." },
    ],
  }),
  component: StaffPerformancePage,
});
