import { Clock, Search } from "lucide-react";
import { getRecentSearchesKey } from "../utils/search-navigation";

interface SearchEmptyStateProps {
  recentSearches: string[];
  onSelectQuery: (q: string) => void;
  onClearRecentSearches: () => void;
}

export function SearchEmptyState({
  recentSearches,
  onSelectQuery,
  onClearRecentSearches,
}: SearchEmptyStateProps) {
  return (
    <div className="space-y-6">
      {recentSearches.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Recent Searches
            </h3>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(getRecentSearchesKey());
                onClearRecentSearches();
              }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onSelectQuery(item)}
                className="rounded-lg border bg-muted/30 px-3 py-1.5 text-xs font-medium hover:bg-muted transition"
              >
                {item}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="py-10 text-center space-y-2">
        <Search className="mx-auto h-8 w-8 text-muted-foreground/40" />
        <p className="text-sm font-medium text-foreground">Start typing to search across Service360</p>
        <p className="text-xs text-muted-foreground">
          Find customers, phone numbers, invoices, quotations, products, suppliers, service calls, or modules.
        </p>
      </div>
    </div>
  );
}
