import { createFileRoute } from "@tanstack/react-router";
import { NewAMCPage } from "@/features/contracts/components/NewAMCPage";

export const Route = createFileRoute("/amc_/new")({
  head: () => ({
    meta: [
      { title: "New AMC Contract — Service360" },
      { name: "description", content: "Create a new Annual Maintenance Contract for a customer." },
    ],
  }),
  component: NewAMCPage,
});
