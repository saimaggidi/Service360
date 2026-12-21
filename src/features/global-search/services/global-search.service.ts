import { apiClient } from "@/services/api/api-client";
import { ERP_NAV_SECTIONS, QUICK_CREATE_ACTIONS } from "@/components/navigation/navigation-config";
import type { PermissionKey } from "@/lib/permissions";
import type {
  GlobalSearchApiResponse,
  GlobalSearchCategory,
  GlobalSearchItem,
} from "../types/global-search.types";
import { matchModulesAndRoutes } from "./global-search-modules";

export interface CategoryFilterDef {
  id: GlobalSearchCategory;
  label: string;
  permission?: PermissionKey;
}

export const GLOBAL_SEARCH_FILTER_TABS: CategoryFilterDef[] = [
  { id: "all", label: "All" },
  { id: "modules", label: "Modules & Pages" },
  { id: "customers", label: "Customers", permission: "customers:view" },
  { id: "suppliers", label: "Suppliers", permission: "purchase:view" },
  { id: "leads", label: "Leads", permission: "leads:view" },
  { id: "billing", label: "Invoices", permission: "billing:view" },
  { id: "quotations", label: "Quotations", permission: "quotations:view" },
  { id: "sales", label: "Sales", permission: "sales:view" },
  { id: "purchase", label: "Purchases", permission: "purchase:view" },
  { id: "payments", label: "Payments", permission: "payments:view" },
  { id: "inventory", label: "Products & Spares", permission: "inventory:view" },
  { id: "services", label: "Service Calls", permission: "services:view" },
  { id: "complaints", label: "Complaints", permission: "complaints:view" },
  { id: "amc", label: "AMC", permission: "amc:view" },
  { id: "staff", label: "Staff", permission: "staff:view" },
  { id: "masters", label: "Masters", permission: "masters:view" },
];

export function searchModulesAndRoutes(
  query: string,
  checkPermission: (perm: PermissionKey) => boolean,
): GlobalSearchItem[] {
  return matchModulesAndRoutes(query, ERP_NAV_SECTIONS, QUICK_CREATE_ACTIONS, checkPermission);
}

function unwrap<T>(res: T | { data: T }): T {
  if (res && typeof res === "object" && "data" in res && (res as { data: T }).data !== undefined) {
    return (res as { data: T }).data;
  }
  return res as T;
}

export async function fetchGlobalSearch(
  query: string,
  category: GlobalSearchCategory,
  options: { limit?: number; offset?: number; sort?: "relevance" | "recent"; signal?: AbortSignal } = {},
): Promise<GlobalSearchApiResponse> {
  const queryParams: Record<string, string | number | undefined> = {
    q: query.trim(),
    category: category !== "all" && category !== "modules" ? category : undefined,
    limit: options.limit,
    offset: options.offset,
    sort: options.sort,
  };

  const res = await apiClient.get<GlobalSearchApiResponse | { data: GlobalSearchApiResponse }>(
    "/api/global-search",
    queryParams,
    { signal: options.signal },
  );
  return unwrap(res);
}
