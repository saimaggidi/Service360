import { createFileRoute } from "@tanstack/react-router";
import { StaffDetailPage } from "@/features/staff/components/StaffDetailPage";

export const Route = createFileRoute("/staff-list_/$staffId")({
  loader: ({ params }) => {
    return { staffId: params.staffId };
  },
  head: ({ params }) => {
    return { meta: [
      { title: `Staff Profile (${params.staffId}) — Nexus ERP` },
    ]};
  },
  component: StaffDetailPage,
});
