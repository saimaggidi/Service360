import { createFileRoute } from "@tanstack/react-router";
import { GlobalSearchResultsPage } from "@/features/global-search/components/GlobalSearchResultsPage";

export const Route = createFileRoute("/search")({
  component: GlobalSearchResultsPage,
});
