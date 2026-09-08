import { createFileRoute } from "@tanstack/react-router";
import { LeadDetailPage } from "@/features/leads";

export const Route = createFileRoute("/leads_/$id")({
  head: () => ({
    meta: [
      { title: "Lead Detail View — Service360" },
      {
        name: "description",
        content: "View lead timeline, notes, quotes, and activity history.",
      },
    ],
  }),
  component: LeadDetailRouteComponent,
});

function LeadDetailRouteComponent() {
  const { id } = Route.useParams();
  return <LeadDetailPage id={id} />;
}
