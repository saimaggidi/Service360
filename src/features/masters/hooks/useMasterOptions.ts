import { useEffect, useSyncExternalStore, useCallback } from "react";
import { mastersService } from "../services/masters.service";
import type { MasterRecord, MasterResourceKey } from "@/types/masters.types";

export interface MasterOptionItem {
  id: string;
  name: string;
  code?: string;
  color?: string;
  rate?: number;
  sku?: string;
  price?: number;
  cost?: number;
  isActive?: boolean;
  meta?: Record<string, any>;
}

// 5 minutes TTL for dropdown options cache
const CACHE_TTL_MS = 5 * 60 * 1000;

// Robust Fallback Defaults
export const DEFAULT_BRAND_OPTIONS: MasterOptionItem[] = [
  { id: "brd-1", name: "Kent", code: "BRD001" },
  { id: "brd-2", name: "Livpure", code: "BRD002" },
  { id: "brd-3", name: "Aquaguard", code: "BRD003" },
  { id: "brd-4", name: "Daikin", code: "BRD004" },
  { id: "brd-5", name: "Hikvision", code: "BRD005" },
  { id: "brd-6", name: "Luminous", code: "BRD006" },
  { id: "brd-7", name: "Havells", code: "BRD007" },
  { id: "brd-8", name: "Blue Star", code: "BRD008" },
  { id: "brd-9", name: "Voltas", code: "BRD009" },
  { id: "brd-10", name: "APC", code: "BRD010" },
  { id: "brd-11", name: "OEM Medical", code: "BRD011" },
];

export const DEFAULT_COLOR_OPTIONS: MasterOptionItem[] = [
  { id: "clr-1", name: "White", code: "CLR001", color: "#FFFFFF" },
  { id: "clr-2", name: "Black", code: "CLR002", color: "#000000" },
  { id: "clr-3", name: "Silver", code: "CLR003", color: "#C0C0C0" },
  { id: "clr-4", name: "Blue", code: "CLR004", color: "#3B82F6" },
  { id: "clr-5", name: "Red", code: "CLR005", color: "#EF4444" },
  { id: "clr-6", name: "Grey", code: "CLR006", color: "#64748B" },
  { id: "clr-7", name: "Gold", code: "CLR007", color: "#F59E0B" },
  { id: "clr-8", name: "Green", code: "CLR008", color: "#10B981" },
];

export const DEFAULT_TAX_OPTIONS: MasterOptionItem[] = [
  { id: "tax-1", name: "GST 0%", code: "TAX001", rate: 0 },
  { id: "tax-2", name: "GST 5%", code: "TAX002", rate: 5 },
  { id: "tax-3", name: "GST 12%", code: "TAX003", rate: 12 },
  { id: "tax-4", name: "GST 18%", code: "TAX004", rate: 18 },
  { id: "tax-5", name: "GST 28%", code: "TAX005", rate: 28 },
];

export const DEFAULT_UOM_OPTIONS: MasterOptionItem[] = [
  { id: "uom-1", name: "PCS", code: "PCS" },
  { id: "uom-2", name: "BOX", code: "BOX" },
  { id: "uom-3", name: "KG", code: "KG" },
  { id: "uom-4", name: "LTR", code: "LTR" },
  { id: "uom-5", name: "SET", code: "SET" },
  { id: "uom-6", name: "MTR", code: "MTR" },
  { id: "uom-7", name: "NOS", code: "NOS" },
  { id: "uom-8", name: "PKT", code: "PKT" },
  { id: "uom-9", name: "PAIR", code: "PAIR" },
  { id: "uom-10", name: "ROLL", code: "ROLL" },
];

export const DEFAULT_CATEGORY_OPTIONS: MasterOptionItem[] = [
  { id: "cat-1", name: "Water Purifier", code: "PCT001" },
  { id: "cat-2", name: "Solar", code: "PCT002" },
  { id: "cat-3", name: "HVAC", code: "PCT003" },
  { id: "cat-4", name: "CCTV", code: "PCT004" },
  { id: "cat-5", name: "Medical", code: "PCT005" },
  { id: "cat-6", name: "Electrical", code: "PCT006" },
  { id: "cat-7", name: "Filters", code: "PCT007" },
  { id: "cat-8", name: "Motors & Pumps", code: "PCT008" },
  { id: "cat-9", name: "Membranes", code: "PCT009" },
];

export const DEFAULT_SPARE_OPTIONS: MasterOptionItem[] = [
  { id: "sp-1", name: "RO Membrane 75GPD", sku: "SPR-ROM-75", price: 850, cost: 520 },
  { id: "sp-2", name: "Sediment Filter", sku: "SPR-SED", price: 220, cost: 140 },
  { id: "sp-3", name: "Carbon Block 10\"", sku: "SPR-CB-10", price: 340, cost: 210 },
  { id: "sp-4", name: "Booster Pump 24V", sku: "SPR-PUMP-24", price: 1850, cost: 1200 },
  { id: "sp-5", name: "Compressor 1.5T", sku: "SPR-COMP-1.5T", price: 8500, cost: 6200 },
  { id: "sp-6", name: "Battery 12V 7Ah", sku: "SPR-BAT-7AH", price: 950, cost: 680 },
];

export const DEFAULT_PRODUCT_OPTIONS: MasterOptionItem[] = [
  { id: "prd-1", name: "AquaPure RO Purifier X7", sku: "AP-X7-8L" },
  { id: "prd-2", name: "SolarMax 5kW Panel Kit", sku: "SM-5K" },
  { id: "prd-3", name: "GuardEye 4MP Dome Camera", sku: "SCD-4MP" },
  { id: "prd-4", name: "CoolBreeze 2 Ton Split AC", sku: "CB-2T-SPLIT" },
];

export const DEFAULT_WARRANTY_OPTIONS: MasterOptionItem[] = [
  { id: "wrt-1", name: "1 Year Standard", code: "WRT001", meta: { warrantyMonths: 12, duration: "1 year" } },
  { id: "wrt-2", name: "2 Year Extended", code: "WRT002", meta: { warrantyMonths: 24, duration: "2 years" } },
  { id: "wrt-3", name: "3 Year Comprehensive", code: "WRT003", meta: { warrantyMonths: 36, duration: "3 years" } },
  { id: "wrt-4", name: "6 Months Basic", code: "WRT004", meta: { warrantyMonths: 6, duration: "6 months" } },
  { id: "wrt-5", name: "5 Year Solar Coverage", code: "WRT005", meta: { warrantyMonths: 60, duration: "5 years" } },
];

export const DEFAULT_WARRANTY_TYPE_OPTIONS: MasterOptionItem[] = [
  { id: "wty-1", name: "Manufacturer", code: "WTY001" },
  { id: "wty-2", name: "Extended", code: "WTY002" },
  { id: "wty-3", name: "Comprehensive", code: "WTY003" },
  { id: "wty-4", name: "Labor Only", code: "WTY004" },
  { id: "wty-5", name: "Parts Only", code: "WTY005" },
];

function extractRawList(res: any): MasterRecord[] {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.data)) return res.data;
  if (res && Array.isArray(res.items)) return res.items;
  if (res && Array.isArray(res.rows)) return res.rows;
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
  loading: boolean;
}

const RESOURCE_DEFAULTS: Record<string, MasterOptionItem[]> = {
  brands: DEFAULT_BRAND_OPTIONS,
  colors: DEFAULT_COLOR_OPTIONS,
  taxes: DEFAULT_TAX_OPTIONS,
  units: DEFAULT_UOM_OPTIONS,
  "product-categories": DEFAULT_CATEGORY_OPTIONS,
  "spare-parts": DEFAULT_SPARE_OPTIONS,
  products: DEFAULT_PRODUCT_OPTIONS,
  warranties: DEFAULT_WARRANTY_OPTIONS,
  warranty: DEFAULT_WARRANTY_OPTIONS,
  "warranty-types": DEFAULT_WARRANTY_TYPE_OPTIONS,
  "warranty-type": DEFAULT_WARRANTY_TYPE_OPTIONS,
};

function safeStr(val: any, fallback = ""): string {
  if (val === undefined || val === null) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object") {
    return val.name || val.label || val.title || val.code || fallback;
  }
  return fallback;
}

const RESOURCE_TRANSFORMERS: Record<string, (record: MasterRecord) => MasterOptionItem> = {
  brands: (r) => ({
    id: safeStr(r.brandId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.brandName),
    code: safeStr(r.code),
    color: typeof r.color === "object" && r.color !== null ? ((r.color as any).hex || (r.color as any).color) : (r.color || undefined),
    meta: r,
  }),
  colors: (r) => ({
    id: safeStr(r.colorId || r.id || r._id || r.code || r.name),
    name: safeStr(r.name || r.colorName),
    code: safeStr(r.code),
    color: (typeof r.color === "object" && r.color !== null ? ((r.color as any).hex || (r.color as any).color) : r.color) || r.hex || (r.meta && (r.meta as any).color) || "#3B82F6",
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
};

const STATE_KEY_MAP: Record<string, keyof MasterStoreState> = {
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
};

// Global Store State
const storeState: MasterStoreState = {
  brands: DEFAULT_BRAND_OPTIONS,
  colors: DEFAULT_COLOR_OPTIONS,
  taxes: DEFAULT_TAX_OPTIONS,
  units: DEFAULT_UOM_OPTIONS,
  categories: DEFAULT_CATEGORY_OPTIONS,
  spareParts: DEFAULT_SPARE_OPTIONS,
  products: DEFAULT_PRODUCT_OPTIONS,
  warranties: DEFAULT_WARRANTY_OPTIONS,
  warrantyTypes: DEFAULT_WARRANTY_TYPE_OPTIONS,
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

// Global in-memory cache timestamps and in-flight deduplication map
const cacheTimestamps: Record<string, number> = {};
const inFlightPromises: Record<string, Promise<MasterOptionItem[]> | undefined> = {};

/**
 * Fetches a single resource with deduplication across all components and background caching
 */
export async function fetchMasterOptionResource(
  resource: MasterResourceKey,
  forceRefresh = false
): Promise<MasterOptionItem[]> {
  const now = Date.now();
  const cachedTime = cacheTimestamps[resource];

  // Return existing memory state if fresh
  if (!forceRefresh && cachedTime && now - cachedTime < CACHE_TTL_MS) {
    const key = STATE_KEY_MAP[resource];
    if (key && Array.isArray(storeState[key])) {
      return storeState[key] as MasterOptionItem[];
    }
  }

  // Deduplicate in-flight requests
  if (inFlightPromises[resource]) {
    return inFlightPromises[resource]!;
  }

  const defaultList = RESOURCE_DEFAULTS[resource] || [];
  const transformer = RESOURCE_TRANSFORMERS[resource] || ((r: any) => ({ id: r.id || r.code, name: r.name }));

  const promise = (async () => {
    try {
      const response = await mastersService.list(
        resource,
        { limit: 100, isActive: true },
        { signal: AbortSignal.timeout(6000) }
      );

      const records = extractRawList(response);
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
          cacheTimestamps[resource] = Date.now();
          const stateKey = STATE_KEY_MAP[resource];
          if (stateKey) {
            (storeState as any)[stateKey] = deduped;
            emitChange();
          }
          return deduped;
        }
      }
    } catch {
      // Gracefully retain current or fallback defaults on error
    }

    cacheTimestamps[resource] = Date.now();
    return defaultList;
  })().finally(() => {
    delete inFlightPromises[resource];
  });

  inFlightPromises[resource] = promise;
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
      ? resources.filter((r): r is MasterResourceKey => Boolean(RESOURCE_DEFAULTS[r]))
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
    if (RESOURCE_DEFAULTS[normalized]) {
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
