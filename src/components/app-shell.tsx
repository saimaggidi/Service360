import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import {
  Search,
  Moon,
  Sun,
  LogOut,
  MonitorOff,
  Keyboard,
  ChevronDown,
  ChevronRight,
  X,
  ArrowLeftRight,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { authService } from "@/features/auth";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenuBadge,
  SidebarMenuItem,
  SidebarMenu,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getActiveUser, hasPermission, isAdministrator, type PermissionKey } from "@/lib/permissions";
import { canAccessRoute } from "@/lib/route-permissions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ERP_NAV_SECTIONS, isRouteActive } from "@/components/navigation/navigation-config";
import { useNavBadges, type NavBadgeMap } from "@/components/navigation/useNavBadges";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import {
  DesktopQuickCreateDropdown,
  MobileQuickCreateFab,
} from "@/components/navigation/QuickCreateMenu";
import { PwaInstallButton } from "@/components/pwa-install-button";
import { AdminNotificationsBell } from "@/components/navigation/AdminNotificationsSheet";
import {
  KeyboardShortcutsDrawer,
  useErpKeyboardShortcuts,
} from "@/components/navigation/KeyboardShortcutsDrawer";
import { GlobalSearchOverlay } from "@/features/global-search/components/GlobalSearchOverlay";
import { recordVisitedPage } from "@/features/global-search/utils/search-navigation";

const COLLAPSED_GROUPS_KEY = "service360_nav_collapsed_groups";

function loadCollapsedGroups(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function AppSidebar({ badges }: { badges: NavBadgeMap }) {
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { state, usesDrawer, setOpenMobile } = useSidebar();
  const [currentUser, setCurrentUser] = useState(() => getActiveUser());
  const hasDualPortal = currentUser.portalAccess === "both";
  const [menuSearch, setMenuSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() =>
    loadCollapsedGroups(),
  );

  useEffect(() => {
    const handleUpdate = () => {
      setCurrentUser(getActiveUser());
    };
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("rbac-user-changed", handleUpdate);
    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("rbac-user-changed", handleUpdate);
    };
  }, []);

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [label]: !prev[label] };
      try {
        localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const normalizedQuery = menuSearch.trim().toLowerCase();
  const isIconRail = state === "collapsed" && !usesDrawer;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border gap-2">
        <div className="flex items-center gap-2.5 px-2 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <div className="grid h-9 w-9 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8 shrink-0 place-items-center rounded-md bg-white p-1.5 shadow-xs">
            <img
              src="/brand/vyavast-icon.png"
              alt="VYAVAST"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 flex flex-col justify-center group-data-[collapsible=icon]:hidden">
            <img
              src="/brand/vyavast-wordmark-white.png"
              alt="VYAVAST"
              className="h-4 w-auto max-w-[136px] object-contain object-left"
            />
            <div className="text-[11px] text-sidebar-foreground/60 truncate mt-1">
              {currentUser.role} Context
            </div>
          </div>
        </div>

        <div className="relative px-1.5 pb-1 group-data-[collapsible=icon]:hidden">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/50" />
          <Input
            id="nav-menu-search"
            name="nav-menu-search"
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder="Search menu..."
            aria-label="Search navigation menu"
            className="h-8 pl-8 pr-7 text-xs bg-sidebar-accent/40 border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/50 focus-visible:ring-sidebar-ring"
          />
          {menuSearch && (
            <button
              type="button"
              onClick={() => setMenuSearch("")}
              aria-label="Clear menu search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/60 hover:text-sidebar-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {ERP_NAV_SECTIONS.map((section) => {
          const permittedItems = section.items.filter((item) => {
            if (item.anyPermissions && item.anyPermissions.length > 0) {
              return item.anyPermissions.some((p) => hasPermission(p));
            }
            if (!item.permission) return true;
            return hasPermission(item.permission as PermissionKey);
          });

          const visibleItems = normalizedQuery
            ? permittedItems.filter(
                (item) =>
                  item.title.toLowerCase().includes(normalizedQuery) ||
                  section.label.toLowerCase().includes(normalizedQuery),
              )
            : permittedItems;

          if (visibleItems.length === 0) return null;

          const hasActiveItem = visibleItems.some((item) => isRouteActive(path, item.url));
          const isCollapsed =
            !normalizedQuery &&
            !hasActiveItem &&
            !isIconRail &&
            Boolean(collapsedGroups[section.label]);

          return (
            <SidebarGroup key={section.label} className="py-1">
              <SidebarGroupLabel asChild>
                <button
                  type="button"
                  onClick={() => toggleGroup(section.label)}
                  className="flex w-full items-center justify-between text-left hover:text-sidebar-foreground transition-colors cursor-pointer"
                  aria-expanded={!isCollapsed}
                >
                  <span>{section.label}</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                  )}
                </button>
              </SidebarGroupLabel>
              {!isCollapsed && (
                <SidebarGroupContent>
                  <SidebarMenu>
                    {visibleItems.map((item) => {
                      const active = isRouteActive(path, item.url);
                      const badgeCount = badges[item.url] ?? 0;
                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            isActive={active}
                            tooltip={item.title}
                            className={cn(usesDrawer && "min-h-10")}
                          >
                            <Link
                              to={item.url}
                              onClick={() => {
                                if (usesDrawer) setOpenMobile(false);
                              }}
                            >
                              <item.icon />
                              <span>{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                          {badgeCount > 0 && (
                            <SidebarMenuBadge className="bg-destructive/90 text-destructive-foreground rounded-full px-1.5 text-[10px] font-bold">
                              {badgeCount > 99 ? "99+" : badgeCount}
                            </SidebarMenuBadge>
                          )}
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              )}
            </SidebarGroup>
          );
        })}
        {normalizedQuery &&
          ERP_NAV_SECTIONS.every(
            (section) =>
              section.items.filter(
                (item) =>
                  (item.anyPermissions && item.anyPermissions.length > 0
                    ? item.anyPermissions.some((p) => hasPermission(p))
                    : !item.permission || hasPermission(item.permission as PermissionKey)) &&
                  (item.title.toLowerCase().includes(normalizedQuery) ||
                    section.label.toLowerCase().includes(normalizedQuery)),
              ).length === 0,
          ) && (
            <div className="px-4 py-6 text-center text-xs text-sidebar-foreground/60">
              No menu items match &ldquo;{menuSearch}&rdquo;
            </div>
          )}
      </SidebarContent>
      {hasDualPortal && (
        <SidebarFooter className="border-t border-sidebar-border/80 p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Switch Portal"
                onClick={() => {
                  if (usesDrawer) setOpenMobile(false);
                  void router.navigate({ to: "/portal-select" as never });
                }}
                className="cursor-pointer font-semibold text-amber-300 hover:bg-amber-500/15 hover:text-amber-200"
              >
                <ArrowLeftRight className="h-4 w-4 shrink-0" />
                <span>Switch Portal</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

const THEME_STORAGE_KEY = "service360_theme";

function ThemeToggle() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark") return true;
      if (saved === "light") return false;
    } catch {
      // Ignore storage access errors
    }
    return document.documentElement.classList.contains("dark");
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // Ignore storage access errors
    }
  }, [dark]);

  useEffect(() => {
    const handleToggleTheme = () => setDark((d) => !d);
    window.addEventListener("vyavast-toggle-theme", handleToggleTheme);
    return () => window.removeEventListener("vyavast-toggle-theme", handleToggleTheme);
  }, []);

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setDark((d) => !d)}
      className="h-10 w-10 md:h-9 md:w-9 cursor-pointer"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const router = useRouter();
  const currentPathname = useRouterState({ select: (s) => s.location.pathname });
  const currentSearch = useRouterState({ select: (s) => s.location.searchStr || "" });
  const [currentUser, setCurrentUser] = useState(() => getActiveUser());
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [activeSessionCount, setActiveSessionCount] = useState<number | null>(null);

  useEffect(() => {
    const openSearch = () => setGlobalSearchOpen(true);
    window.addEventListener("vyavast-open-global-search", openSearch);
    return () => window.removeEventListener("vyavast-open-global-search", openSearch);
  }, []);

  useEffect(() => {
    if (!isAuthChecking && currentPathname) {
      recordVisitedPage(currentPathname);
    }
  }, [isAuthChecking, currentPathname]);

  const handleToggleGuide = useCallback(() => {
    setShortcutsOpen((prev) => !prev);
  }, []);

  const handleToggleTheme = useCallback(() => {
    window.dispatchEvent(new Event("vyavast-toggle-theme"));
  }, []);

  const { pendingPrefix } = useErpKeyboardShortcuts({
    onToggleGuide: handleToggleGuide,
    onToggleTheme: handleToggleTheme,
  });

  const badges = useNavBadges(!isAuthChecking);

  useEffect(() => {
    const isLoggedIn = authService.isAuthenticated();
    if (!isLoggedIn) {
      router.navigate({ to: "/login" });
    } else {
      setIsAuthChecking(false);
      void authService.refreshSession();
    }
  }, [router]);

  useEffect(() => {
    if (isAuthChecking) return;
    const handleFocusRefresh = () => {
      if (document.visibilityState === "visible") {
        void authService.refreshSession();
      }
    };
    window.addEventListener("focus", handleFocusRefresh);
    document.addEventListener("visibilitychange", handleFocusRefresh);
    return () => {
      window.removeEventListener("focus", handleFocusRefresh);
      document.removeEventListener("visibilitychange", handleFocusRefresh);
    };
  }, [isAuthChecking]);

  useEffect(() => {
    const handleUpdate = () => {
      setCurrentUser(getActiveUser());
    };
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("rbac-user-changed", handleUpdate);
    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("rbac-user-changed", handleUpdate);
    };
  }, []);

  if (isAuthChecking) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full bg-background overflow-x-clip">
        <AppSidebar badges={badges} />
        <SidebarInset className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:px-4">
            <SidebarTrigger className="shrink-0 hidden md:inline-flex" />
            <Link to="/dashboard" className="flex items-center gap-2 md:hidden min-w-0">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/10 p-1">
                <img
                  src="/brand/vyavast-icon.png"
                  alt="VYAVAST"
                  className="h-full w-full object-contain"
                />
              </div>
              <img
                src="/brand/vyavast-wordmark-white.png"
                alt="VYAVAST"
                className="h-3.5 w-auto max-w-[110px] object-contain object-left brightness-0 dark:brightness-100"
              />
            </Link>
            <div className="relative hidden max-w-md flex-1 md:block">
              <button
                id="global-header-search"
                type="button"
                onClick={() => setGlobalSearchOpen(true)}
                className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-transparent bg-muted/40 px-3 text-sm text-muted-foreground transition hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="h-4 w-4 shrink-0" />
                  <span className="truncate">Search customers, phone, product ID, invoices, modules…</span>
                </span>
                <kbd className="hidden lg:inline-flex shrink-0 rounded border bg-background px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                  Ctrl K
                </kbd>
              </button>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open global search"
                onClick={() => setGlobalSearchOpen(true)}
                className="md:hidden h-10 w-10 cursor-pointer"
              >
                <Search className="h-4 w-4" />
              </Button>
              <DesktopQuickCreateDropdown />
              <PwaInstallButton />
              <ThemeToggle />
              <AdminNotificationsBell
                enabled={
                  !isAuthChecking &&
                  (hasPermission("notifications:view") ||
                    hasPermission("staff:view") ||
                    hasPermission("staff:edit"))
                }
              />
              <DropdownMenu
                onOpenChange={(open) => {
                  if (open) {
                    void authService.getActiveSessionCount().then(setActiveSessionCount);
                  }
                }}
              >
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0 flex items-center justify-center">
                    <Avatar className="h-8 w-8 border hover:ring-2 hover:ring-primary/60 transition">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                        {(currentUser.firstName && currentUser.lastName
                          ? `${currentUser.firstName[0]}${currentUser.lastName[0]}`
                          : currentUser.name
                          ? currentUser.name.split(" ").map((w) => w[0]).join("").substring(0, 2)
                          : "U"
                        ).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none">{currentUser.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{currentUser.email}</p>
                      <div className="flex items-center gap-1.5 pt-1">
                        <Badge variant="outline" className="w-fit text-[9px] font-bold bg-primary/5 text-primary border-primary/20">
                          {currentUser.role}
                        </Badge>
                        {currentUser.organizationName && (
                          <Badge variant="secondary" className="w-fit text-[9px] font-medium text-slate-400 bg-slate-800/60 max-w-[130px] truncate">
                            {currentUser.organizationName}
                          </Badge>
                        )}
                      </div>
                      {(currentUser.organizationName || currentUser.organizationId) && (
                        <p className="text-[11px] text-muted-foreground pt-0.5 truncate">
                          Org:{" "}
                          {currentUser.organizationName ||
                            currentUser.branch ||
                            `${currentUser.organizationId?.slice(0, 8)}...`}
                        </p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setShortcutsOpen(true)}
                    className="text-xs font-medium cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2">
                      <Keyboard className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Keyboard Shortcuts</span>
                    </span>
                    <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                      ?
                    </kbd>
                  </DropdownMenuItem>
                  {currentUser.portalAccess === "both" && (
                    <DropdownMenuItem
                      onClick={() => {
                        void router.navigate({ to: "/portal-select" as never });
                      }}
                      className="text-xs font-semibold text-amber-700 dark:text-amber-400 cursor-pointer flex items-center gap-2"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      <span>Switch Portal</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setLogoutAllOpen(true)}
                    className="text-destructive font-medium text-xs cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2">
                      <MonitorOff className="h-3.5 w-3.5" />
                      <span>Logout for all devices</span>
                    </span>
                    {activeSessionCount !== null && (
                      <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-bold leading-none text-destructive tabular-nums">
                        {activeSessionCount}
                      </span>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      authService.logout();
                      toast.info("Logged out successfully");
                      router.navigate({ to: "/login" });
                    }}
                    className="text-destructive font-semibold text-xs cursor-pointer flex items-center gap-2"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Log Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {(title || actions) && (
            <div className="flex flex-wrap items-end justify-between gap-3 border-b bg-background px-4 py-4 sm:px-6">
              <div className="min-w-0">
                {title && (
                  <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <div className="mt-0.5 text-sm text-muted-foreground flex items-center gap-2">
                    {subtitle}
                    <Badge variant="secondary" className="ml-1 font-normal">
                      Live
                    </Badge>
                  </div>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}

          <main className="flex-1 px-4 pt-5 sm:px-6 sm:pt-6 pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:pb-8">
            {isAdministrator() || canAccessRoute(currentPathname, hasPermission, currentSearch) ? (
              children
            ) : (
              <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center shadow-sm mt-10 space-y-3">
                <div className="text-lg font-bold text-destructive">Access Restricted</div>
                <p className="text-xs text-muted-foreground">
                  Your role does not have permission to view this page. Contact your administrator if you need access.
                </p>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Back to Dashboard
                </Link>
              </div>
            )}
          </main>
        </SidebarInset>
        <MobileBottomNav badges={badges} />
        <MobileQuickCreateFab />
        <KeyboardShortcutsDrawer open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
        <GlobalSearchOverlay open={globalSearchOpen} onOpenChange={setGlobalSearchOpen} />
        <AlertDialog
          open={logoutAllOpen}
          onOpenChange={(open) => {
            if (!open && !loggingOutAll) setLogoutAllOpen(false);
          }}
        >
          <AlertDialogContent className="inset-x-auto bottom-auto left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5 sm:p-6 data-[state=closed]:slide-out-to-bottom-0 data-[state=open]:slide-in-from-bottom-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 [&>div:first-child]:hidden">
            <AlertDialogHeader className="text-center sm:text-center">
              <AlertDialogTitle>Logout for all devices?</AlertDialogTitle>
              <AlertDialogDescription>
                This will immediately sign you out from every device and browser where your account is currently logged in.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-center">
              <AlertDialogCancel disabled={loggingOutAll} className="cursor-pointer">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={loggingOutAll}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
                onClick={async (e) => {
                  e.preventDefault();
                  setLoggingOutAll(true);
                  try {
                    const result = await authService.logoutAllDevices();
                    if (result.ok) {
                      toast.success(
                        result.revokedSessions > 1
                          ? `Logged out from all ${result.revokedSessions} devices.`
                          : "Logged out from all devices.",
                      );
                    } else {
                      toast.warning(
                        "Signed out of this device, but could not revoke other devices. Please try again.",
                      );
                    }
                    setLogoutAllOpen(false);
                    void router.navigate({ to: "/login" });
                  } finally {
                    setLoggingOutAll(false);
                  }
                }}
              >
                {loggingOutAll ? "Logging out..." : "Logout All"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {pendingPrefix && (
          <div
            aria-live="polite"
            className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-50 flex items-center gap-1.5 rounded-lg border bg-popover/95 px-3 py-1.5 text-xs font-semibold text-popover-foreground shadow-lg backdrop-blur"
          >
            <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono uppercase">
              {pendingPrefix}
            </kbd>
            <span className="text-muted-foreground">
              + {pendingPrefix === "g" ? "Go to module…" : "Create new…"}
            </span>
          </div>
        )}
      </div>
    </SidebarProvider>
  );
}
