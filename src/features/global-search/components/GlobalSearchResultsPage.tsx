import { useEffect, useMemo, useState } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hasPermission } from "@/lib/permissions";
import {
  fetchGlobalSearch,
  GLOBAL_SEARCH_FILTER_TABS,
  searchModulesAndRoutes,
} from "../services/global-search.service";
import type {
  GlobalSearchCategory,
  GlobalSearchGroup,
  SearchResultCategory,
} from "../types/global-search.types";
import { navigateToSearchRoute } from "../utils/search-navigation";
import { SearchCategoryFilters } from "./SearchCategoryFilters";
import { SearchLoadingState } from "./SearchLoadingState";
import { SearchResultItem } from "./SearchResultItem";

const PAGE_SIZE = 20;

export function GlobalSearchResultsPage() {
  const router = useRouter();
  const routerSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const initialParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;

  const [query, setQuery] = useState(() => initialParams?.get("q") ?? "");
  const [submittedQuery, setSubmittedQuery] = useState(() => initialParams?.get("q") ?? "");
  const [category, setCategory] = useState<GlobalSearchCategory>(
    () => (initialParams?.get("category") as GlobalSearchCategory) || "all",
  );
  const [sort, setSort] = useState<"relevance" | "recent">(
    () => (initialParams?.get("sort") === "recent" ? "recent" : "relevance"),
  );
  const [offset, setOffset] = useState(() => {
    const raw = Number(initialParams?.get("offset") ?? 0);
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  });
  const [loading, setLoading] = useState(false);
  const [apiGroups, setApiGroups] = useState<GlobalSearchGroup[]>([]);
  const [apiCounts, setApiCounts] = useState<Partial<Record<SearchResultCategory, number>>>({});
  const [apiTotal, setApiTotal] = useState(0);
  const lastAllQueryRef = useState<{ q: string }>({ q: "" })[0];
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(routerSearchStr);
    const nextQ = params.get("q") ?? "";
    const nextCat = (params.get("category") as GlobalSearchCategory) || "all";
    const nextSort = params.get("sort") === "recent" ? "recent" : "relevance";
    const rawOffset = Number(params.get("offset") ?? 0);
    const nextOffset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
    setQuery(nextQ);
    setSubmittedQuery(nextQ);
    setCategory(nextCat);
    setSort(nextSort);
    setOffset(nextOffset);
  }, [routerSearchStr]);

  const syncUrl = (
    nextQ: string,
    nextCat: GlobalSearchCategory,
    nextSort: "relevance" | "recent",
    nextOffset: number,
  ) => {
    const search: Record<string, string> = {};
    if (nextQ.trim()) search.q = nextQ.trim();
    if (nextCat !== "all") search.category = nextCat;
    if (nextSort !== "relevance") search.sort = nextSort;
    if (nextOffset > 0) search.offset = String(nextOffset);
    router.navigate({ to: "/search" as never, search: search as never });
  };

  const visibleFilterTabs = useMemo(
    () => GLOBAL_SEARCH_FILTER_TABS.filter((tab) => !tab.permission || hasPermission(tab.permission)),
    [],
  );

  const moduleMatches = useMemo(() => {
    if (!submittedQuery.trim()) return [];
    return searchModulesAndRoutes(submittedQuery, hasPermission);
  }, [submittedQuery]);

  const allGroups = useMemo<GlobalSearchGroup[]>(() => {
    const groups: GlobalSearchGroup[] = [];
    if (category !== "modules") groups.push(...apiGroups);
    if (moduleMatches.length > 0 && (category === "modules" || (category === "all" && offset === 0))) {
      const items =
        category === "modules" ? moduleMatches.slice(offset, offset + PAGE_SIZE) : moduleMatches;
      if (items.length > 0) {
        groups.push({
          category: "modules",
          label: "Modules & Pages",
          total: moduleMatches.length,
          items,
        });
      }
    }
    return groups;
  }, [apiGroups, moduleMatches, category, offset]);

  const categoryCounts = useMemo<Partial<Record<GlobalSearchCategory, number>>>(() => {
    const counts: Partial<Record<GlobalSearchCategory, number>> = { ...apiCounts };
    if (moduleMatches.length > 0) counts.modules = moduleMatches.length;
    counts.all = apiTotal + moduleMatches.length;
    return counts;
  }, [apiCounts, apiTotal, moduleMatches.length]);

  useEffect(() => {
    const q = submittedQuery.trim();
    if (!q || category === "modules") {
      setApiGroups([]);
      setApiCounts({});
      setApiTotal(0);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    fetchGlobalSearch(q, category, { limit: PAGE_SIZE, offset, sort })
      .then((res) => {
        if (cancelled) return;
        setApiGroups(res.groups ?? []);
        if (category === "all" || lastAllQueryRef.q !== q) {
          lastAllQueryRef.q = q;
          setApiCounts(res.categoryCounts ?? {});
          setApiTotal(res.total ?? 0);
        } else if (res.categoryCounts?.[category] !== undefined) {
          setApiCounts((prev) => ({
            ...prev,
            [category]: res.categoryCounts[category],
          }));
        }
      })
      .catch(() => {
        if (cancelled) return;
        setErrorMsg("Unable to load search results.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [submittedQuery, category, offset, sort]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setOffset(0);
    setSubmittedQuery(trimmed);
    syncUrl(trimmed, category, sort, 0);
  };

  const activeTotal =
    category === "all" ? (categoryCounts.all ?? 0) : (categoryCounts[category] ?? 0);
  const hasPrev = offset > 0;
  const hasMore = offset + PAGE_SIZE < activeTotal;

  return (
    <AppShell
      title="Global Search Results"
      subtitle={
        submittedQuery
          ? `${categoryCounts.all ?? 0} results for "${submittedQuery}"`
          : "Search across all permitted ERP modules and records"
      }
      actions={
        <Button variant="outline" size="sm" onClick={() => window.history.back()}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back
        </Button>
      }
    >
      <div className="mx-auto max-w-5xl space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customers, phone numbers, invoices, products, suppliers, service calls or modules..."
              className="pl-9"
            />
          </div>
          <Select
            value={sort}
            onValueChange={(v) => {
              const nextSort = v as "relevance" | "recent";
              setSort(nextSort);
              setOffset(0);
              syncUrl(submittedQuery, category, nextSort, 0);
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Sort: Relevance</SelectItem>
              <SelectItem value="recent">Sort: Most Recent</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit">Search</Button>
        </form>

        <div className="overflow-hidden rounded-xl border bg-card">
          <SearchCategoryFilters
            tabs={visibleFilterTabs}
            activeCategory={category}
            hasQuery={Boolean(submittedQuery.trim())}
            counts={categoryCounts}
            onSelect={(next) => {
              setCategory(next);
              setOffset(0);
              syncUrl(submittedQuery, next, sort, 0);
            }}
          />

          <div className="p-4 space-y-6">
            {!submittedQuery.trim() ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Enter a keyword, ID, phone number, or module name above to search.
              </p>
            ) : errorMsg ? (
              <p className="py-12 text-center text-sm text-destructive">{errorMsg}</p>
            ) : loading && allGroups.length === 0 ? (
              <SearchLoadingState />
            ) : allGroups.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No matching records found for &ldquo;{submittedQuery}&rdquo;.
              </p>
            ) : (
              <>
                {allGroups.map((group) => (
                  <section key={group.category} className="space-y-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.label} ({group.total})
                    </h2>
                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <SearchResultItem
                          key={item.id}
                          item={item}
                          query={submittedQuery}
                          isActive={false}
                          onMouseEnter={() => undefined}
                          onSelect={() => navigateToSearchRoute(router, item.route)}
                        />
                      ))}
                    </div>
                  </section>
                ))}

                {(hasPrev || hasMore) && (
                  <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                    <span>
                      Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, activeTotal)} of{" "}
                      {activeTotal}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const nextOffset = Math.max(0, offset - PAGE_SIZE);
                          setOffset(nextOffset);
                          syncUrl(submittedQuery, category, sort, nextOffset);
                        }}
                        disabled={!hasPrev || loading}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const nextOffset = offset + PAGE_SIZE;
                          setOffset(nextOffset);
                          syncUrl(submittedQuery, category, sort, nextOffset);
                        }}
                        disabled={!hasMore || loading}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
