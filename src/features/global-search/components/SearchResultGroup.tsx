import { ArrowRight } from "lucide-react";
import type { GlobalSearchCategory, GlobalSearchGroup } from "../types/global-search.types";
import { SearchResultItem } from "./SearchResultItem";

interface SearchResultGroupProps {
  group: GlobalSearchGroup;
  query: string;
  startIndex: number;
  activeIndex: number;
  onSetActiveIndex: (idx: number) => void;
  onOpenRoute: (route: string) => void;
  onViewAllCategory?: (category: GlobalSearchCategory) => void;
}

export function SearchResultGroup({
  group,
  query,
  startIndex,
  activeIndex,
  onSetActiveIndex,
  onOpenRoute,
  onViewAllCategory,
}: SearchResultGroupProps) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {group.label} ({group.total})
        </h3>
        {onViewAllCategory && group.category !== "modules" && (
          <button
            type="button"
            onClick={() => onViewAllCategory(group.category)}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View all
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>
      <div className="space-y-1.5">
        {group.items.map((item, offset) => {
          const idx = startIndex + offset;
          return (
            <SearchResultItem
              key={item.id}
              item={item}
              query={query}
              isActive={idx === activeIndex}
              onMouseEnter={() => onSetActiveIndex(idx)}
              onSelect={() => onOpenRoute(item.route)}
            />
          );
        })}
      </div>
    </section>
  );
}
