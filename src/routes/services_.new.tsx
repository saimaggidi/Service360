import { createFileRoute } from "@tanstack/react-router";
import { NewServicePage } from "@/features/services/components/NewServicePage";

export const Route = createFileRoute("/services_/new")({
  head: () => ({
    meta: [
      { title: "Schedule Service Call — Service360" },
      { name: "description", content: "Schedule a field service call, dispatch technicians, and set SLAs." },
    ],
  }),
  component: NewServicePage,
});
