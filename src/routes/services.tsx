import { createFileRoute } from "@tanstack/react-router";
import { ServicesPage } from "@/features/services";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Service Calls — Service360" },
      {
        name: "description",
        content: "Schedule breakdown repairs, routine AMC visits, and technician dispatch.",
      },
    ],
  }),
  component: ServicesPage,
});
