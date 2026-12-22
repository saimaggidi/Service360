import React, { useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  Database,
  FileSpreadsheet,
  Gauge,
  HardDrive,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MoreHorizontal,
  Search,
  Settings,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { superAdminApi, superAdminAuthStorage } from "./superadmin-api";
import { SuperAdminNotificationsBell } from "./SuperAdminNotificationsSheet";

const NAV_GROUPS = [
  {
    label: "Platform Overview",
    items: [
      { label: "Dashboard", to: "/superadmin/dashboard", icon: LayoutDashboard },
      { label: "Organizations", to: "/superadmin/organizations", icon: Building2 },
      { label: "Organization Users", to: "/superadmin/users", icon: Users },
    ],
  },
  {
    label: "Security & Sessions",
    items: [
      { label: "Login Activity", to: "/superadmin/login-history", icon: LogIn },
      { label: "Logout Activity", to: "/superadmin/logout-activity", icon: LogOut },
      { label: "Activity Logs", to: "/superadmin/activity-logs", icon: Activity },
    ],
  },
  {
    label: "Insights & Reports",
    items: [
      { label: "Database Usage", to: "/superadmin/database-usage", icon: Database },
      { label: "File Storage", to: "/superadmin/file-storage", icon: HardDrive },
      { label: "Usage Analytics", to: "/superadmin/usage-analytics", icon: BarChart3 },
      { label: "Usage Limits", to: "/superadmin/usage-limits", icon: Gauge },
      { label: "Reports", to: "/superadmin/reports", icon: FileSpreadsheet },
      { label: "Notifications", to: "/superadmin/notifications", icon: Bell },
      { label: "Support & Enquiries", to: "/superadmin/support", icon: LifeBuoy },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Settings", to: "/superadmin/settings", icon: Settings },
      { label: "My Profile", to: "/superadmin/profile", icon: UserCircle },
    ],
  },
] as const;

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => [...g.items]);

const MOBILE_PRIMARY_TABS = [
  { label: "Dashboard", to: "/superadmin/dashboard", icon: LayoutDashboard },
  { label: "Orgs", to: "/superadmin/organizations", icon: Building2 },
  { label: "Users", to: "/superadmin/users", icon: Users },
  { label: "Logins", to: "/superadmin/login-history", icon: LogIn },
] as const;

export function SuperAdminLayout({
  title,
  breadcrumb,
  children,
}: {
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const saUser = superAdminAuthStorage.getUser();
  const [menuSearch, setMenuSearch] = useState("");
  const [quickSearch, setQuickSearch] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await superAdminApi.logout();
    } catch {
      // clear locally regardless
    }
    superAdminAuthStorage.clear();
    toast.success("Signed out of Super Admin");
    void router.navigate({ to: "/abhimanyu/superadmin/login" });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    void router.navigate({ to: "/superadmin/organizations", search: { q } as any });
    setQuickSearch("");
  };

  const normalizedMenuQuery = menuSearch.trim().toLowerCase();
  const initials = (saUser?.fullName || "SA")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full bg-background overflow-x-clip">
        {/* Admin-style Collapsible & Scrollable Left Sidebar */}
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
                  Super Admin Portal
                </div>
              </div>
            </div>

            <div className="relative px-1.5 pb-1 group-data-[collapsible=icon]:hidden">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/50" />
              <Input
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search menu..."
                aria-label="Search Super Admin menu"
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

          <SidebarContent className="overflow-y-auto">
            {NAV_GROUPS.map((group) => {
              const items = normalizedMenuQuery
                ? group.items.filter(
                    (i) =>
                      i.label.toLowerCase().includes(normalizedMenuQuery) ||
                      group.label.toLowerCase().includes(normalizedMenuQuery),
                  )
                : group.items;

              if (items.length === 0) return null;

              return (
                <SidebarGroup key={group.label} className="py-1">
                  <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {items.map((item) => {
                        const Icon = item.icon;
                        const active =
                          pathname === item.to || pathname.startsWith(`${item.to}/`);
                        return (
                          <SidebarMenuItem key={item.to}>
                            <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                              <Link to={item.to}>
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{item.label}</span>
                              </Link>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        );
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              );
            })}
          </SidebarContent>

          <SidebarFooter className="border-t border-sidebar-border p-2">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleLogout}
                  tooltip="Logout"
                  className="text-rose-400 hover:text-rose-300 hover:bg-rose-950/40"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        {/* Main Content Inset */}
        <SidebarInset className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:px-4">
            <SidebarTrigger className="shrink-0 hidden md:inline-flex" />

            {/* Mobile Logo */}
            <Link to="/superadmin/dashboard" className="flex items-center gap-2 md:hidden min-w-0">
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
                className="h-3.5 w-auto max-w-[105px] object-contain object-left brightness-0 dark:brightness-100"
              />
            </Link>

            {/* Quick Search */}
            <form onSubmit={handleQuickSearch} className="relative hidden max-w-md flex-1 md:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search organizations..."
                className="h-9 pl-8 bg-muted/40 border-transparent focus-visible:bg-background text-xs"
              />
            </form>

            <div className="ml-auto flex items-center gap-1.5">
              <SuperAdminNotificationsBell />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-8 w-8 rounded-full p-0 flex items-center justify-center"
                  >
                    <Avatar className="h-8 w-8 border hover:ring-2 hover:ring-primary/60 transition">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none">{saUser?.fullName || "Super Admin"}</p>
                      <p className="text-xs leading-none text-muted-foreground">{saUser?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="text-xs cursor-pointer">
                    <Link to="/superadmin/profile">My Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="text-xs cursor-pointer">
                    <Link to="/superadmin/settings">Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-destructive font-semibold text-xs cursor-pointer flex items-center gap-2"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Page Header & Breadcrumb */}
          <div className="flex flex-wrap items-end justify-between gap-2 border-b bg-background px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <span>Super Admin</span>
                <ChevronRight className="h-3 w-3" />
                <span className="truncate font-medium text-foreground">{breadcrumb || title}</span>
              </div>
              <h1 className="truncate text-lg sm:text-xl font-semibold tracking-tight mt-0.5">
                {title}
              </h1>
            </div>
          </div>

          <main className="flex-1 px-4 pt-5 sm:px-6 sm:pt-6 pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:pb-8 space-y-5 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </SidebarInset>

        {/* Mobile & Tablet Bottom Navigation Bar */}
        <nav
          aria-label="Super Admin Bottom Navigation"
          className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 pb-[env(safe-area-inset-bottom,0px)]"
        >
          <div className="mx-auto max-w-2xl grid grid-cols-5 h-16 items-center">
            {MOBILE_PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = pathname === tab.to || pathname.startsWith(`${tab.to}/`);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 h-full text-[10px] font-medium transition-colors",
                    active ? "text-primary font-semibold" : "text-muted-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}

            <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="flex flex-col items-center justify-center gap-1 h-full text-[10px] font-medium text-muted-foreground"
                >
                  <MoreHorizontal className="h-4 w-4" />
                  <span>More</span>
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl max-h-[80dvh] overflow-y-auto">
                <SheetHeader className="pb-3 border-b">
                  <SheetTitle className="text-sm font-bold text-left">
                    Super Admin Menu
                  </SheetTitle>
                </SheetHeader>
                <div className="grid grid-cols-2 gap-2 py-4">
                  {ALL_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card text-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      void handleLogout();
                    }}
                    className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 col-span-2"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>Logout</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </div>
    </SidebarProvider>
  );
}
