import { createFileRoute } from "@tanstack/react-router";
import { RemarksPage } from "@/features/contracts/components/RemarksPage";

export const Route = createFileRoute("/remarks")({
  head: () => ({
    meta: [
      { title: "Remarks — Service360" },
      {
        name: "description",
        content: "10-day recall remarks tracking previous and current service providers.",
      },
      { property: "og:title", content: "Remarks — Service360" },
      { property: "og:description", content: "10-day post-service recall remarks." },
    ],
  }),
  component: RemarksPage,
});
