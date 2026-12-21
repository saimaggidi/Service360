import { cn } from "@/lib/utils";
import type { CategoryFilterDef } from "../services/global-search.service";
import type { GlobalSearchCategory } from "../types/global-search.types";

interface SearchCategoryFiltersProps {
  tabs: CategoryFilterDef[];
  activeCategory: GlobalSearchCategory;
  hasQuery: boolean;
  counts: Partial<Record<GlobalSearchCategory, number>>;
  onSelect: (category: GlobalSearchCategory) => void;
}

export function SearchCategoryFilters({
  tabs,
  activeCategory,
  hasQuery,
  counts,
  onSelect,
}: SearchCategoryFiltersProps) {
  const visibleTabs = hasQuery
    ? tabs.filter((t) => t.id === "all" || t.id === activeCategory || (counts[t.id] ?? 0) > 0)
    : tabs;

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto border-b bg-muted/20 px-3 py-2 sm:px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      {visibleTabs.map((tab) => {
        const active = activeCategory === tab.id;
        const count = counts[tab.id];
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelect(tab.id)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition flex items-center gap-1.5",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-background text-muted-foreground border hover:bg-muted hover:text-foreground",
            )}
          >
            <span>{tab.label}</span>
            {hasQuery && typeof count === "number" && (count > 0 || tab.id !== "all") && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0 text-[10px] font-semibold",
                  active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
