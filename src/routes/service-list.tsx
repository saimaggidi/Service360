import { createFileRoute } from "@tanstack/react-router";
import { ServiceListPage } from "@/features/services/components/ServiceListPage";

export const Route = createFileRoute("/service-list")({
  head: () => ({
    meta: [
      { title: "Service List — Service360" },
      {
        name: "description",
        content: "Comprehensive service list with status tracking, upcoming schedules, and service type breakdown.",
      },
    ],
  }),
  component: ServiceListPage,
});
