import type { PermissionKey } from "./permissions";

export interface RoutePermissionRule {
  /** Exact path or prefix pattern (segments starting with `$` or `:` act as wildcards). */
  pattern: string;
  /** Required permission(s) — user needs at least one. Empty array means any authenticated user. */
  permissions: PermissionKey[];
}

const PUBLIC_ROUTE_PREFIXES = [
  "/welcome",
  "/about",
  "/features",
  "/industries",
  "/showcase",
  "/demo",
  "/contact",
  "/login",
  "/register",
  "/public",
];

/**
 * Centralized mapping from every frontend route in `src/routes/` to its
 * required RBAC permission(s). Ordered from most specific to least specific.
 */
export const ROUTE_PERMISSION_RULES: RoutePermissionRule[] = [
  // Overview
  { pattern: "/dashboard", permissions: ["dashboard:view"] },
  { pattern: "/", permissions: ["dashboard:view"] },
  { pattern: "/summary", permissions: ["summary:view"] },
  { pattern: "/gst-filing", permissions: ["reports:view"] },
  { pattern: "/search", permissions: [] },
  { pattern: "/support", permissions: [] },

  // Sales & CRM
  { pattern: "/leads/new", permissions: ["leads:create"] },
  { pattern: "/leads/$id", permissions: ["leads:view"] },
  { pattern: "/leads", permissions: ["leads:view"] },
  { pattern: "/follow-ups", permissions: ["leads:edit", "leads:view"] },

  { pattern: "/customers/new", permissions: ["customers:manage", "leads:convert"] },
  { pattern: "/customers/$id/add-product", permissions: ["customers:manage"] },
  { pattern: "/customers/$id/new-service", permissions: ["services:create"] },
  { pattern: "/customers/$id/billing", permissions: ["billing:create"] },
  { pattern: "/customers/$id", permissions: ["customers:view"] },
  { pattern: "/customers", permissions: ["customers:view"] },
  { pattern: "/guests/$phone", permissions: ["customers:view", "services:view"] },

  { pattern: "/quotations/new", permissions: ["quotations:create"] },
  { pattern: "/quotations/$id", permissions: ["quotations:view"] },
  { pattern: "/quotations", permissions: ["quotations:view"] },

  { pattern: "/sales/new", permissions: ["sales:create"] },
  { pattern: "/sales", permissions: ["sales:view"] },

  { pattern: "/referrals/$id", permissions: ["referrals:view"] },
  { pattern: "/referrals", permissions: ["referrals:view"] },

  // Operations
  { pattern: "/inventory", permissions: ["inventory:view"] },
  { pattern: "/services/new", permissions: ["services:create"] },
  { pattern: "/services", permissions: ["services:view"] },
  { pattern: "/service-list", permissions: ["services:view"] },
  { pattern: "/service-parts-tracker", permissions: ["services:view"] },
  { pattern: "/assigned-calls", permissions: ["services:close", "services:view"] },
  { pattern: "/calendar", permissions: ["services:assign"] },
  { pattern: "/route-planning", permissions: ["services:assign"] },

  // Contracts
  { pattern: "/amc/new", permissions: ["amc:manage"] },
  { pattern: "/amc", permissions: ["amc:view"] },
  { pattern: "/warranty", permissions: ["warranty:view"] },
  { pattern: "/complaints", permissions: ["complaints:view"] },

  // Finance
  { pattern: "/billing/new", permissions: ["billing:create"] },
  { pattern: "/billing/$id/return", permissions: ["billing:create"] },
  { pattern: "/billing/$id", permissions: ["billing:view"] },
  { pattern: "/billing", permissions: ["billing:view"] },
  { pattern: "/credit-notes", permissions: ["billing:view"] },

  { pattern: "/payments", permissions: ["payments:view"] },
  { pattern: "/due-payments", permissions: ["payments:view"] },
  { pattern: "/emi", permissions: ["payments:view"] },

  { pattern: "/expenses", permissions: ["expenses:view"] },

  { pattern: "/purchase/new", permissions: ["purchase:manage"] },
  { pattern: "/purchase/draft", permissions: ["purchase:manage"] },
  { pattern: "/purchase/$id", permissions: ["purchase:view"] },
  { pattern: "/purchase", permissions: ["purchase:view"] },
  { pattern: "/suppliers/$id", permissions: ["purchase:view"] },
  { pattern: "/suppliers", permissions: ["purchase:view"] },
  { pattern: "/request-order", permissions: ["purchase:view"] },

  // Admin
  { pattern: "/staff-list/new", permissions: ["staff:manage"] },
  { pattern: "/staff-list/$staffId/edit", permissions: ["staff:manage"] },
  { pattern: "/staff-list/$staffId", permissions: ["staff:view"] },
  { pattern: "/staff-list", permissions: ["staff:view"] },
  { pattern: "/performance", permissions: ["staff:view"] },

  { pattern: "/users/$id", permissions: ["users:view"] },
  { pattern: "/users", permissions: ["users:view"] },

  { pattern: "/masters", permissions: ["masters:view"] },
  { pattern: "/reports", permissions: ["reports:view"] },
  { pattern: "/audit", permissions: ["audit:view"] },
  { pattern: "/settings", permissions: ["settings:manage"] },
];

export function normalizePathname(pathname: string): string {
  const clean = pathname.split("?")[0].split("#")[0];
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean || "/";
}

export function isPublicRoute(pathname: string): boolean {
  const path = normalizePathname(pathname);
  return PUBLIC_ROUTE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function matchPattern(pattern: string, path: string): boolean {
  if (pattern === path) return true;
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = path.split("/").filter(Boolean);
  if (patternParts.length !== pathParts.length) return false;

  return patternParts.every((part, idx) => {
    if (part.startsWith("$") || part.startsWith(":")) return pathParts[idx].length > 0;
    return part === pathParts[idx];
  });
}

export function getRequiredPermissionsForRoute(pathname: string): PermissionKey[] | null {
  const path = normalizePathname(pathname);
  if (isPublicRoute(path)) return null;

  for (const rule of ROUTE_PERMISSION_RULES) {
    if (matchPattern(rule.pattern, path)) {
      return rule.permissions;
    }
  }

  // Default deny for any unrecognized protected route unless explicitly mapped
  return ["settings:manage"];
}

export function canAccessRoute(
  pathname: string,
  checkPermission: (perm: PermissionKey) => boolean
): boolean {
  const required = getRequiredPermissionsForRoute(pathname);
  if (required === null) return true;
  if (required.length === 0) return true;
  return required.some((perm) => checkPermission(perm));
}

export function getFirstAuthorizedRoute(
  checkPermission: (perm: PermissionKey) => boolean
): string {
  const preferredOrder = [
    "/dashboard",
    "/summary",
    "/leads",
    "/services",
    "/assigned-calls",
    "/billing",
    "/payments",
    "/inventory",
    "/customers",
    "/complaints",
    "/users",
  ];
  for (const route of preferredOrder) {
    if (canAccessRoute(route, checkPermission)) {
      return route;
    }
  }
  return "/dashboard";
}
