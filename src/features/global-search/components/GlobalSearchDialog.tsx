import { useGlobalSearch } from "../hooks/useGlobalSearch";
import { GlobalSearchInput } from "./GlobalSearchInput";
import { SearchCategoryFilters } from "./SearchCategoryFilters";
import { SearchEmptyState } from "./SearchEmptyState";
import { SearchResults } from "./SearchResults";

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({ open, onOpenChange }: GlobalSearchDialogProps) {
  const {
    query,
    setQuery,
    category,
    setCategory,
    loading,
    errorMsg,
    activeIndex,
    setActiveIndex,
    recentSearches,
    setRecentSearches,
    visibleFilterTabs,
    allGroups,
    categoryCounts,
    openDestination,
    openFullResultsPage,
  } = useGlobalSearch(open, onOpenChange);

  if (!open) return null;

  const hasQuery = Boolean(query.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-background/70 backdrop-blur-sm p-2 sm:p-4 md:pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Global ERP Search"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <GlobalSearchInput
          open={open}
          query={query}
          loading={loading}
          onQueryChange={(val) => {
            setQuery(val);
            setActiveIndex(-1);
          }}
          onClose={() => onOpenChange(false)}
        />

        {hasQuery && (
          <SearchCategoryFilters
            tabs={visibleFilterTabs}
            activeCategory={category}
            hasQuery={hasQuery}
            counts={categoryCounts}
            onSelect={(next) => {
              setCategory(next);
              setActiveIndex(-1);
            }}
          />
        )}

        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          {!hasQuery ? (
            <SearchEmptyState
              recentSearches={recentSearches}
              onSelectQuery={setQuery}
              onClearRecentSearches={() => setRecentSearches([])}
            />
          ) : (
            <SearchResults
              query={query}
              loading={loading}
              errorMsg={errorMsg}
              groups={allGroups}
              activeIndex={activeIndex}
              onSetActiveIndex={setActiveIndex}
              onOpenRoute={openDestination}
              onViewAllCategory={openFullResultsPage}
            />
          )}
        </div>

        <div className="hidden sm:flex items-center justify-between border-t bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">↑</kbd>{" "}
              <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">↓</kbd> Navigate
            </span>
            <span>
              <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">Enter</kbd>{" "}
              {activeIndex >= 0 ? "Open selected" : "View all results"}
            </span>
            <span>
              <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono">Esc</kbd> Close
            </span>
          </div>
          <span>Tenant &amp; role-scoped smart search</span>
        </div>
      </div>
    </div>
  );
}
