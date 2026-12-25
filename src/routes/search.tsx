import { createFileRoute } from "@tanstack/react-router";
import { GlobalSearchResultsPage } from "@/features/global-search/components/GlobalSearchResultsPage";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [{ title: "Search Results — Service360" }],
  }),
  component: GlobalSearchResultsPage,
});
