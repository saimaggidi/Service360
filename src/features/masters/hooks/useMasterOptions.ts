import { useEffect, useSyncExternalStore, useCallback } from "react";
import { mastersService } from "../services/masters.service";
import { getActiveUser } from "@/lib/permissions";
import type { MasterRecord, MasterResourceKey } from "@/types/masters.types";

export interface MasterOptionItem {
  id: string;
  name: string;
  code?: string;
  color?: string;
  rate?: number;
  sku?: string;
  hsn?: string;
  taxId?: string;
  taxRate?: number;
  taxName?: string;
  price?: number;
  cost?: number;
  isActive?: boolean;
  mainAreas?: string[];
  meta?: Record<string, unknown>;
}

// 5 minutes TTL for dropdown options cache
const CACHE_TTL_MS = 5 * 60 * 1000;



function extractRawList(res: unknown): MasterRecord[] {
  if (Array.isArray(res)) return res as MasterRecord[];
  if (res && typeof res === "object") {
    const obj = res as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as MasterRecord[];
    if (Array.isArray(obj.items)) return obj.items as MasterRecord[];
    if (Array.isArray(obj.rows)) return obj.rows as MasterRecord[];
  }
  return [];
}

function normalizeTaxName(name?: string, rate?: number): string {
  if (!name && rate !== undefined && rate !== null) return `GST ${rate}%`;
  const clean = (name || "").trim();
  if (!clean) return "GST 18%";
  if (/^gst\s*\d+/i.test(clean)) return clean.replace(/^gst\s*/i, "GST ");
  if (/^\d+(\.\d+)?%?$/.test(clean)) {
    const num = clean.replace("%", "");
    return `GST ${num}%`;
  }
  return clean;
}

function safeStr(val: unknown, fallback = ""): string {
  if (val === undefined || val === null) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object" && val !== null) {
    const obj = val as Record<string, unknown>;
    const candidate = obj.name ?? obj.label ?? obj.title ?? obj.code;
    if (typeof candidate === "string") return candidate;
  }
  return fallback;
}

function extractColor(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === "string") return val;
  if (typeof val === "object" && val !== null) {
    const obj = val as Record<string, unknown>;
    if (typeof obj.hex === "string") return obj.hex;
    if (typeof obj.color === "string") return obj.color;
  }
  return undefined;
}

export interface MasterStoreState {
  brands: MasterOptionItem[];
  colors: MasterOptionItem[];
  taxes: MasterOptionItem[];
  units: MasterOptionItem[];
  categories: MasterOptionItem[];
  spareParts: MasterOptionItem[];
  products: MasterOptionItem[];
  warranties: MasterOptionItem[];
  warrantyTypes: MasterOptionItem[];
  customerTypes: MasterOptionItem[];
  customerCategories: MasterOptionItem[];
  customerTags: MasterOptionItem[];
  leadSources: MasterOptionItem[];
  locations: MasterOptionItem[];
  loading: boolean;
}

const RESOURCE_DEFAULTS: Record<string, MasterOptionItem[]> = {
  brands: [],
  colors: [],
  taxes: [],
  units: [],
  "product-categories": [],
  "spare-parts": [],
  products: [],
  warranties: [],
  warranty: [],
  "warranty-types": [],
  "warranty-type": [],
  "customer-types": [],
  "customer-type": [],
  "cust-type": [],
  "customer-categories": [],
  "customer-category": [],
  "cust-cat": [],
  "customer-tags": [],
  "customer-tag": [],
  "cust-tag": [],
  "lead-sources": [],
  "lead-source": [],
  "lead-src": [],
  locations: [],
  location: [],
  zones: [],
  zone: [],
};

const RESOURCE_TRANSFORMERS: Record<string, (record: MasterRecord) => MasterOptionItem> = {
  brands: (r) => ({
    id: safeStr(r.brandId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.brandName),
    code: safeStr(r.code),
    color: extractColor(r.color),
    meta: r,
  }),
  colors: (r) => ({
    id: safeStr(r.colorId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.colorName),
    code: safeStr(r.code),
    color: extractColor(r.color) || extractColor(r.meta) || "#3B82F6",
    meta: r,
  }),
  taxes: (r) => {
    const rate = r.rate !== undefined && r.rate !== null ? Number(r.rate) : undefined;
    return {
      id: safeStr(r.taxId || r.id || r._id || r.code || r.name),
      name: normalizeTaxName(safeStr(r.name || r.taxName), rate),
      code: safeStr(r.code),
      rate: rate,
      meta: r,
    };
  },
  units: (r) => ({
    id: safeStr(r.unitId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.code).toUpperCase(),
    code: safeStr(r.code),
    meta: r,
  }),
  "product-categories": (r) => ({
    id: safeStr(r.productCategoryId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.categoryName),
    code: safeStr(r.code),
    hsn: safeStr(r.hsn || (r.meta as Record<string, unknown> | undefined)?.hsn),
    taxId: safeStr(r.taxId || (r.meta as Record<string, unknown> | undefined)?.taxId) || undefined,
    taxRate:
      r.taxRate !== undefined && r.taxRate !== null
        ? Number(r.taxRate)
        : undefined,
    taxName: safeStr(r.taxName) || undefined,
    meta: r,
  }),
  "spare-parts": (r) => ({
    id: safeStr(r.sparePartId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name),
    sku: safeStr(r.sku || r.code),
    price: r.sellPrice ?? r.price ?? 0,
    cost: r.cost ?? 0,
    meta: r,
  }),
  products: (r) => ({
    id: safeStr(r.productId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.productName),
    sku: safeStr(r.sku || r.code),
    meta: r,
  }),
  warranties: (r) => {
    let months = r.warrantyMonths !== undefined && r.warrantyMonths !== null ? Number(r.warrantyMonths) : undefined;
    if (months === undefined && r.duration) {
      const match = String(r.duration).match(/(\d+)\s*(year|yr|month|mo)/i);
      if (match) {
        const num = Number(match[1]);
        months = match[2].toLowerCase().startsWith("y") ? num * 12 : num;
      }
    }
    if (months === undefined) {
      const match = safeStr(r.name).match(/(\d+)\s*(year|yr|month|mo)/i);
      if (match) {
        const num = Number(match[1]);
        months = match[2].toLowerCase().startsWith("y") ? num * 12 : num;
      }
    }
    return {
      id: safeStr(r.warrantyId || r.id || r._id || r.code || r.name),
      name: safeStr(r.name || r.warrantyName),
      code: safeStr(r.code),
      meta: { ...r, warrantyMonths: months ?? 12 },
    };
  },
  warranty: (r) => RESOURCE_TRANSFORMERS.warranties(r),
  "warranty-types": (r) => ({
    id: safeStr(r.warrantyTypeId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.typeName || r.warrantyTypeName || r.title || r.label),
    code: safeStr(r.code || r.warrantyTypeCode),
    meta: r,
  }),
  "warranty-type": (r) => RESOURCE_TRANSFORMERS["warranty-types"](r),
  "customer-types": (r) => ({
    id: safeStr(r.customerTypeId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.customerTypeName || r.title || r.label),
    code: safeStr(r.code),
    meta: r,
  }),
  "customer-type": (r) => RESOURCE_TRANSFORMERS["customer-types"](r),
  "cust-type": (r) => RESOURCE_TRANSFORMERS["customer-types"](r),
  "customer-categories": (r) => ({
    id: safeStr(r.customerCategoryId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.categoryName || r.customerCategoryName || r.title || r.label),
    code: safeStr(r.code),
    meta: r,
  }),
  "customer-category": (r) => RESOURCE_TRANSFORMERS["customer-categories"](r),
  "cust-cat": (r) => RESOURCE_TRANSFORMERS["customer-categories"](r),
  "customer-tags": (r) => ({
    id: safeStr(r.customerTagId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.tagName || r.customerTagName || r.title || r.label),
    code: safeStr(r.code),
    meta: r,
  }),
  "customer-tag": (r) => RESOURCE_TRANSFORMERS["customer-tags"](r),
  "cust-tag": (r) => RESOURCE_TRANSFORMERS["customer-tags"](r),
  "lead-sources": (r) => ({
    id: safeStr(r.leadSourceId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.sourceName || r.leadSourceName || r.title || r.label),
    code: safeStr(r.code),
    meta: r,
  }),
  "lead-source": (r) => RESOURCE_TRANSFORMERS["lead-sources"](r),
  "lead-src": (r) => RESOURCE_TRANSFORMERS["lead-sources"](r),
  locations: (r) => {
    const rawAreas = r.mainAreas ?? (r.meta as Record<string, unknown> | undefined)?.mainAreas;
    const mainAreas = Array.isArray(rawAreas)
      ? rawAreas.map((item: unknown) => String(item).trim()).filter((item) => item.length > 0)
      : [];
    return {
      id: safeStr(r.locationId || r.id || r._id || r.code || r.name),
      name: safeStr(r.name || r.locationName),
      code: safeStr(r.code),
      mainAreas,
      meta: r as Record<string, unknown>,
    };
  },
  location: (r) => RESOURCE_TRANSFORMERS["locations"](r),
  zones: (r) => RESOURCE_TRANSFORMERS["locations"](r),
  zone: (r) => RESOURCE_TRANSFORMERS["locations"](r),
};

export type MasterOptionListKey = Exclude<keyof MasterStoreState, "loading">;

const STATE_KEY_MAP: Record<string, MasterOptionListKey> = {
  brands: "brands",
  colors: "colors",
  taxes: "taxes",
  units: "units",
  "product-categories": "categories",
  "spare-parts": "spareParts",
  products: "products",
  warranties: "warranties",
  warranty: "warranties",
  "warranty-types": "warrantyTypes",
  "warranty-type": "warrantyTypes",
  "customer-types": "customerTypes",
  "customer-type": "customerTypes",
  "cust-type": "customerTypes",
  "customer-categories": "customerCategories",
  "customer-category": "customerCategories",
  "cust-cat": "customerCategories",
  "customer-tags": "customerTags",
  "customer-tag": "customerTags",
  "cust-tag": "customerTags",
  "lead-sources": "leadSources",
  "lead-source": "leadSources",
  "lead-src": "leadSources",
  locations: "locations",
  location: "locations",
  zones: "locations",
  zone: "locations",
};

// Global Store State
let storeState: MasterStoreState = {
  brands: [],
  colors: [],
  taxes: [],
  units: [],
  categories: [],
  spareParts: [],
  products: [],
  warranties: [],
  warrantyTypes: [],
  customerTypes: [],
  customerCategories: [],
  customerTags: [],
  leadSources: [],
  locations: [],
  loading: false,
};

let storeSnapshot = { ...storeState };
const listeners = new Set<() => void>();

function emitChange() {
  storeSnapshot = { ...storeState };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): MasterStoreState {
  return storeSnapshot;
}

// Global in-memory cache timestamps and in-flight deduplication map (org-scoped & cleared on logout)
const cacheTimestamps: Record<string, number> = {};
const inFlightPromises: Record<string, Promise<MasterOptionItem[]> | undefined> = {};
let activeCacheOrgId: string = "";

export function resetMasterOptionsCache(): void {
  storeState = {
    brands: [],
    colors: [],
    taxes: [],
    units: [],
    categories: [],
    spareParts: [],
    products: [],
    warranties: [],
    warrantyTypes: [],
    customerTypes: [],
    customerCategories: [],
    customerTags: [],
    leadSources: [],
    locations: [],
    loading: false,
  };
  for (const k of Object.keys(cacheTimestamps)) delete cacheTimestamps[k];
  for (const k of Object.keys(inFlightPromises)) delete inFlightPromises[k];
  activeCacheOrgId = "";
  emitChange();
}

if (typeof window !== "undefined") {
  window.addEventListener("auth:logout", resetMasterOptionsCache);
  window.addEventListener("storage-org-cache-cleared", resetMasterOptionsCache);
}

/**
 * Fetches a single resource with deduplication across all components and background caching
 */
export async function fetchMasterOptionResource(
  resource: MasterResourceKey,
  forceRefresh = false
): Promise<MasterOptionItem[]> {
  const currentOrgId = getActiveUser()?.organizationId?.trim() || "";
  if (!currentOrgId) {
    return [];
  }
  if (activeCacheOrgId && activeCacheOrgId !== currentOrgId) {
    resetMasterOptionsCache();
  }
  activeCacheOrgId = currentOrgId;

  const cacheKey = `${currentOrgId}:${resource}`;
  const now = Date.now();
  const cachedTime = cacheTimestamps[cacheKey];

  // Return existing memory state if fresh
  if (!forceRefresh && cachedTime && now - cachedTime < CACHE_TTL_MS) {
    const key = STATE_KEY_MAP[resource];
    if (key && Array.isArray(storeState[key])) {
      return storeState[key] as MasterOptionItem[];
    }
  }

  // Deduplicate in-flight requests
  if (inFlightPromises[cacheKey]) {
    return inFlightPromises[cacheKey]!;
  }

  const transformer = RESOURCE_TRANSFORMERS[resource] || ((r: MasterRecord) => ({ id: safeStr(r.id || r.code), name: safeStr(r.name) }));

  const promise = (async () => {
    try {
      let records: MasterRecord[] = [];
      try {
        const optionsResponse = await mastersService.getOptions(
          resource,
          undefined,
          { signal: AbortSignal.timeout(6000) }
        );
        records = extractRawList(optionsResponse);
        if (
          resource === "product-categories" &&
          records.length > 0 &&
          records.every(
            (r) =>
              r.hsn === undefined &&
              r.taxId === undefined &&
              (r.meta as Record<string, unknown> | undefined)?.hsn === undefined &&
              (r.meta as Record<string, unknown> | undefined)?.taxId === undefined
          )
        ) {
          const listResponse = await mastersService.list(
            resource,
            { limit: 100, isActive: true },
            { signal: AbortSignal.timeout(6000) }
          );
          const listRecords = extractRawList(listResponse);
          if (listRecords.length > 0) {
            records = listRecords;
          }
        }
      } catch {
        const response = await mastersService.list(
          resource,
          { limit: 100, isActive: true },
          { signal: AbortSignal.timeout(6000) }
        );
        records = extractRawList(response);
      }

      if (records.length > 0) {
        const transformed = records
          .filter((r) => r.isActive !== false && r.status !== "Inactive")
          .map(transformer)
          .filter((item) => item.name && item.name.trim().length > 0);

        // Deduplicate items by name
        const seen = new Set<string>();
        const deduped: MasterOptionItem[] = [];
        for (const item of transformed) {
          const lower = item.name.toLowerCase();
          if (!seen.has(lower)) {
            seen.add(lower);
            deduped.push(item);
          }
        }

        if (deduped.length > 0) {
          cacheTimestamps[cacheKey] = Date.now();
          const stateKey = STATE_KEY_MAP[resource];
          if (stateKey) {
            storeState[stateKey] = deduped;
            emitChange();
          }
          return deduped;
        }
      }
    } catch {
      // Gracefully retain current or fallback defaults on error
    }

    cacheTimestamps[cacheKey] = Date.now();
    const stateKey = STATE_KEY_MAP[resource];
    return (stateKey && storeState[stateKey]) ? storeState[stateKey] : [];
  })().finally(() => {
    delete inFlightPromises[cacheKey];
  });

  inFlightPromises[cacheKey] = promise;
  return promise;
}

const ALL_MASTER_RESOURCES: MasterResourceKey[] = [
  "brands",
  "colors",
  "taxes",
  "units",
  "product-categories",
  "spare-parts",
  "products",
  "warranties",
  "warranty-types",
  "customer-types",
  "customer-categories",
  "customer-tags",
  "lead-sources",
  "locations",
];

/**
 * Loads requested options with batch deduplication
 */
export async function loadMasterOptions(
  resources?: (MasterResourceKey | string)[],
  forceRefresh = false
) {
  const targetResources = (
    resources && resources.length > 0
      ? resources.filter((r): r is MasterResourceKey => Boolean(r in RESOURCE_DEFAULTS || r in STATE_KEY_MAP))
      : ALL_MASTER_RESOURCES
  );

  const pending = targetResources.filter((r) => {
    if (forceRefresh) return true;
    const ts = cacheTimestamps[r];
    return !ts || Date.now() - ts >= CACHE_TTL_MS;
  });

  if (pending.length === 0) return;

  storeState.loading = true;
  emitChange();

  try {
    await Promise.all(pending.map((r) => fetchMasterOptionResource(r, forceRefresh)));
  } finally {
    storeState.loading = false;
    emitChange();
  }
}

/**
 * Invalidate option cache timestamp without immediately making network requests.
 * Fresh options will be fetched only when a Product/Spare Part form is opened.
 */
export function invalidateMasterOptionCache(resource?: string) {
  if (resource) {
    const normalized = (mastersService.getResourceKey(resource) || resource) as MasterResourceKey;
    if (normalized in RESOURCE_DEFAULTS) {
      delete cacheTimestamps[normalized];
    }
  } else {
    for (const key of Object.keys(cacheTimestamps)) {
      delete cacheTimestamps[key];
    }
  }
}

/**
 * Custom React Hook to load and cache dropdown options for Brand, Color, Tax Slab, UoM, etc.
 * Uses a singleton external store with in-flight request deduplication and 5-minute cache.
 */
export function useMasterOptions(
  requestedResources?: (MasterResourceKey | string)[],
  enabled = true
) {
  const store = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const resourcesKey = requestedResources && requestedResources.length > 0
    ? requestedResources.join(",")
    : "all";

  useEffect(() => {
    if (!enabled) return;
    const list = resourcesKey === "all" ? undefined : (resourcesKey.split(",") as MasterResourceKey[]);
    loadMasterOptions(list, false);
  }, [resourcesKey, enabled]);

  const refresh = useCallback(
    (res?: (MasterResourceKey | string)[]) => {
      const list = res || (resourcesKey === "all" ? undefined : (resourcesKey.split(",") as MasterResourceKey[]));
      return loadMasterOptions(list, true);
    },
    [resourcesKey]
  );

  return {
    ...store,
    refresh,
  };
}
