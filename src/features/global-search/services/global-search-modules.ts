import type { PermissionKey } from "../../../lib/permissions.ts";
import type { GlobalSearchItem } from "../types/global-search.types.ts";

export interface SearchableNavSection {
  label: string;
  items: Array<{
    title: string;
    url: string;
    permission?: PermissionKey;
  }>;
}

export interface SearchableQuickAction {
  id: string;
  label: string;
  description: string;
  url: string;
  permission?: PermissionKey;
}

interface MasterTabShortcut {
  id: string;
  title: string;
  tab: string;
  keywords: string[];
}

export const MASTER_TAB_SHORTCUTS: MasterTabShortcut[] = [
  { id: "m-product-categories", title: "Product Categories (HSN)", tab: "prod-cat", keywords: ["category", "categories", "hsn", "master"] },
  { id: "m-brands", title: "Brands", tab: "brand", keywords: ["brand", "brands", "master"] },
  { id: "m-taxes", title: "Taxes & GST Slabs", tab: "tax", keywords: ["tax", "gst", "slab", "master"] },
  { id: "m-warranties", title: "Warranties", tab: "warranty", keywords: ["warranty", "warranties", "master"] },
  { id: "m-warranty-types", title: "Warranty Types", tab: "warranty-type", keywords: ["warranty", "internal", "manufacturer", "master"] },
  { id: "m-amc-plans", title: "AMC Plans", tab: "amc", keywords: ["amc", "plan", "master"] },
  { id: "m-locations", title: "Locations & Zones", tab: "location", keywords: ["location", "zone", "area", "master"] },
  { id: "m-units", title: "Units", tab: "uom", keywords: ["unit", "pcs", "master"] },
  { id: "m-complaint-types", title: "Complaint Types", tab: "comp-type", keywords: ["complaint", "type", "master"] },
  { id: "m-stock-reasons", title: "Stock Adjustment Reasons", tab: "stk-reason", keywords: ["stock", "adjustment", "reason", "broken", "expired", "master"] },
];

export const ROUTE_ALIASES: Record<string, string[]> = {
  "/billing": ["invoice", "invoices", "bill", "bills", "tax invoice", "gst invoice"],
  "/billing/new": ["new invoice", "create invoice", "new bill"],
  "/customers": ["customer", "customers", "client", "phone", "mobile"],
  "/leads": ["lead", "leads", "enquiry", "enquiries", "prospect"],
  "/quotations": ["quotation", "quotations", "quote", "estimate", "estimation"],
  "/sales": ["sales", "sales order", "orders"],
  "/purchase": ["purchase", "po", "purchase order", "vendor bill"],
  "/inventory": ["inventory", "stock", "product", "products", "spare", "spares", "sku", "hsn", "barcode"],
  "/services": ["service", "services", "service call", "sr", "repair", "installation"],
  "/complaints": ["complaint", "complaints", "ticket", "cmp"],
  "/amc": ["amc", "contract", "maintenance"],
  "/suppliers": ["supplier", "suppliers", "vendor", "vendors"],
  "/staff-list": ["staff", "technician", "employee", "team"],
  "/payments": ["payment", "payments", "receipt", "collection"],
  "/due-payments": ["due", "dues", "outstanding", "pending payment"],
  "/credit-notes": ["credit note", "credit notes", "refund", "return"],
  "/gst-filing": ["gst", "gst filing", "gstr", "tax filing"],
  "/reports": ["report", "reports", "analytics", "register"],
  "/masters": ["master", "masters", "hsn", "category", "brand", "tax"],
  "/settings": ["settings", "config", "profile", "notification"],
};

export function matchModulesAndRoutes(
  query: string,
  navSections: SearchableNavSection[],
  quickActions: SearchableQuickAction[],
  checkPermission: (perm: PermissionKey) => boolean,
): GlobalSearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: GlobalSearchItem[] = [];
  const seenRoutes = new Set<string>();

  for (const section of navSections) {
    for (const item of section.items) {
      if (item.permission && !checkPermission(item.permission)) continue;
      const aliases = ROUTE_ALIASES[item.url] ?? [];
      const matches =
        item.title.toLowerCase().includes(q) ||
        section.label.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        aliases.some((a) => a.includes(q) || q.includes(a));

      if (matches && !seenRoutes.has(item.url)) {
        seenRoutes.add(item.url);
        results.push({
          id: `nav-${item.url}`,
          category: "modules",
          title: item.title,
          subtitle: `${section.label} • ${item.url}`,
          badge: "Module",
          route: item.url,
        });
      }
    }
  }

  for (const action of quickActions) {
    if (action.permission && !checkPermission(action.permission)) continue;
    const aliases = ROUTE_ALIASES[action.url] ?? [];
    const matches =
      action.label.toLowerCase().includes(q) ||
      action.description.toLowerCase().includes(q) ||
      `new ${action.label.toLowerCase()}`.includes(q) ||
      `create ${action.label.toLowerCase()}`.includes(q) ||
      aliases.some((a) => a.includes(q) || q.includes(a));

    if (matches && !seenRoutes.has(action.url)) {
      seenRoutes.add(action.url);
      results.push({
        id: `qc-${action.id}`,
        category: "modules",
        title: `New ${action.label}`,
        subtitle: action.description,
        badge: "Quick Create",
        route: action.url,
      });
    }
  }

  if (checkPermission("masters:view")) {
    for (const master of MASTER_TAB_SHORTCUTS) {
      const matches =
        master.title.toLowerCase().includes(q) ||
        master.keywords.some((k) => k.includes(q));
      if (matches) {
        const route = `/masters?tab=${encodeURIComponent(master.tab)}`;
        if (!seenRoutes.has(route)) {
          seenRoutes.add(route);
          results.push({
            id: master.id,
            category: "modules",
            title: master.title,
            subtitle: "Masters Configuration",
            badge: "Master",
            route,
          });
        }
      }
    }
  }

  return results.slice(0, 8);
}
