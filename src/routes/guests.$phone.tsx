import { createFileRoute } from "@tanstack/react-router";
import { GuestProfilePage } from "@/features/guests/components/GuestProfilePage";

export const Route = createFileRoute("/guests/$phone")({
  head: ({ params }) => ({
    meta: [
      { title: `Guest Profile (${decodeURIComponent(params.phone)}) — Service360` },
      { name: "description", content: "Counter sales customer profile and history." },
    ],
  }),
  component: GuestProfilePage,
});
