import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/assigned-calls")({
  beforeLoad: () => {
    throw redirect({ to: "/services" });
  },
});
