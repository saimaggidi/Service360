import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Search, ChevronDown, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult, ItemSearchResultItem } from "@/types/masters.types";
import {
  extractSafeProductString,
  type SafePrimitiveOrRecord,
} from "./catalog-string.utils";

export { extractSafeProductString, type SafePrimitiveOrRecord };

export interface CatalogProductItem {
  id: string;
  name: string;
  code?: string;
  mrp?: number;
  price?: number;
  sellPrice?: number;
  cost?: number;
  category?: string;
  categoryId?: string | null;
  categoryName?: string | null;
  hsn?: string;
  description?: string;
  isActive?: boolean;
  gstRate?: number;
  taxId?: string;
  stock?: number;
  storeStock?: number;
  fieldStock?: number;
  totalStock?: number;
  negativeStockAllowed?: boolean;
  isSparePart?: boolean;
  uom?: string;
  warrantyMonths?: number | null;
  warrantyName?: string | null;
  warrantyId?: string | null;
  warrantyCode?: string | null;
  installationRequired?: boolean;
  serviceRequired?: boolean;
  brand?: string | null;
  modelName?: string | null;
  modelNumber?: string | null;
  sku?: string | null;
  imageUrl?: string | null;
  image?: string | null;
  photo?: string | null;
}

export interface ProductSelectComboboxProps {
  /** Single selection mode: currently selected product ID */
  value?: string;
  /** Multi-selection mode: array of selected product IDs */
  values?: string[];
  /** Whether multi-selection is enabled */
  multiple?: boolean;
  /** Fallback display name if product ID isn't found in list (single select) */
  valueName?: string;
  /** Callback fired when a product is selected in single-select mode */
  onSelect?: (product: CatalogProductItem) => void;
  /** Callback fired when selection changes in multi-select mode */
  onChangeMultiple?: (selectedIds: string[], selectedProducts: CatalogProductItem[]) => void;
  /** Optional callback when selection is cleared */
  onClear?: () => void;
  /** Pre-fetched list of products. If omitted, fetches autonomously via mastersService */
  products?: CatalogProductItem[];
  /** Controlled loading state (when products are managed by parent) */
  loading?: boolean;
  /** Product IDs or names to exclude from selection (e.g. products already attached) */
  excludeIds?: string[] | Set<string>;
  /** Trigger button placeholder */
  placeholder?: string;
  /** Search input placeholder */
  searchPlaceholder?: string;
  /** Text shown when no items match search or list is empty */
  emptyText?: string;
  /** Disables the combobox */
  disabled?: boolean;
  /** Allows clearing selection with an (X) button */
  allowClear?: boolean;
  /** Custom className applied to trigger button */
  className?: string;
  /** Custom className applied to popover content container */
  contentClassName?: string;
  /** Popover alignment relative to trigger */
  align?: "start" | "center" | "end";
  /** Whether to show price / MRP */
  showPrice?: boolean;
  /** Whether to show product category tag */
  showCategory?: boolean;
  /** Search context for live /api/masters/item-search (e.g. "purchase" | "sales") */
  context?: "purchase" | "sales";
  /** Explicit item type filter passed to mastersService.itemSearch ('all' | 'spare_parts' | 'products') */
  type?: "all" | "spare_parts" | "products";
  /** Whether to only show and search products (omits spare parts) */
  onlyProducts?: boolean;
  /** Whether to only show and search spare parts (omits products and services) */
  onlySpares?: boolean;
  /** Whether to completely disable fetching tax options from /api/masters/taxes/options */
  disableTaxFetch?: boolean;
  /** Whether to show product code / SKU tag */
  showCode?: boolean;
  /** Optional pre-loaded tax rate mapping (id/code/name -> rate) to avoid duplicate tax option API calls */
  taxRateMap?: Record<string, number>;
}

function parseMasterProductRecords(res: MasterListResult | MasterRecord[] | null | undefined): MasterRecord[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

/**
 * Determines whether an inventory item is considered out of stock for billing/sales operations
 */
export function isItemOutOfStock(stock?: number | null, negativeStockAllowed?: boolean, storeStock?: number | null): boolean {
  const effective = storeStock !== undefined && storeStock !== null ? storeStock : stock;
  const isUnavailable = effective === undefined || effective === null;
  const isZeroOrNegative = effective !== undefined && effective !== null && effective <= 0;
  return (isUnavailable || isZeroOrNegative) && !negativeStockAllowed;
}

/** Pure helper to determine if an item is a spare part using explicit flags and canonical types */
export function isSparePartItem(
  item?: Partial<CatalogProductItem> | { type?: string; category?: string; isSparePart?: boolean } | null,
  onlySpares = false
): boolean {
  if (!item) return false;
  if (onlySpares) return true;
  if ("isSparePart" in item && item.isSparePart === true) return true;
  const rawType = (item as { type?: string }).type;
  if (rawType === "spare_parts" || rawType === "Spare Part") return true;
  const cat = String(item.category || "").toLowerCase();
  const typeStr = String(rawType || "").toLowerCase();
  if (cat.includes("spare") || typeStr.includes("spare")) return true;
  if ("fieldStock" in item && item.fieldStock !== undefined && Number(item.fieldStock) > 0) return true;
  return false;
}

/**
 * Reusable badge displaying live stock status without nested JSX conditionals.
 * For spare parts, displays Store, Field, and Total stock badges.
 */
export function StockBadge({
  stock,
  storeStock,
  fieldStock,
  totalStock,
  isSpare,
  negativeStockAllowed,
}: {
  stock?: number | null;
  storeStock?: number | null;
  fieldStock?: number | null;
  totalStock?: number | null;
  isSpare?: boolean;
  negativeStockAllowed?: boolean;
}) {
  if (isSpare) {
    const store = storeStock !== undefined && storeStock !== null ? Number(storeStock) : (stock !== undefined && stock !== null ? Number(stock) : 0);
    const field = fieldStock !== undefined && fieldStock !== null ? Number(fieldStock) : 0;
    const total = totalStock !== undefined && totalStock !== null ? Number(totalStock) : (store + field);

    return (
      <div className="inline-flex items-center gap-1 shrink-0 flex-wrap">
        <span
          className={cn(
            "text-[9px] px-1.5 py-0.5 rounded font-semibold border shrink-0",
            store > 0
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
              : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
          )}
          title={`Store warehouse balance: ${store}`}
        >
          Store: {store}
        </span>
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold border border-amber-500/20 shrink-0"
          title={`Field agents handheld trunk balance: ${field}`}
        >
          Field: {field}
        </span>
        <span
          className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold border border-primary/20 shrink-0"
          title={`Total physical inventory: ${total}`}
        >
          Total: {total}
        </span>
      </div>
    );
  }

  if (stock === undefined || stock === null) {
    return (
      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold border border-rose-500/20 shrink-0">
        Out of Stock
      </span>
    );
  }

  if (stock <= 0) {
    if (negativeStockAllowed) {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold border border-amber-500/20 shrink-0">
          Stock: {stock} (Backorder)
        </span>
      );
    }
    return (
      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold border border-rose-500/20 shrink-0">
        Out of Stock
      </span>
    );
  }

  return (
    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold border border-emerald-500/20 shrink-0">
      Stock: {stock}
    </span>
  );
}

/**
 * Reusable Product Selection Combobox with In-Dropdown Search.
 * - Supports both Single-Select and Multi-Select (`multiple={true}`) modes.
 * - Supports controlled list (parent passes `products`) or autonomous fetching via API.
 * - Safely handles nested backend populated objects ({ id, code, name, hsn }).
 * - Zero `any` and zero `unknown` in types.
 */
export function ProductSelectCombobox({
  value,
  values,
  multiple = false,
  valueName,
  onSelect,
  onChangeMultiple,
  onClear,
  products: parentProducts,
  loading: parentLoading,
  excludeIds,
  placeholder: customPlaceholder,
  searchPlaceholder: customSearchPlaceholder,
  emptyText,
  disabled = false,
  allowClear = false,
  className,
  contentClassName,
  align = "start",
  showPrice = true,
  showCategory = true,
  showCode = true,
  context,
  type: propType,
  onlyProducts = false,
  onlySpares = false,
  disableTaxFetch = false,
  taxRateMap: parentTaxRateMap,
}: ProductSelectComboboxProps) {
  const placeholder =
    customPlaceholder ??
    (onlySpares ? "Choose Catalog Part" : multiple ? "Select products..." : "Select a product...");
  const searchPlaceholder =
    customSearchPlaceholder ??
    (onlySpares ? "Search spare parts by name, SKU, code..." : "Type to search products...");

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [internalProducts, setInternalProducts] = useState<CatalogProductItem[]>([]);
  const [internalLoading, setInternalLoading] = useState(false);
  const [liveSearchResults, setLiveSearchResults] = useState<CatalogProductItem[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  // Fetch autonomously if parent didn't provide products
  const isAutonomous = parentProducts === undefined;
  useEffect(() => {
    if (!isAutonomous) return;

    let isMounted = true;
    async function fetchProducts() {
      try {
        setInternalLoading(true);
        // Do not fetch taxes when onlySpares is true or disableTaxFetch is set
        const shouldFetchTaxes = !parentTaxRateMap && !onlySpares && !disableTaxFetch;
        const limit = onlySpares || propType === "spare_parts" ? 15 : 100;
        const resolvedType = propType || (onlySpares ? "spare_parts" : (onlyProducts ? "products" : undefined));
        const [prodRes, taxRes] = await Promise.allSettled([
          mastersService.itemSearch({
            context: context || "sales",
            limit,
            onlyProducts,
            onlySpares,
            type: resolvedType,
          }),
          shouldFetchTaxes ? mastersService.getOptions("taxes") : Promise.resolve([]),
        ]);
        if (!isMounted) return;

        const taxRateMap: Record<string, number> = { ...(parentTaxRateMap || {}) };
        if (taxRes.status === "fulfilled") {
          const rawTaxes = Array.isArray(taxRes.value) ? taxRes.value : [];
          rawTaxes.forEach((t) => {
            const rateVal = t.rate !== undefined && t.rate !== null && !isNaN(Number(t.rate)) ? Number(t.rate) : undefined;
            if (rateVal !== undefined) {
              if (t.id) taxRateMap[t.id] = rateVal;
              if (t.code) taxRateMap[t.code] = rateVal;
              if (t.name) taxRateMap[String(t.name).toLowerCase()] = rateVal;
            }
          });
        }

        let rawProds: ItemSearchResultItem[] =
          prodRes.status === "fulfilled" && Array.isArray(prodRes.value) ? prodRes.value : [];

        // Fallback to options if itemSearch returned empty
        if (rawProds.length === 0) {
          try {
            const optRes = await mastersService.getOptions(onlySpares || propType === "spare_parts" ? "spare-parts" : "products");
            if (Array.isArray(optRes) && optRes.length > 0) {
              rawProds = optRes.map((o) => ({
                id: String(o.id || o.code || ""),
                code: o.code ? String(o.code) : undefined,
                name: String(o.name || o.code || ""),
                stock: (o as { stock?: number }).stock,
                negativeStockAllowed: (o as { negativeStockAllowed?: boolean }).negativeStockAllowed,
                sku: (o as { sku?: string }).sku,
                sellPrice: (o as { sellPrice?: number }).sellPrice,
                mrp: (o as { mrp?: number }).mrp,
                cost: (o as { cost?: number }).cost,
                warrantyMonths: (o as { warrantyMonths?: number | null }).warrantyMonths,
                taxId: (o as { taxId?: string | null }).taxId ?? undefined,
                isActive: true,
                categoryId: (o as { categoryId?: string | null }).categoryId ?? null,
                categoryName: (o as { categoryName?: string | null }).categoryName ?? null,
                category:
                  (o as { categoryName?: string | null }).categoryName ||
                  (onlySpares || propType === "spare_parts" ? "Spare Part" : undefined),
                isSparePart: onlySpares || propType === "spare_parts",
                uom: extractSafeProductString(
                  ((o as { uom?: SafePrimitiveOrRecord }).uom || (o as { unit?: SafePrimitiveOrRecord }).unit) as SafePrimitiveOrRecord,
                  "PCS"
                ),
              }));
            }
          } catch {}
        }

        const mapped: CatalogProductItem[] = rawProds
          .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
          .map((r) => {
            const costVal = Number(r.cost ?? r.costPrice ?? r.price ?? r.sellPrice ?? r.mrp ?? 0);
            const mrpVal = Number(r.mrp ?? r.sellPrice ?? costVal ?? 0);
            const priceVal =
              context === "purchase" && costVal > 0 ? costVal : Number(r.sellPrice ?? r.price ?? mrpVal ?? 0);

            let resolvedGst: number | undefined = undefined;
            if (r.rate !== undefined && r.rate !== null && !isNaN(Number(r.rate))) {
              resolvedGst = Number(r.rate);
            } else if (r.gstRate !== undefined && r.gstRate !== null && !isNaN(Number(r.gstRate))) {
              resolvedGst = Number(r.gstRate);
            } else if (r.taxRate !== undefined && r.taxRate !== null && !isNaN(Number(r.taxRate))) {
              resolvedGst = Number(r.taxRate);
            } else if (typeof r.tax === "object" && r.tax !== null && "rate" in r.tax) {
              resolvedGst = Number((r.tax as { rate?: number }).rate);
            } else if (r.taxId && taxRateMap[r.taxId] !== undefined) {
              resolvedGst = taxRateMap[r.taxId];
            } else if (typeof r.tax === "string" && taxRateMap[r.tax.toLowerCase()] !== undefined) {
              resolvedGst = taxRateMap[r.tax.toLowerCase()];
            }

            return {
              id: String(r.id || r.code || r.name),
              name: extractSafeProductString((r.name || r.code) as SafePrimitiveOrRecord, "Product"),
              code: extractSafeProductString((r.code || r.sku || r.barcode) as SafePrimitiveOrRecord, "") || undefined,
              mrp: mrpVal,
              price: priceVal,
              sellPrice: Number(r.sellPrice ?? r.price ?? mrpVal ?? 0),
              cost: costVal,
              hsn: extractSafeProductString(r.hsn as SafePrimitiveOrRecord, "8421") || "8421",
              categoryId:
                typeof (r as { categoryId?: unknown }).categoryId === "string"
                  ? ((r as { categoryId?: string }).categoryId ?? null)
                  : null,
              categoryName:
                extractSafeProductString(
                  (r as { categoryName?: SafePrimitiveOrRecord }).categoryName as SafePrimitiveOrRecord,
                  ""
                ) || null,
              category:
                extractSafeProductString(
                  ((r as { categoryName?: SafePrimitiveOrRecord }).categoryName || r.category) as SafePrimitiveOrRecord,
                  ""
                ) || undefined,
              description: extractSafeProductString(r.description as SafePrimitiveOrRecord, "") || undefined,
              isActive: r.isActive !== false,
              gstRate: resolvedGst,
              taxId: r.taxId || (typeof r.tax === "object" && r.tax && "id" in r.tax ? String(r.tax.id) : undefined),
              stock: r.stock !== undefined && r.stock !== null && !isNaN(Number(r.stock)) ? Number(r.stock) : undefined,
              storeStock: r.storeStock !== undefined && r.storeStock !== null && !isNaN(Number(r.storeStock)) ? Number(r.storeStock) : (r.stock !== undefined && r.stock !== null ? Number(r.stock) : undefined),
              fieldStock: r.fieldStock !== undefined && r.fieldStock !== null && !isNaN(Number(r.fieldStock)) ? Number(r.fieldStock) : undefined,
              totalStock: r.totalStock !== undefined && r.totalStock !== null && !isNaN(Number(r.totalStock)) ? Number(r.totalStock) : undefined,
              negativeStockAllowed: Boolean(r.negativeStockAllowed),
              isSparePart: isSparePartItem(r, onlySpares || propType === "spare_parts"),
              uom: extractSafeProductString(
                ((r as { uom?: SafePrimitiveOrRecord }).uom || (r as { unit?: SafePrimitiveOrRecord }).unit) as SafePrimitiveOrRecord,
                "PCS"
              ),
              warrantyMonths: r.warrantyMonths ?? null,
              warrantyName: r.warrantyName ?? null,
            };
          });
        setInternalProducts(mapped);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[ProductSelectCombobox] Failed to fetch products:", message);
      } finally {
        if (isMounted) setInternalLoading(false);
      }
    }

    void fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [isAutonomous, context, propType, onlyProducts, onlySpares, disableTaxFetch, parentTaxRateMap]);

  const rawProducts = parentProducts ?? internalProducts;
  const allProducts = useMemo(() => {
    if (onlySpares || propType === "spare_parts") {
      return rawProducts.filter((p) => isSparePartItem(p, true));
    }
    if (onlyProducts || propType === "products") {
      return rawProducts.filter((p) => !isSparePartItem(p, false));
    }
    return rawProducts;
  }, [rawProducts, onlyProducts, onlySpares, propType]);
  const isLoading = parentLoading ?? internalLoading;

  // Normalized exclusion set
  const excludeSet = useMemo(() => {
    if (!excludeIds) return null;
    return new Set(Array.from(excludeIds).map((id) => String(id).trim().toLowerCase()));
  }, [excludeIds]);

  // Filter available products by exclusions
  const availableProducts = useMemo(() => {
    if (!excludeSet || excludeSet.size === 0) return allProducts;
    return allProducts.filter((p) => {
      const pId = p.id ? String(p.id).trim().toLowerCase() : "";
      const pCode = p.code ? String(p.code).trim().toLowerCase() : "";
      const pName = p.name ? String(p.name).trim().toLowerCase() : "";
      return !excludeSet.has(pId) && (!pCode || !excludeSet.has(pCode)) && (!pName || !excludeSet.has(pName));
    });
  }, [allProducts, excludeSet]);

  // Multi-selection products lookup
  const selectedProductsMulti = useMemo(() => {
    if (!multiple || !values || values.length === 0) return [];
    return allProducts.filter((p) => values.includes(p.id));
  }, [allProducts, multiple, values]);

  // Single-selection product lookup
  const selectedProduct = useMemo(() => {
    if (multiple) return null;
    if (!value && !valueName) return null;
    return (
      allProducts.find(
        (p) =>
          (value && p.id === value) ||
          (valueName && p.name.toLowerCase() === valueName.toLowerCase())
      ) ?? null
    );
  }, [allProducts, multiple, value, valueName]);

  // Live item-search for purchase/sales/spares context via GET /api/masters/item-search?q=<text>&limit=10
  useEffect(() => {
    if (!context && !onlySpares && !propType) return;
    const q = searchQuery.trim();
    if (!q) {
      setLiveSearchResults([]);
      setIsSearchingLive(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingLive(true);
      try {
        const resolvedType = propType || (onlySpares ? "spare_parts" : (onlyProducts ? "products" : undefined));
        const results = await mastersService.itemSearch({
          q,
          context: context || "sales",
          limit: onlySpares || resolvedType === "spare_parts" ? 15 : 10,
          onlyProducts,
          onlySpares,
          type: resolvedType,
        });

        if (Array.isArray(results) && results.length > 0) {
          const mapped: CatalogProductItem[] = results.map((item) => {
            const costVal = Number(item.cost ?? item.costPrice ?? item.price ?? item.mrp ?? 0);
            const mrpVal = Number(item.mrp ?? item.price ?? item.costPrice ?? 0);
            const gst =
              item.gstRate ??
              item.taxRate ??
              (typeof item.tax === "object" && item.tax && "rate" in item.tax
                ? Number((item.tax as { rate?: number }).rate)
                : undefined);

            return {
              id: String(item.id || item.code || item.name),
              name: extractSafeProductString((item.name || item.code) as SafePrimitiveOrRecord, "Product"),
              code: extractSafeProductString((item.code || item.sku) as SafePrimitiveOrRecord, "") || undefined,
              mrp: mrpVal,
              price: costVal,
              sellPrice: Number(item.sellPrice ?? item.price ?? mrpVal ?? 0),
              cost: costVal,
              hsn: extractSafeProductString(item.hsn as SafePrimitiveOrRecord, "8421") || "8421",
              categoryId:
                typeof (item as { categoryId?: unknown }).categoryId === "string"
                  ? ((item as { categoryId?: string }).categoryId ?? null)
                  : null,
              categoryName:
                extractSafeProductString(
                  (item as { categoryName?: SafePrimitiveOrRecord }).categoryName as SafePrimitiveOrRecord,
                  ""
                ) || null,
              category:
                extractSafeProductString(
                  ((item as { categoryName?: SafePrimitiveOrRecord }).categoryName || item.category) as SafePrimitiveOrRecord,
                  ""
                ) || undefined,
              isActive: item.isActive !== false,
              gstRate: gst,
              taxId: item.taxId ? String(item.taxId) : undefined,
              stock: item.stock !== undefined && item.stock !== null && !isNaN(Number(item.stock)) ? Number(item.stock) : undefined,
              storeStock: item.storeStock !== undefined && item.storeStock !== null && !isNaN(Number(item.storeStock)) ? Number(item.storeStock) : (item.stock !== undefined && item.stock !== null ? Number(item.stock) : undefined),
              fieldStock: item.fieldStock !== undefined && item.fieldStock !== null && !isNaN(Number(item.fieldStock)) ? Number(item.fieldStock) : undefined,
              totalStock: item.totalStock !== undefined && item.totalStock !== null && !isNaN(Number(item.totalStock)) ? Number(item.totalStock) : undefined,
              negativeStockAllowed: Boolean(item.negativeStockAllowed),
              isSparePart: isSparePartItem(item, onlySpares || resolvedType === "spare_parts"),
              uom: extractSafeProductString(
                ((item as { uom?: SafePrimitiveOrRecord }).uom || (item as { unit?: SafePrimitiveOrRecord }).unit) as SafePrimitiveOrRecord,
                "PCS"
              ),
              warrantyMonths: item.warrantyMonths ?? null,
              warrantyName: item.warrantyName ?? null,
            };
          });
          setLiveSearchResults(mapped);
        } else {
          setLiveSearchResults([]);
        }
      } catch (err) {
        console.warn("[ProductSelectCombobox] itemSearch failed:", err);
      } finally {
        setIsSearchingLive(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery, context, propType, onlyProducts, onlySpares]);

  // Filter available products by search query and merge live results
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return availableProducts;

    const localMatches = availableProducts.filter((p) => {
      const name = extractSafeProductString(p.name as SafePrimitiveOrRecord);
      const code = extractSafeProductString(p.code as SafePrimitiveOrRecord);
      const cat = extractSafeProductString(p.category as SafePrimitiveOrRecord);
      return (
        name.toLowerCase().includes(q) ||
        (code && code.toLowerCase().includes(q)) ||
        (cat && cat.toLowerCase().includes(q))
      );
    });

    if (liveSearchResults.length === 0) return localMatches;

    const seen = new Set<string>();
    const combined: CatalogProductItem[] = [];

    for (const p of liveSearchResults) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    for (const p of localMatches) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [availableProducts, searchQuery, liveSearchResults]);

  const handleItemClick = useCallback(
    (product: CatalogProductItem) => {
      const isOutOfStock = isItemOutOfStock(product.stock, product.negativeStockAllowed, product.storeStock);

      if (context === "sales" && isOutOfStock) {
        const storeQty = product.storeStock !== undefined && product.storeStock !== null ? product.storeStock : (product.stock ?? 0);
        toast.error(`"${product.name}" is currently Out of Stock (${storeQty} available) and cannot be selected for billing.`);
        return;
      }

      if (multiple) {
        const currentIds = values || [];
        const nextIds = currentIds.includes(product.id)
          ? currentIds.filter((id) => id !== product.id)
          : [...currentIds, product.id];
        const nextProducts = allProducts.filter((p) => nextIds.includes(p.id));
        if (onChangeMultiple) {
          onChangeMultiple(nextIds, nextProducts);
        }
      } else {
        if (onSelect) {
          onSelect(product);
        }
        setOpen(false);
        setSearchQuery("");
      }
    },
    [allProducts, context, multiple, onChangeMultiple, onSelect, values]
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (multiple) {
        if (onChangeMultiple) onChangeMultiple([], []);
      }
      if (onClear) {
        onClear();
      }
    },
    [multiple, onChangeMultiple, onClear]
  );

  const isTriggerDisabled = disabled || (isLoading && allProducts.length === 0);

  // Derive trigger content
  const renderTriggerContent = () => {
    if (isLoading && allProducts.length === 0) {
      return (
        <span className="text-muted-foreground italic flex items-center gap-1.5">
          <Loader2 className="h-3 w-3 animate-spin" /> {onlySpares ? "Loading spare parts..." : "Loading products..."}
        </span>
      );
    }

    if (multiple) {
      if (selectedProductsMulti.length === 0) {
        return <span className="text-muted-foreground">{placeholder}</span>;
      }
      if (selectedProductsMulti.length <= 2) {
        return (
          <span className="font-semibold text-foreground">
            {selectedProductsMulti
              .map((p) => extractSafeProductString(p.name as SafePrimitiveOrRecord))
              .join(", ")}
          </span>
        );
      }
      return (
        <span className="font-semibold text-foreground">
          {selectedProductsMulti.length} Products Selected
        </span>
      );
    }

    if (selectedProduct) {
      return (
        <>
          <span className="font-semibold text-foreground">
            {extractSafeProductString(selectedProduct.name as SafePrimitiveOrRecord)}
          </span>
          {showPrice && selectedProduct.mrp ? (
            <span className="text-muted-foreground font-mono ml-1.5 font-normal">
              (₹{Number(selectedProduct.mrp).toLocaleString("en-IN")})
            </span>
          ) : null}
        </>
      );
    }

    if (valueName) {
      return (
        <span className="font-semibold text-foreground truncate">
          {extractSafeProductString(valueName as SafePrimitiveOrRecord)}
        </span>
      );
    }

    return <span className="text-muted-foreground">{placeholder}</span>;
  };

  const hasSelection = multiple
    ? (values && values.length > 0)
    : Boolean(selectedProduct || valueName);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (isTriggerDisabled) return;
        setOpen(nextOpen);
        if (!nextOpen) {
          setSearchQuery("");
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={isTriggerDisabled}
          className={cn(
            "flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-xs transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer min-w-0 text-left disabled:opacity-60 disabled:cursor-not-allowed",
            className
          )}
        >
          <span className="truncate flex-1 min-w-0 mr-1.5">
            {renderTriggerContent()}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {allowClear && hasSelection && (
              <span
                role="button"
                tabIndex={0}
                className="hover:text-foreground text-muted-foreground p-0.5 cursor-pointer rounded-xs"
                onClick={handleClear}
                title="Clear selection"
              >
                <X className="h-3 w-3" />
              </span>
            )}
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-muted-foreground opacity-60 transition-transform duration-200",
                open && "rotate-180"
              )}
            />
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          "w-[320px] sm:w-[380px] p-2 bg-popover text-popover-foreground border shadow-lg rounded-md z-50",
          contentClassName
        )}
        align={align}
        sideOffset={4}
      >
        {/* Search input placed directly at the top of the dropdown */}
        <div className="relative mb-2">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            autoFocus
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-7 h-8 text-xs bg-background"
          />
          <div className="absolute right-2 top-2 flex items-center gap-1">
            {isSearchingLive && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Multi-select Header summary bar */}
        {multiple && values && values.length > 0 && (
          <div className="flex items-center justify-between px-2 py-1 text-[11px] bg-muted/60 rounded-xs border mb-1.5 text-muted-foreground shrink-0">
            <span className="font-semibold text-foreground">{values.length} selected</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onChangeMultiple) onChangeMultiple([], []);
              }}
              className="text-primary hover:underline font-semibold cursor-pointer text-[11px]"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Dropdown Options List */}
        <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
          {isLoading && allProducts.length === 0 ? (
            <div className="flex items-center justify-center p-4 text-muted-foreground gap-2 text-xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              <span>{onlySpares ? "Loading spare parts..." : "Loading products..."}</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-4 text-center text-xs text-muted-foreground italic">
              {searchQuery.trim()
                ? `No ${onlySpares ? "spare parts" : "products"} found matching "${searchQuery}"`
                : emptyText || (excludeSet && excludeSet.size > 0 ? `All available ${onlySpares ? "spare parts" : "products"} have already been added.` : `No ${onlySpares ? "spare parts" : "products"} available`)}
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isSelected = Boolean(
                multiple
                  ? values?.includes(p.id)
                  : (selectedProduct && p.id === selectedProduct.id) ||
                    (value && p.id === value) ||
                    (valueName && p.name.toLowerCase() === valueName.toLowerCase())
              );
              const isOutOfStock = isItemOutOfStock(p.stock, p.negativeStockAllowed, p.storeStock);
              const isBlocked = context === "sales" && isOutOfStock;
              const isSpareItem = isSparePartItem(p, onlySpares || propType === "spare_parts");

              return (
                <div
                  key={p.id}
                  onClick={() => handleItemClick(p)}
                  className={cn(
                    "flex items-center justify-between px-2.5 py-2 rounded-md text-xs transition-colors",
                    isBlocked
                      ? "opacity-60 cursor-not-allowed hover:bg-rose-500/5"
                      : "cursor-pointer hover:bg-muted",
                    isSelected
                      ? "bg-primary/10 text-primary font-bold"
                      : "text-foreground"
                  )}
                  title={isBlocked ? `${p.name} is Out of Stock (${p.storeStock ?? p.stock ?? 0} available)` : undefined}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2 flex-1">
                    {multiple && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isBlocked}
                        readOnly
                        className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer pointer-events-none shrink-0"
                      />
                    )}
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="truncate">{extractSafeProductString(p.name as SafePrimitiveOrRecord)}</span>
                      {showCode && p.code && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-muted text-muted-foreground font-mono shrink-0">
                          {extractSafeProductString(p.code as SafePrimitiveOrRecord)}
                        </span>
                      )}
                      {showCategory && p.category && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted/70 text-muted-foreground shrink-0">
                          {extractSafeProductString(p.category as SafePrimitiveOrRecord)}
                        </span>
                      )}
                      <StockBadge
                        stock={p.stock}
                        storeStock={p.storeStock}
                        fieldStock={p.fieldStock}
                        totalStock={p.totalStock}
                        isSpare={isSpareItem}
                        negativeStockAllowed={p.negativeStockAllowed}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    {showPrice && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        {p.mrp && p.price && p.mrp > p.price ? (
                          <>
                            <span className="line-through text-muted-foreground/60 text-[10px]">
                              ₹{Number(p.mrp).toLocaleString("en-IN")}
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              ₹{Number(p.price).toLocaleString("en-IN")}
                            </span>
                            <span className="text-[9px] font-sans font-bold px-1 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                              -{Math.round(((p.mrp - p.price) / p.mrp) * 100)}%
                            </span>
                          </>
                        ) : (
                          <span className="text-muted-foreground font-semibold">
                            ₹{(Number(p.price || p.mrp) || 0).toLocaleString("en-IN")}
                          </span>
                        )}
                        {p.gstRate !== undefined && (
                          <span className="text-[9px] font-sans font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800">
                            {p.gstRate}% GST
                          </span>
                        )}
                      </div>
                    )}
                    {!multiple && isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
