import { createFileRoute } from "@tanstack/react-router";
import { FollowUpsPage } from "@/features/follow-ups/components/FollowUpsPage";

export const Route = createFileRoute("/follow-ups")({
  head: () => ({
    meta: [
      { title: "Follow-ups & CRM Calls — Service360" },
      { name: "description", content: "Schedule and manage customer lead follow-ups and CRM call tasks." },
    ],
  }),
  component: FollowUpsPage,
});
