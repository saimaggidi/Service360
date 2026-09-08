import { createFileRoute } from "@tanstack/react-router";
import { WarrantyPage } from "@/features/contracts/components/WarrantyPage";

export const Route = createFileRoute("/warranty")({
  head: () => ({
    meta: [
      { title: "Warranty — Service360" },
      {
        name: "description",
        content: "Product warranty registration, expiry tracking and claims management.",
      },
      { property: "og:title", content: "Warranty — Service360" },
      { property: "og:description", content: "Warranty lifecycle management." },
    ],
  }),
  component: WarrantyPage,
});
