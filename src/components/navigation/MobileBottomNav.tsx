import { Link, useRouterState } from "@tanstack/react-router";
import { useSidebar } from "@/components/ui/sidebar";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { isRouteActive, MOBILE_BOTTOM_TABS } from "./navigation-config";
import type { NavBadgeMap } from "./useNavBadges";

interface MobileBottomNavProps {
  badges: NavBadgeMap;
}

/**
 * Fixed 5-tab mobile bottom navigation bar (Home, Sales, Service, Stock, More).
 * "More" opens the complete ERP navigation drawer without duplicating all modules.
 */
export function MobileBottomNav({ badges }: MobileBottomNavProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { openMobile, setOpenMobile } = useSidebar();

  const visibleTabs = MOBILE_BOTTOM_TABS.filter((tab) => {
    if (!tab.permission) return true;
    return hasPermission(tab.permission);
  });

  const primaryTabsMatch = visibleTabs.some(
    (tab) =>
      tab.id !== "more" &&
      tab.matchPrefixes?.some((prefix) => isRouteActive(pathname, prefix)),
  );

  const serviceBadgeCount = badges["/services"] ?? 0;

  return (
    <nav
      aria-label="Mobile and tablet bottom navigation"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur-md pb-safe-bottom shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)]"
    >
      <div
        className="mx-auto max-w-2xl grid h-16 items-stretch"
        style={{ gridTemplateColumns: `repeat(${visibleTabs.length}, minmax(0, 1fr))` }}
      >
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;

          if (tab.id === "more") {
            const isActive = openMobile || !primaryTabsMatch;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOpenMobile(true)}
                aria-label="Open full navigation menu"
                aria-expanded={openMobile}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors touch-target cursor-pointer",
                  isActive
                    ? "text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-primary"
                  />
                )}
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate leading-none">{tab.label}</span>
              </button>
            );
          }

          const isActive =
            !openMobile &&
            Boolean(tab.matchPrefixes?.some((prefix) => isRouteActive(pathname, prefix)));

          return (
            <Link
              key={tab.id}
              to={tab.url ?? "/"}
              onClick={() => setOpenMobile(false)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors touch-target",
                isActive
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-primary"
                />
              )}
              <div className="relative">
                <Icon className="h-5 w-5 shrink-0" />
                {tab.id === "service" && serviceBadgeCount > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold leading-none text-destructive-foreground">
                    {serviceBadgeCount > 99 ? "99+" : serviceBadgeCount}
                  </span>
                )}
              </div>
              <span className="truncate leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
