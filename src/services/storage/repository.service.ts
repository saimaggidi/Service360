import { getActiveUser } from "@/lib/permissions";

/**
 * Generic Storage Repository Service
 * Abstraction layer for localStorage persistence with in-memory caching and reactive change events.
 * Strictly scoped by the active user's organizationId so cached records
 * from one organization can never leak into another organization's session.
 */

const LEGACY_UNSCOPED_MODULE_KEYS = [
  "service360_customers",
  "service360_stock_adjustments",
  "service360_invoices",
  "service360_amc_contracts",
  "service360_inventory",
  "service360_sales",
  "service360_service_calls",
  "service360_quotations",
  "service360_leads",
  "service360_purchases",
  "service360_payments",
  "service360_expenses",
  "service360_tasks",
  "service360_staff",
  "service360_suppliers",
  "service360_products",
  "service360_spares",
  "service360_audit_logs",
  "service360_purchase_orders",
  "service360_guest_profiles",
  "service360_system_masters",
  "service360_route_planning",
  "service360_system_settings",
  "service360_staff_members",
  "service360_system_users",
  "service360_company_branding",
  "service360_cached_leads",
  "service360_draft_preview_id",
  "service360_users",
  "service360_catalog_meta_overrides",
  "service360_lead_funnel_stages",
  "service360_pinned_reports",
  "leads_list",
  "quotations_list",
  "converted_order_request",
  "customers_list",
  "customers",
  "warranties_list",
  "service_calls_list",
  "amc_plans_list",
  "emi_agreements_list",
  "staff_list_data",
];

const LEGACY_UNSCOPED_PREFIXES = [
  "quotation_",
  "supplier_notes_",
  "services_",
  "invoices_",
  "customer_spares_",
  "draft_product_",
  "products_",
  "timeline_",
  "staff_profile_",
  "staff_tasks_",
  "staff_parts_",
  "staff_seen_assigned_",
  "staff_notifs_",
];

export function getOrgScopedStorageKey(baseKey: string): string | null {
  if (typeof window === "undefined") return null;
  const orgId = getActiveUser()?.organizationId?.trim();
  if (!orgId) return null;
  const cleanKey = baseKey.startsWith("service360_") ? baseKey.slice("service360_".length) : baseKey;
  return `service360_org_${orgId}_${cleanKey}`;
}

export function clearOrganizationScopedCaches(preserveOrgId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        LEGACY_UNSCOPED_MODULE_KEYS.includes(k) ||
        LEGACY_UNSCOPED_PREFIXES.some((prefix) => k.startsWith(prefix))
      ) {
        keysToRemove.push(k);
        continue;
      }
      if (k.startsWith("service360_anon_")) {
        keysToRemove.push(k);
        continue;
      }
      if (k.startsWith("service360_org_")) {
        if (!preserveOrgId || !k.startsWith(`service360_org_${preserveOrgId}_`)) {
          keysToRemove.push(k);
        }
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }

    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith("amc_prefill_")) {
        sessionKeysToRemove.push(k);
      }
    }
    for (const k of sessionKeysToRemove) {
      sessionStorage.removeItem(k);
    }

    window.dispatchEvent(new CustomEvent("storage-org-cache-cleared"));
  } catch (error) {
    console.error("Error clearing organization-scoped caches:", error);
  }
}

export class StorageRepository<T extends { id: string | number }> {
  private baseKey: string;
  private eventKey: string;
  private defaultData: T[];

  constructor(key: string, defaultData: T[] = []) {
    this.baseKey = key.startsWith("service360_") ? key.slice("service360_".length) : key;
    this.eventKey = `service360_${this.baseKey}`;
    this.defaultData = defaultData;
  }

  private getScopedKey(): string {
    if (typeof window === "undefined") return this.eventKey;
    const orgId = getActiveUser()?.organizationId?.trim();
    if (!orgId) {
      return `service360_anon_${this.baseKey}`;
    }
    return `service360_org_${orgId}_${this.baseKey}`;
  }

  public getAll(): T[] {
    if (typeof window === "undefined") return this.defaultData;
    const orgId = getActiveUser()?.organizationId?.trim();
    if (!orgId) {
      return [];
    }
    const scopedKey = this.getScopedKey();
    try {
      const stored = localStorage.getItem(scopedKey);
      if (!stored) {
        if (this.defaultData.length > 0) {
          this.saveAll(this.defaultData);
        }
        return this.defaultData;
      }
      return JSON.parse(stored);
    } catch (error) {
      console.error(`Error loading data for key ${scopedKey}:`, error);
      return this.defaultData;
    }
  }

  public getById(id: string | number): T | undefined {
    const items = this.getAll();
    return items.find((item) => String(item.id) === String(id));
  }

  public saveAll(items: T[]): void {
    if (typeof window === "undefined") return;
    const orgId = getActiveUser()?.organizationId?.trim();
    if (!orgId) return;
    const scopedKey = this.getScopedKey();
    try {
      localStorage.setItem(scopedKey, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent(`storage-${this.eventKey}-updated`, { detail: items }));
    } catch (error) {
      console.error(`Error saving data for key ${scopedKey}:`, error);
    }
  }

  public create(item: T): T {
    const items = this.getAll();
    const updated = [item, ...items];
    this.saveAll(updated);
    return item;
  }

  public update(id: string | number, updates: Partial<T>): T | undefined {
    const items = this.getAll();
    let updatedItem: T | undefined;
    const newItems = items.map((item) => {
      if (String(item.id) === String(id)) {
        updatedItem = { ...item, ...updates };
        return updatedItem;
      }
      return item;
    });
    if (updatedItem) {
      this.saveAll(newItems);
    }
    return updatedItem;
  }

  public delete(id: string | number): boolean {
    const items = this.getAll();
    const filtered = items.filter((item) => String(item.id) !== String(id));
    if (filtered.length !== items.length) {
      this.saveAll(filtered);
      return true;
    }
    return false;
  }

  public subscribe(callback: (items: T[]) => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<T[]>;
      if (customEvent.detail) {
        callback(customEvent.detail);
      } else {
        callback(this.getAll());
      }
    };
    const handleCacheCleared = () => {
      callback(this.getAll());
    };
    const eventName = `storage-${this.eventKey}-updated`;
    window.addEventListener(eventName, handleEvent);
    window.addEventListener("storage-org-cache-cleared", handleCacheCleared);
    return () => {
      window.removeEventListener(eventName, handleEvent);
      window.removeEventListener("storage-org-cache-cleared", handleCacheCleared);
    };
  }
}
