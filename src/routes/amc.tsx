import { createFileRoute } from "@tanstack/react-router";
import { AmcPage } from "@/features/contracts";

export const Route = createFileRoute("/amc")({
  head: () => ({
    meta: [
      { title: "AMC Contracts — Service360" },
      {
        name: "description",
        content: "Manage annual maintenance contracts, renewal tracking and visit schedules.",
      },
    ],
  }),
  component: AmcPage,
});
