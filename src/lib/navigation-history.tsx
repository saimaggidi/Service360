import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import {
  getPreviousHistoryPath,
  pushHistoryPath,
  sanitizeInternalPath,
} from "./navigation-history-utils";

export { getPreviousHistoryPath, pushHistoryPath, sanitizeInternalPath };

const HISTORY_STORAGE_KEY = "service360:nav_history_v1";
const VIEW_STATE_PREFIX = "service360:view_state_v1:";

function readStoredStack(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => sanitizeInternalPath(item))
      .filter((item): item is string => Boolean(item));
  } catch {
    return [];
  }
}

function writeStoredStack(stack: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(stack));
  } catch {
    // Ignore storage quota errors
  }
}

interface NavigationHistoryContextValue {
  stack: string[];
  currentPath: string;
}

const NavigationHistoryContext = createContext<NavigationHistoryContextValue>({
  stack: [],
  currentPath: "/",
});

export function NavigationHistoryProvider({ children }: { children: ReactNode }) {
  const location = useRouterState({ select: (s) => s.location });
  const currentPath = `${location.pathname}${location.searchStr || ""}`;
  const [stack, setStack] = useState<string[]>(() => {
    const initial = readStoredStack();
    return pushHistoryPath(initial, currentPath);
  });

  useEffect(() => {
    setStack((prev) => {
      const base =
        currentPath.includes("backTo=") && prev.length > 0 && /\/new(\?|$)/.test(prev[prev.length - 1])
          ? prev.slice(0, -1)
          : prev;
      const next = pushHistoryPath(base, currentPath);
      if (next !== prev) {
        writeStoredStack(next);
      }
      return next;
    });
  }, [currentPath]);

  return (
    <NavigationHistoryContext.Provider value={{ stack, currentPath }}>
      {children}
    </NavigationHistoryContext.Provider>
  );
}

export interface BackNavigationResult {
  goBack: () => void;
  canGoBack: boolean;
  previousPath: string | null;
}

/**
 * Centralized Back navigation hook:
 * 1. Honours an explicit safe `?backTo=` / `?from=` query parameter when present.
 * 2. Uses `router.history.back()` when a valid previous in-app route exists in the session stack.
 * 3. Safely falls back to `fallbackTo` on direct URL access, new tabs, or empty history.
 */
export function useBackNavigation(fallbackTo: string): BackNavigationResult {
  const router = useRouter();
  const { stack, currentPath } = useContext(NavigationHistoryContext);
  const locationSearch = useRouterState({
    select: (s) => s.location.search as Record<string, string | undefined>,
  });

  const explicitBackTo =
    sanitizeInternalPath(locationSearch?.backTo) ??
    sanitizeInternalPath(locationSearch?.from);
  const previousPath = explicitBackTo ?? getPreviousHistoryPath(stack, currentPath);
  const hasBrowserHistory =
    typeof window !== "undefined" && window.history.length > 1;
  const canGoBack = Boolean(previousPath && (explicitBackTo || hasBrowserHistory));

  const goBack = useCallback(() => {
    if (explicitBackTo) {
      void router.navigate({ to: explicitBackTo });
      return;
    }
    if (previousPath && hasBrowserHistory) {
      router.history.back();
      return;
    }
    void router.navigate({ to: fallbackTo });
  }, [explicitBackTo, previousPath, hasBrowserHistory, router, fallbackTo]);

  return { goBack, canGoBack, previousPath };
}

/**
 * Persists lightweight UI view state (filters, search, active tab, page) in sessionStorage
 * so navigating into a child page and clicking Back restores the exact view state.
 */
export function usePersistedViewState<T>(
  storageKey: string,
  initialValue: T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const fullKey = `${VIEW_STATE_PREFIX}${storageKey}`;

  const [state, setState] = useState<T>(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const raw = window.sessionStorage.getItem(fullKey);
      if (!raw) return initialValue;
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(fullKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [fullKey, state]);

  return [state, setState];
}

/** Clears all persisted view state and navigation history (e.g. on logout). */
export function clearPersistedNavigationState(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(HISTORY_STORAGE_KEY);
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(VIEW_STATE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}
