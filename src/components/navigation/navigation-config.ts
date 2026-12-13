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
  FileText,
  Gift,
  History,
  Home,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquareWarning,
  Package,
  PhoneCall,
  Receipt,
  ReceiptText,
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
      { title: "Dashboard", url: "/", icon: LayoutDashboard },
      { title: "Summary", url: "/summary", icon: TrendingUp },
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

/**
 * Fixed 5-tab mobile bottom navigation bar configuration.
 * Does not duplicate all ERP items; "More" opens the full navigation drawer.
 */
export const MOBILE_BOTTOM_TABS: MobileBottomTab[] = [
  {
    id: "home",
    label: "Home",
    icon: Home,
    url: "/",
    matchPrefixes: ["/"],
  },
  {
    id: "sales",
    label: "Sales",
    icon: BarChart3,
    url: "/sales",
    permission: "view_leads",
    matchPrefixes: ["/sales", "/leads", "/customers", "/quotations", "/billing", "/credit-notes", "/referrals", "/follow-ups"],
  },
  {
    id: "service",
    label: "Service",
    icon: Wrench,
    url: "/services",
    permission: "view_stock",
    matchPrefixes: ["/services", "/service-list", "/service-parts-tracker", "/assigned-calls", "/calendar", "/route-planning"],
  },
  {
    id: "stock",
    label: "Stock",
    icon: Package,
    url: "/inventory",
    permission: "view_stock",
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
    permission: "view_leads",
    accentClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    id: "invoice",
    label: "Invoice",
    description: "Create sales bill",
    url: "/billing/new",
    icon: Receipt,
    permission: "generate_invoices",
    accentClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "service-call",
    label: "Service Call",
    description: "Schedule field visit",
    url: "/services/new",
    icon: Wrench,
    permission: "view_stock",
    accentClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    id: "product",
    label: "Product",
    description: "Manage stock & items",
    url: "/inventory",
    icon: Package,
    permission: "view_stock",
    accentClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "payment",
    label: "Payment",
    description: "Record or collect",
    url: "/payments",
    icon: CreditCard,
    permission: "view_ledger",
    accentClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    id: "follow-up",
    label: "Follow-up",
    description: "Log or schedule call",
    url: "/follow-ups",
    icon: PhoneCall,
    permission: "view_leads",
    accentClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
];

export function isRouteActive(pathname: string, url: string): boolean {
  if (url === "/") return pathname === "/";
  return pathname === url || pathname.startsWith(`${url}/`);
}
