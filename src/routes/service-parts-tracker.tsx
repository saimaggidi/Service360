import { createFileRoute } from "@tanstack/react-router";
import { ServicePartsTrackerPage } from "@/features/services/components/ServicePartsTrackerPage";

export const Route = createFileRoute("/service-parts-tracker")({
  head: () => ({
    meta: [
      { title: "Service Parts Tracker — Service360" },
      {
        name: "description",
        content: "Track individual spare part sales for onboarded customers and guest counter sales.",
      },
    ],
  }),
  component: ServicePartsTrackerPage,
});
