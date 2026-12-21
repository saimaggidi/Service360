import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ERP_NAV_SECTIONS } from "@/components/navigation/navigation-config";
import { hasPermission } from "@/lib/permissions";
import {
  fetchGlobalSearch,
  GLOBAL_SEARCH_FILTER_TABS,
  searchModulesAndRoutes,
} from "../services/global-search.service";
import type {
  GlobalSearchCategory,
  GlobalSearchGroup,
  GlobalSearchItem,
  RecentPageEntry,
  SearchResultCategory,
} from "../types/global-search.types";
import {
  loadRecentPages,
  loadRecentSearches,
  navigateToSearchRoute,
  saveRecentSearch,
} from "../utils/search-navigation";

export function useGlobalSearch(open: boolean, onOpenChange: (open: boolean) => void) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GlobalSearchCategory>("all");
  const [loading, setLoading] = useState(false);
  const [apiGroups, setApiGroups] = useState<GlobalSearchGroup[]>([]);
  const [apiCounts, setApiCounts] = useState<Partial<Record<SearchResultCategory, number>>>({});
  const [apiTotal, setApiTotal] = useState(0);
  const lastAllQueryRef = useState<{ q: string }>({ q: "" })[0];
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentPages, setRecentPages] = useState<RecentPageEntry[]>([]);

  const visibleFilterTabs = useMemo(
    () => GLOBAL_SEARCH_FILTER_TABS.filter((tab) => !tab.permission || hasPermission(tab.permission)),
    [],
  );

  const popularModules = useMemo<GlobalSearchItem[]>(() => {
    const items: GlobalSearchItem[] = [];
    for (const section of ERP_NAV_SECTIONS) {
      for (const item of section.items) {
        if (item.permission && !hasPermission(item.permission)) continue;
        items.push({
          id: `popular-${item.url}`,
          category: "modules",
          title: item.title,
          subtitle: section.label,
          badge: "Module",
          actionLabel: "Open",
          route: item.url,
        });
        if (items.length >= 9) return items;
      }
    }
    return items;
  }, []);

  const moduleMatches = useMemo(() => {
    if (!query.trim()) return [];
    if (category !== "all" && category !== "modules") return [];
    return searchModulesAndRoutes(query, hasPermission);
  }, [query, category]);

  const allGroups = useMemo<GlobalSearchGroup[]>(() => {
    const groups: GlobalSearchGroup[] = [];
    if (category !== "modules") {
      groups.push(...apiGroups);
    }
    if (moduleMatches.length > 0) {
      groups.push({
        category: "modules",
        label: "Modules & Pages",
        total: moduleMatches.length,
        items: moduleMatches,
      });
    }
    return groups;
  }, [moduleMatches, apiGroups, category]);

  const categoryCounts = useMemo<Partial<Record<GlobalSearchCategory, number>>>(() => {
    const counts: Partial<Record<GlobalSearchCategory, number>> = { ...apiCounts };
    if (moduleMatches.length > 0) {
      counts.modules = moduleMatches.length;
    }
    counts.all = apiTotal + (category === "modules" ? 0 : moduleMatches.length);
    return counts;
  }, [apiCounts, apiTotal, moduleMatches.length, category]);

  const flatItems = useMemo(() => {
    if (!query.trim()) return popularModules;
    return allGroups.flatMap((g) => g.items);
  }, [query, allGroups, popularModules]);

  useEffect(() => {
    if (open) {
      setRecentSearches(loadRecentSearches());
      setRecentPages(loadRecentPages());
      setActiveIndex(-1);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed || category === "modules") {
      setApiGroups([]);
      setApiCounts({});
      setApiTotal(0);
      setLoading(false);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    const timer = setTimeout(async () => {
      try {
        const res = await fetchGlobalSearch(trimmed, category);
        if (cancelled) return;
        setApiGroups(res.groups ?? []);
        if (category === "all" || lastAllQueryRef.q !== trimmed) {
          lastAllQueryRef.q = trimmed;
          setApiCounts(res.categoryCounts ?? {});
          setApiTotal(res.total ?? 0);
        } else if (res.categoryCounts?.[category] !== undefined) {
          setApiCounts((prev) => ({
            ...prev,
            [category]: res.categoryCounts[category],
          }));
        }
        setActiveIndex(-1);
      } catch {
        if (cancelled) return;
        setApiGroups([]);
        setApiCounts({});
        setApiTotal(0);
        setErrorMsg("Unable to fetch search results right now.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, category]);

  const openDestination = useCallback(
    (route: string) => {
      if (query.trim()) {
        setRecentSearches(saveRecentSearch(query));
      }
      onOpenChange(false);
      navigateToSearchRoute(router, route);
    },
    [onOpenChange, query, router],
  );

  const openFullResultsPage = useCallback(
    (targetCategory: GlobalSearchCategory = category) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setRecentSearches(saveRecentSearch(trimmed));
      onOpenChange(false);
      const params = new URLSearchParams({ q: trimmed });
      if (targetCategory !== "all") params.set("category", targetCategory);
      navigateToSearchRoute(router, `/search?${params.toString()}`);
    },
    [category, onOpenChange, query, router],
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (flatItems.length > 0 ? (prev + 1) % flatItems.length : -1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatItems.length > 0 ? (prev <= 0 ? flatItems.length - 1 : prev - 1) : -1,
        );
        return;
      }
      if (e.key === "Enter") {
        if (activeIndex >= 0 && flatItems[activeIndex]) {
          e.preventDefault();
          openDestination(flatItems[activeIndex].route);
        } else if (query.trim()) {
          e.preventDefault();
          openFullResultsPage();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, flatItems, activeIndex, query, openDestination, openFullResultsPage, onOpenChange]);

  return {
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
    recentPages,
    visibleFilterTabs,
    popularModules,
    allGroups,
    categoryCounts,
    openDestination,
    openFullResultsPage,
  };
}
