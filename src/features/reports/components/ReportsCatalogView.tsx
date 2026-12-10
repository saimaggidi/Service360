import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type {
  ReportCatalogItemDto,
  ReportCategoryKey,
  ReportKey,
} from "@/types/reports.types";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  Clock,
  Coins,
  Pin,
  Search,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";

interface ReportsCatalogViewProps {
  catalog: ReportCatalogItemDto[];
  pinnedKeys: ReportKey[];
  onOpenReport: (key: ReportKey) => void;
  onTogglePin: (key: ReportKey) => void;
}

const CATEGORY_TABS: Array<{ key: "all" | ReportCategoryKey; label: string }> = [
  { key: "all", label: "All Reports" },
  { key: "sales", label: "Sales & CRM" },
  { key: "finance", label: "Finance & GST" },
  { key: "customers", label: "Customers & Assets" },
  { key: "service", label: "Service, AMC & Warranty" },
  { key: "inventory", label: "Inventory & Procurement" },
  { key: "staff", label: "Staff & Attendance" },
];

function getCategoryMeta(category: ReportCategoryKey) {
  switch (category) {
    case "sales":
      return { icon: TrendingUp, badgeClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400" };
    case "finance":
      return { icon: Coins, badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" };
    case "customers":
      return { icon: Users, badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400" };
    case "service":
      return { icon: Wrench, badgeClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400" };
    case "inventory":
      return { icon: Boxes, badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400" };
    case "staff":
      return { icon: Clock, badgeClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" };
  }
}

/**
 * Zoho-style searchable Reports Catalog grouped by ERP domain with Pinned Favorites.
 */
export function ReportsCatalogView({
  catalog,
  pinnedKeys,
  onOpenReport,
  onTogglePin,
}: ReportsCatalogViewProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | ReportCategoryKey>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [catalog, activeCategory, query]);

  const pinnedItems = useMemo(
    () =>
      pinnedKeys
        .map((k) => catalog.find((c) => c.key === k))
        .filter((c): c is ReportCatalogItemDto => Boolean(c)),
    [catalog, pinnedKeys],
  );

  const grouped = useMemo(() => {
    const groups = new Map<string, { category: ReportCategoryKey; label: string; items: ReportCatalogItemDto[] }>();
    for (const item of filtered) {
      const existing = groups.get(item.category) ?? {
        category: item.category,
        label: item.categoryLabel,
        items: [],
      };
      existing.items.push(item);
      groups.set(item.category, existing);
    }
    return Array.from(groups.values());
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-[var(--shadow-elegant)] md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reports by name, module, or metric…"
            className="h-9 bg-background pl-9 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const active = activeCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCategory(tab.key)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {pinnedItems.length > 0 && !query.trim() && activeCategory === "all" && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Pin className="h-3.5 w-3.5 text-primary" />
            Pinned Reports
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pinnedItems.map((item) => {
              const meta = getCategoryMeta(item.category);
              const Icon = meta.icon;
              return (
                <Card
                  key={`pin-${item.key}`}
                  onClick={() => onOpenReport(item.key)}
                  className="group cursor-pointer border-primary/25 bg-primary/[0.02] transition-all hover:border-primary/50 hover:shadow-md"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className={cn("rounded-lg p-2", meta.badgeClass)}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePin(item.key);
                        }}
                        aria-label={`Unpin ${item.title}`}
                        className="rounded-md p-1 text-primary hover:bg-primary/10"
                      >
                        <Pin className="h-3.5 w-3.5 fill-current" />
                      </button>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {grouped.length === 0 ? (
        <Card className="border-border/70">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <BarChart3 className="mb-2 h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">No matching reports</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different keyword or switch back to All Reports.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => {
            const meta = getCategoryMeta(group.category);
            const Icon = meta.icon;
            return (
              <section key={group.category} className="space-y-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className={cn("rounded-md p-1.5", meta.badgeClass)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <h2 className="text-sm font-semibold text-foreground">{group.label}</h2>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {group.items.length}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item) => {
                    const isPinned = pinnedKeys.includes(item.key);
                    return (
                      <Card
                        key={item.key}
                        onClick={() => onOpenReport(item.key)}
                        className="group cursor-pointer border-border/70 transition-all hover:border-primary/40 hover:shadow-md"
                      >
                        <CardContent className="flex h-full flex-col justify-between p-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold text-foreground group-hover:text-primary">
                                {item.title}
                              </h3>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTogglePin(item.key);
                                }}
                                aria-label={isPinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                                className={cn(
                                  "rounded-md p-1 transition-colors",
                                  isPinned
                                    ? "text-primary hover:bg-primary/10"
                                    : "text-muted-foreground/60 hover:bg-muted hover:text-foreground",
                                )}
                              >
                                <Pin className={cn("h-3.5 w-3.5", isPinned && "fill-current")} />
                              </button>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                              {item.description}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-2.5 text-[11px] text-muted-foreground">
                            <span>
                              {item.supportsDateRange ? "Date Range" : "Live Snapshot"}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-primary">
                              Run Report
                              <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
