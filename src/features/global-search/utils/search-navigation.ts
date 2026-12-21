import type { useRouter } from "@tanstack/react-router";
import { ERP_NAV_SECTIONS } from "@/components/navigation/navigation-config";
import { getActiveUser } from "@/lib/permissions";
import type { RecentPageEntry } from "../types/global-search.types";

const MAX_RECENT_SEARCHES = 6;
const MAX_RECENT_PAGES = 6;

function userScopeKey(): string {
  const user = getActiveUser();
  return `${user.organizationId || "default"}_${user.userId || "anon"}`;
}

export function getRecentSearchesKey(): string {
  return `vyavastha_recent_search_${userScopeKey()}`;
}

export function getRecentPagesKey(): string {
  return `vyavastha_recent_pages_${userScopeKey()}`;
}

export function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getRecentSearchesKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(q: string): string[] {
  const trimmed = q.trim();
  if (!trimmed || typeof window === "undefined") return loadRecentSearches();
  const next = [
    trimmed,
    ...loadRecentSearches().filter((x) => x.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_RECENT_SEARCHES);
  try {
    localStorage.setItem(getRecentSearchesKey(), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function loadRecentPages(): RecentPageEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getRecentPagesKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordVisitedPage(pathname: string): void {
  if (typeof window === "undefined" || !pathname || pathname === "/search") return;
  for (const section of ERP_NAV_SECTIONS) {
    const match = section.items.find((item) => item.url === pathname);
    if (match) {
      const next: RecentPageEntry[] = [
        { title: match.title, route: match.url, section: section.label },
        ...loadRecentPages().filter((p) => p.route !== match.url),
      ].slice(0, MAX_RECENT_PAGES);
      try {
        localStorage.setItem(getRecentPagesKey(), JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return;
    }
  }
}

export function navigateToSearchRoute(
  router: ReturnType<typeof useRouter>,
  route: string,
): void {
  const url = new URL(route, window.location.origin);
  const searchParams = Object.fromEntries(url.searchParams.entries());
  router.navigate({
    to: url.pathname as never,
    ...(Object.keys(searchParams).length > 0 ? { search: searchParams as never } : {}),
  });
}
