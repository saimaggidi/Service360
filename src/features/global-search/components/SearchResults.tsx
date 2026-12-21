import { ArrowRight, Search } from "lucide-react";
import type { GlobalSearchCategory, GlobalSearchGroup } from "../types/global-search.types";
import { SearchLoadingState } from "./SearchLoadingState";
import { SearchResultGroup } from "./SearchResultGroup";

interface SearchResultsProps {
  query: string;
  loading: boolean;
  errorMsg: string | null;
  groups: GlobalSearchGroup[];
  activeIndex: number;
  onSetActiveIndex: (idx: number) => void;
  onOpenRoute: (route: string) => void;
  onViewAllCategory: (category: GlobalSearchCategory) => void;
}

export function SearchResults({
  query,
  loading,
  errorMsg,
  groups,
  activeIndex,
  onSetActiveIndex,
  onOpenRoute,
  onViewAllCategory,
}: SearchResultsProps) {
  if (errorMsg) {
    return <div className="py-12 text-center text-sm text-destructive">{errorMsg}</div>;
  }

  if (loading && groups.length === 0) {
    return <SearchLoadingState />;
  }

  if (groups.length === 0) {
    return (
      <div className="py-14 text-center space-y-2">
        <Search className="mx-auto h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm font-medium">No matching results for &ldquo;{query.trim()}&rdquo;</p>
        <p className="text-xs text-muted-foreground">
          Try searching by customer name, phone number, invoice #, product code, SKU, or module name.
        </p>
      </div>
    );
  }

  let runningIndex = 0;

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const startIndex = runningIndex;
        runningIndex += group.items.length;
        return (
          <SearchResultGroup
            key={group.category}
            group={group}
            query={query}
            startIndex={startIndex}
            activeIndex={activeIndex}
            onSetActiveIndex={onSetActiveIndex}
            onOpenRoute={onOpenRoute}
            onViewAllCategory={onViewAllCategory}
          />
        );
      })}

      <div className="flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
        <span>Tip: Press Enter to view all results for &ldquo;{query.trim()}&rdquo;</span>
        <button
          type="button"
          onClick={() => onViewAllCategory("all")}
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          View all results
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
