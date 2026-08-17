import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  UserRound,
  TrendingUp,
  FileText,
  Receipt,
  Package,
  Wrench,
  PhoneCall,
  CalendarDays,
  Map,
  ShieldCheck,
  BadgeCheck,
  MessageSquareWarning,
  CreditCard,
  Banknote,
  Wallet,
  ShoppingCart,
  HardHat,
  UserCog,
  BarChart3,
  History,
  Settings,
  Search,
  Bell,
  Plus,
  Moon,
  Sun,
  Database,
  ClipboardList,
  FileCheck,
  AlertCircle,
  Warehouse,
  Gift,
  Target,
  ReceiptText,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenuItem,
  SidebarMenu,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Check } from "lucide-react";
import { getActiveUser, setActiveUser, hasPermission, PermissionKey } from "@/lib/permissions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  url: string;
  icon: any;
  permission?: PermissionKey;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const nav: NavSection[] = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", url: "/", icon: LayoutDashboard },
      { title: "Summary", url: "/summary", icon: TrendingUp }
    ],
  },
  {
    label: "Sales & CRM",
    items: [
      { title: "Leads", url: "/leads", icon: TrendingUp, permission: "view_leads" },
      { title: "Customers", url: "/customers", icon: Users, permission: "view_leads" },
      { title: "Sales", url: "/sales", icon: BarChart3, permission: "view_leads" },
      { title: "Quotations", url: "/quotations", icon: FileText, permission: "view_leads" },
      { title: "Billing", url: "/billing", icon: Receipt, permission: "generate_invoices" },
      { title: "Credit Notes", url: "/credit-notes", icon: ReceiptText, permission: "generate_invoices" },
      { title: "Referrals", url: "/referrals", icon: Gift, permission: "view_leads" },
      { title: "Follow ups", url: "/follow-ups", icon: PhoneCall, permission: "view_leads" },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Inventory", url: "/inventory", icon: Package, permission: "view_stock" },
      { title: "Service Calls", url: "/services", icon: PhoneCall, permission: "view_stock" },
      { title: "Service List", url: "/service-list", icon: ClipboardList, permission: "view_stock" },
      { title: "Service Parts Tracker", url: "/service-parts-tracker", icon: Wrench, permission: "view_stock" },
      { title: "Calendar", url: "/calendar", icon: CalendarDays, permission: "dispatch_techs" },
      { title: "Route Planning", url: "/route-planning", icon: Map, permission: "dispatch_techs" },
    ],
  },
  {
    label: "Contracts",
    items: [
      { title: "AMC", url: "/amc", icon: ShieldCheck, permission: "view_leads" },
      { title: "Warranty", url: "/warranty", icon: BadgeCheck, permission: "view_leads" },
      { title: "Complaints", url: "/complaints", icon: MessageSquareWarning, permission: "view_leads" },
    ],
  },
  {
    label: "Finance",
    items: [
      { title: "Payments", url: "/payments", icon: CreditCard, permission: "view_ledger" },
      { title: "Due Payments", url: "/due-payments", icon: AlertCircle, permission: "view_ledger" },
      { title: "EMI", url: "/emi", icon: Banknote, permission: "view_ledger" },
      { title: "Expenses", url: "/expenses", icon: Wallet, permission: "approve_expenses" },
      { title: "Purchase", url: "/purchase", icon: ShoppingCart, permission: "view_stock" },
      { title: "Suppliers", url: "/suppliers", icon: Warehouse, permission: "view_stock" },
      { title: "Request Order", url: "/request-order", icon: FileCheck, permission: "view_stock" },
    ],
  },
  {
    label: "Admin",
    items: [
      { title: "Staff List", url: "/staff-list", icon: Users, permission: "manage_users" },
      { title: "Users & Roles", url: "/users", icon: UserCog, permission: "manage_users" },
      { title: "Masters", url: "/masters", icon: Database, permission: "edit_masters" },
      { title: "Reports", url: "/reports", icon: BarChart3, permission: "view_audit_trail" },
      { title: "Staff Performance", url: "/performance", icon: Target, permission: "view_audit_trail" },
      { title: "Audit Trail", url: "/audit", icon: History, permission: "view_audit_trail" },
      { title: "Settings", url: "/settings", icon: Settings, permission: "erp_config" },
    ],
  },
];

function AppSidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [currentUser, setCurrentUser] = useState(() => getActiveUser());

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

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground font-bold">
            S
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <div className="text-sm font-semibold text-sidebar-foreground truncate">Service360</div>
            <div className="text-[11px] text-sidebar-foreground/60 truncate">
              {currentUser.role} Context
            </div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {nav.map((section) => {
          const visibleItems = section.items.filter(item => {
            if (!item.permission) return true;
            return hasPermission(item.permission as PermissionKey);
          });

          if (visibleItems.length === 0) return null;

          return (
            <SidebarGroup key={section.label}>
              <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const active = item.url === "/" ? path === "/" : path.startsWith(item.url);
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                          <Link to={item.url}>
                            <item.icon />
                            <span>{item.title}</span>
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
    </Sidebar>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setDark((d) => !d)}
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
  const [currentUser, setCurrentUser] = useState(() => getActiveUser());
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  useEffect(() => {
    const isLoggedIn = localStorage.getItem("service360_is_logged_in") === "true";
    if (!isLoggedIn) {
      router.navigate({ to: "/login" });
    } else {
      setIsAuthChecking(false);
    }
  }, [router]);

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
      <div className="flex min-h-dvh w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur sm:px-4">
            <SidebarTrigger className="shrink-0" />
            <div className="relative hidden max-w-md flex-1 md:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search customers, invoices, calls…"
                className="h-9 pl-8 bg-muted/40 border-transparent focus-visible:bg-background"
              />
            </div>
            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Plus className="h-4 w-4" />
                <span>New</span>
              </Button>
              <ThemeToggle />
              <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0 flex items-center justify-center">
                    <Avatar className="h-8 w-8 border hover:ring-2 hover:ring-primary/60 transition">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                        {currentUser.name.split(" ").map(w => w[0]).join("").substring(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none">{currentUser.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{currentUser.email}</p>
                      <Badge variant="outline" className="w-fit text-[9px] mt-1 font-bold bg-primary/5 text-primary border-primary/20">
                        {currentUser.role}
                      </Badge>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuLabel className="text-xs font-bold text-muted-foreground uppercase py-1 px-2.5">
                    Simulation Switcher
                  </DropdownMenuLabel>
                  
                  {[
                    { id: "USR-001", name: "Anand Krishnan", email: "anand.k@service360.in", role: "Administrator", branch: "BLR-Main" },
                    { id: "USR-002", name: "Rajesh Gupta", email: "rajesh.g@service360.in", role: "Branch Manager", branch: "HYD-Regional" },
                    { id: "USR-003", name: "Meera Nair", email: "meera.n@service360.in", role: "Sales Executive", branch: "BLR-Main" },
                    { id: "USR-004", name: "Vikram Malhotra", email: "vikram.m@service360.in", role: "Service Technician", branch: "CHN-Regional" },
                    { id: "USR-005", name: "Priya Sharma", email: "priya.s@service360.in", role: "Accounts", branch: "BLR-Main" },
                    { id: "USR-006", name: "Suresh Pillai", email: "suresh.p@service360.in", role: "Support Agent", branch: "HYD-Regional" }
                  ].map((u) => (
                    <DropdownMenuItem 
                      key={u.id} 
                      onClick={() => {
                        setActiveUser(u);
                        toast.success(`Switched workspace emulation context to: ${u.name} (${u.role})`);
                      }}
                      className={cn(
                        "flex flex-col items-start gap-0.5 cursor-pointer py-1.5 px-2.5",
                        currentUser.id === u.id && "bg-muted"
                      )}
                    >
                      <span className="font-semibold text-xs flex items-center justify-between w-full">
                        {u.name}
                        {currentUser.id === u.id && <Check className="h-3 w-3 text-primary" />}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{u.role} · {u.branch}</span>
                    </DropdownMenuItem>
                  ))}
                  
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => {
                      localStorage.setItem("service360_is_logged_in", "false");
                      toast.info("Logged out successfully");
                      router.navigate({ to: "/login" });
                    }}
                    className="text-destructive font-semibold text-xs cursor-pointer justify-center"
                  >
                    Log Out
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => {
                      setActiveUser({
                        id: "USR-001",
                        name: "Anand Krishnan",
                        email: "anand.k@service360.in",
                        role: "Administrator",
                        branch: "BLR-Main"
                      });
                      toast.info("Emulation context reset to default system Administrator.");
                    }}
                    className="text-muted-foreground font-medium text-[10px] cursor-pointer justify-center"
                  >
                    Reset to Administrator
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
                  <p className="mt-0.5 text-sm text-muted-foreground flex items-center gap-2">
                    {subtitle}
                    <Badge variant="secondary" className="ml-1 font-normal">
                      Live
                    </Badge>
                  </p>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}

          <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
