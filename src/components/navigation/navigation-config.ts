import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  BadgeCheck,
  Banknote,
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Database,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Gift,
  History,
  Home,
  LayoutDashboard,
  LifeBuoy,
  Map,
  Menu,
  MessageSquareWarning,
  Package,
  PackageCheck,
  PhoneCall,
  Receipt,
  ReceiptText,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Target,
  TrendingUp,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  Warehouse,
  Wrench,
} from "lucide-react";
import type { PermissionKey } from "@/lib/permissions";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  permission?: PermissionKey;
  /** If set, item is visible when the user holds at least one of these permissions. */
  anyPermissions?: PermissionKey[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export interface MobileBottomTab {
  id: "home" | "sales" | "service" | "stock" | "more";
  label: string;
  icon: LucideIcon;
  url?: string;
  permission?: PermissionKey;
  matchPrefixes?: string[];
}

export interface QuickCreateAction {
  id: string;
  label: string;
  description: string;
  url: string;
  icon: LucideIcon;
  permission?: PermissionKey;
  accentClass: string;
}

/**
 * Complete ERP navigation sections shared across Desktop sidebar,
 * Tablet sidebar, and Mobile/Tablet-Portrait navigation drawer.
 */
export const ERP_NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, permission: "dashboard:view" },
      { title: "Summary", url: "/summary", icon: TrendingUp, permission: "summary:view" },
    ],
  },
  {
    label: "Sales & CRM",
    items: [
      { title: "Leads", url: "/leads", icon: TrendingUp, permission: "leads:view" },
      { title: "Customers", url: "/customers", icon: Users, permission: "customers:view" },
      { title: "Sales", url: "/sales", icon: BarChart3, permission: "sales:view" },
      { title: "Quotations", url: "/quotations", icon: FileText, permission: "quotations:view" },
      { title: "Billing", url: "/billing", icon: Receipt, permission: "billing:view" },
      { title: "Credit Notes", url: "/credit-notes", icon: ReceiptText, permission: "billing:view" },
      { title: "Referrals", url: "/referrals", icon: Gift, permission: "referrals:view" },
      {
        title: "Follow ups",
        url: "/follow-ups",
        icon: PhoneCall,
        permission: "leads:edit",
        anyPermissions: ["leads:view", "leads:edit"],
      },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Inventory", url: "/inventory", icon: Package, permission: "inventory:view" },
      {
        title: "Service Calls",
        url: "/services",
        icon: PhoneCall,
        permission: "services:view",
        anyPermissions: ["services:view", "services:create", "services:edit", "services:approve", "services:close"],
      },
      { title: "Service List", url: "/service-list", icon: ClipboardList, permission: "services:view" },
      { title: "Service Parts Tracker", url: "/service-parts-tracker", icon: Wrench, permission: "services:view" },
      { title: "Calendar", url: "/calendar", icon: CalendarDays, permission: "services:assign" },
      { title: "Route Planning", url: "/route-planning", icon: Map, permission: "services:assign" },
    ],
  },
  {
    label: "Contracts",
    items: [
      { title: "AMC", url: "/amc", icon: ShieldCheck, permission: "amc:view" },
      { title: "Warranty", url: "/warranty", icon: BadgeCheck, permission: "warranty:view" },
      { title: "Complaints", url: "/complaints", icon: MessageSquareWarning, permission: "complaints:view" },
      {
        title: "Remarks",
        url: "/remarks",
        icon: RotateCcw,
        permission: "remarks:view",
        anyPermissions: ["remarks:view", "complaints:view"],
      },
    ],
  },
  {
    label: "Finance",
    items: [
      { title: "Payments", url: "/payments", icon: CreditCard, permission: "payments:view" },
      { title: "Due Payments", url: "/due-payments", icon: AlertCircle, permission: "payments:view" },
      { title: "EMI", url: "/emi", icon: Banknote, permission: "payments:view" },
      { title: "Expenses", url: "/expenses", icon: Wallet, permission: "expenses:view" },
      { title: "Purchase", url: "/purchase", icon: ShoppingCart, permission: "purchase:view" },
      { title: "Suppliers", url: "/suppliers", icon: Warehouse, permission: "purchase:view" },
      { title: "Request Order", url: "/request-order", icon: FileCheck, permission: "purchase:view" },
      { title: "GST Filing", url: "/gst-filing", icon: FileSpreadsheet, permission: "reports:view" },
    ],
  },
  {
    label: "Admin",
    items: [
      {
        title: "Staff List",
        url: "/staff-list",
        icon: Users,
        permission: "staff:view",
        anyPermissions: ["staff:view", "staff:create", "staff:edit", "staff:change_password"],
      },
      {
        title: "Staff Spare Parts Handling",
        url: "/staff-spares",
        icon: PackageCheck,
        permission: "staff_spares:manage",
      },
      { title: "Users & Roles", url: "/users", icon: UserCog, permission: "users:view" },
      { title: "Masters", url: "/masters", icon: Database, permission: "masters:view" },
      { title: "Reports", url: "/reports", icon: BarChart3, permission: "reports:view" },
      { title: "Staff Performance", url: "/performance", icon: Target, permission: "staff:view" },
      { title: "Audit Trail", url: "/audit", icon: History, permission: "audit:view" },
      { title: "Data Migration", url: "/migration", icon: Database, permission: "settings:manage" },
      { title: "Settings", url: "/settings", icon: Settings, permission: "settings:manage" },
      { title: "Support Us", url: "/support", icon: LifeBuoy },
    ],
  },
];

/**
 * Fixed 5-tab mobile bottom navigation bar configuration.
 * Does not duplicate all ERP items; "More" opens the full navigation drawer.
 */
export const MOBILE_BOTTOM_TABS: MobileBottomTab[] = [
  {
    id: "home",
    label: "Home",
    icon: Home,
    url: "/dashboard",
    matchPrefixes: ["/dashboard"],
  },
  {
    id: "sales",
    label: "Sales",
    icon: BarChart3,
    url: "/sales",
    permission: "sales:view",
    matchPrefixes: ["/sales", "/leads", "/customers", "/quotations", "/billing", "/credit-notes", "/referrals", "/follow-ups"],
  },
  {
    id: "service",
    label: "Service",
    icon: Wrench,
    url: "/services",
    permission: "services:view",
    matchPrefixes: ["/services", "/service-list", "/service-parts-tracker", "/assigned-calls", "/calendar", "/route-planning"],
  },
  {
    id: "stock",
    label: "Stock",
    icon: Package,
    url: "/inventory",
    permission: "inventory:view",
    matchPrefixes: ["/inventory", "/purchase", "/suppliers", "/request-order"],
  },
  {
    id: "more",
    label: "More",
    icon: Menu,
  },
];

/**
 * Permission-gated Quick Create actions shared between the mobile FAB
 * bottom sheet and the desktop/tablet header "+ New" dropdown.
 */
export const QUICK_CREATE_ACTIONS: QuickCreateAction[] = [
  {
    id: "customer",
    label: "Customer",
    description: "Register new customer",
    url: "/customers/new",
    icon: UserPlus,
    permission: "customers:create",
    accentClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    id: "invoice",
    label: "Invoice",
    description: "Create sales bill",
    url: "/billing/new",
    icon: Receipt,
    permission: "billing:create",
    accentClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "service-call",
    label: "Service Call",
    description: "Schedule field visit",
    url: "/services/new",
    icon: Wrench,
    permission: "services:create",
    accentClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    id: "product",
    label: "Product",
    description: "Manage stock & items",
    url: "/inventory",
    icon: Package,
    permission: "inventory:view",
    accentClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "payment",
    label: "Payment",
    description: "Record or collect",
    url: "/payments",
    icon: CreditCard,
    permission: "payments:collect",
    accentClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    id: "follow-up",
    label: "Follow-up",
    description: "Log or schedule call",
    url: "/follow-ups",
    icon: PhoneCall,
    permission: "leads:edit",
    accentClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
];

export function isRouteActive(pathname: string, url: string): boolean {
  if (url === "/") return pathname === "/";
  return pathname === url || pathname.startsWith(`${url}/`);
}
