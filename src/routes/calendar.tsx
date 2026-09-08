import { createFileRoute } from "@tanstack/react-router";
import { CalendarPage } from "@/features/calendar/components/CalendarPage";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Service360" },
      {
        name: "description",
        content: "Google Calendar-style unified schedule for services, meetings and AMC visits.",
      },
      { property: "og:title", content: "Calendar — Service360" },
      { property: "og:description", content: "Multi-user technician scheduling." },
    ],
  }),
  component: CalendarPage,
});
