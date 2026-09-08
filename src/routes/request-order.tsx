import { createFileRoute } from "@tanstack/react-router";
import { RequestOrderPage } from "@/features/finance/components/RequestOrderPage";

export const Route = createFileRoute("/request-order")({
  head: () => ({
    meta: [
      { title: "Request Order — Service360" },
      { name: "description", content: "Raise purchase order requests and convert them to formal purchase orders." },
    ],
  }),
  component: RequestOrderPage,
});
