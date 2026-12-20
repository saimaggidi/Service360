import { createFileRoute } from "@tanstack/react-router";
import { withUnderDevelopmentNotice } from "@/components/shared/UnderDevelopmentModal";
import { RoutePlanningPage } from "@/features/route-planning/components/RoutePlanningPage";

export const Route = createFileRoute("/route-planning")({
  head: () => ({
    meta: [
      { title: "Route & Planning — Service360" },
      {
        name: "description",
        content: "Interactive customer location map with AMC, warranty, and service filters.",
      },
      { property: "og:title", content: "Route & Planning — Service360" },
      { property: "og:description", content: "Customer location intelligence & service dispatch." },
    ],
  }),
  component: withUnderDevelopmentNotice(RoutePlanningPage, "Route & Planning"),
});
