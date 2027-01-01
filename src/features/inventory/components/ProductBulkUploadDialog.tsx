import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  Info,
  Layers,
  Loader2,
  MinusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mastersService } from "@/features/masters/services/masters.service";
import type { CreateMasterInput, MasterRecord, MasterResourceKey } from "@/types/masters.types";

const MASTER_PAGE_LIMIT = 100;

async function fetchAllMasterRecords(resource: MasterResourceKey): Promise<MasterRecord[]> {
  const first = await mastersService.list(resource, { page: 1, limit: MASTER_PAGE_LIMIT });
  const rows: MasterRecord[] = Array.isArray(first?.data) ? [...first.data] : [];
  const totalPages = Math.min(Number(first?.totalPages ?? 1), 10);
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        mastersService.list(resource, { page: i + 2, limit: MASTER_PAGE_LIMIT }),
      ),
    );
    for (const pageRes of rest) {
      if (Array.isArray(pageRes?.data)) rows.push(...pageRes.data);
    }
  }
  return rows;
}

export const PRODUCT_BULK_TEMPLATE_FILENAME = "product_bulk_upload_template.csv";
export const PRODUCT_MASTER_REF_FILENAME = "product_master_reference.csv";

export const PRODUCT_TEMPLATE_HEADERS = [
  "Product Name",
  "Category",
  "Unit",
  "Brand",
  "Color",
  "Tax",
  "Warranty",
  "Warranty Type",
  "Compatible Spares",
  "SKU",
  "Barcode Option",
  "Barcode",
  "HSN",
  "MRP",
  "Selling Price",
  "Cost",
  "Stock",
  "Reorder Level",
  "Allow Negative Stock",
  "Installation Required",
  "Annual Service Required",
  "Referral Commission Enabled",
  "Referral Reward Type",
  "Referral Reward Value",
  "Description",
] as const;

function csvEscape(val: string): string {
  if (/[",\n\r]/.test(val)) return `"${val.replace(/"/g, '""')}"`;
  return val;
}

function triggerCsvDownload(content: string, filename: string): void {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadProductBulkTemplate(): void {
  const sample = [
    "RO Purifier Pro",
    "Water Purifier",
    "PCS",
    "Kent",
    "White",
    "18%",
    "1 Year",
    "Manufacturer Warranty",
    "Sediment Filter:1:6; Carbon Filter:1:6",
    "RO-PRO-001",
    "auto",
    "",
    "8421",
    "15000",
    "12999",
    "9500",
    "10",
    "2",
    "No",
    "Yes",
    "Yes",
    "No",
    "Fixed Amount",
    "0",
    "Sample RO purifier product row",
  ];
  const csv = [
    PRODUCT_TEMPLATE_HEADERS.map(csvEscape).join(","),
    sample.map(csvEscape).join(","),
  ].join("\n");
  triggerCsvDownload(csv, PRODUCT_BULK_TEMPLATE_FILENAME);
  toast.success("Product Bulk Upload CSV template downloaded!");
}

export async function downloadProductMasterReference(): Promise<void> {
  try {
    const [cats, brands, colors, taxes, units, warranties, warrantyTypes, spares] =
      await Promise.all([
        fetchAllMasterRecords("product-categories"),
        fetchAllMasterRecords("brands"),
        fetchAllMasterRecords("colors"),
        fetchAllMasterRecords("taxes"),
        fetchAllMasterRecords("units"),
        fetchAllMasterRecords("warranties"),
        fetchAllMasterRecords("warranty-types"),
        fetchAllMasterRecords("spare-parts"),
      ]);

    const cols = [
      cats.map((r) => r.name),
      brands.map((r) => r.name),
      colors.map((r) => r.name),
      taxes.map((r) => {
        const rate = (r as MasterRecord & { rate?: number }).rate;
        return rate !== undefined ? `${r.name} (${rate}%)` : r.name;
      }),
      units.map((r) => r.name),
      warranties.map((r) => r.name),
      warrantyTypes.map((r) => r.name),
      spares.map((r) => r.name),
    ];
    const maxLen = Math.max(1, ...cols.map((c) => c.length));
    const headers = [
      "Categories (Required)",
      "Units (Required)",
      "Brands",
      "Colors",
      "Taxes",
      "Warranties",
      "Warranty Types",
      "Spare Parts",
    ];
    const orderedCols = [cols[0], cols[4], cols[1], cols[2], cols[3], cols[5], cols[6], cols[7]];
    const lines = [headers.join(",")];
    for (let i = 0; i < maxLen; i++) {
      lines.push(orderedCols.map((c) => csvEscape(c[i] ?? "")).join(","));
    }
    triggerCsvDownload(lines.join("\n"), PRODUCT_MASTER_REF_FILENAME);
    toast.success("Master values reference CSV downloaded!");
  } catch {
    toast.error("Could not load master values for reference sheet.");
  }
}

function parseCsvLines(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normKey(v: string): string {
  return v.trim().toLowerCase().replace(/[^a-z0-9%]/g, "");
}

function parseBool(raw: string, fallback: boolean): boolean {
  const v = raw.trim().toLowerCase();
  if (!v) return fallback;
  if (["yes", "y", "true", "1"].includes(v)) return true;
  if (["no", "n", "false", "0"].includes(v)) return false;
  return fallback;
}

function parseNonNegNumber(raw: string): { valid: boolean; value: number } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: 0 };
  const n = Number(trimmed.replace(/[,₹\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) return { valid: false, value: 0 };
  return { valid: true, value: n };
}

function parseDurationMonthsSimple(text?: string | null): number | null {
  if (!text) return null;
  const s = text.toLowerCase().trim();
  const yr = s.match(/(\d+)\s*(?:year|yr)s?/i);
  if (yr) return Number(yr[1]) * 12;
  const mo = s.match(/(\d+)\s*(?:month|mo)s?/i);
  if (mo) return Number(mo[1]);
  const n = s.match(/\d+/);
  return n ? Number(n[0]) : null;
}

function getRecordId(r: MasterRecord, fallbackKey: string): string {
  const rec = r as MasterRecord & Record<string, unknown>;
  return String(rec[fallbackKey] || rec.id || "");
}

function findMasterMatch(
  raw: string,
  list: MasterRecord[],
  idKey: string,
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const low = trimmed.toLowerCase();
  const exact = list.find(
    (r) =>
      r.name?.trim().toLowerCase() === low ||
      r.code?.trim().toLowerCase() === low,
  );
  return exact ? getRecordId(exact, idKey) : null;
}

function findTaxMatch(raw: string, list: MasterRecord[]): string | null {
  const byName = findMasterMatch(raw, list, "taxId");
  if (byName) return byName;
  const cleaned = raw.replace(/gst|tax|%/gi, "").trim();
  const num = Number(cleaned);
  if (!cleaned || !Number.isFinite(num)) return null;
  const match = list.find((r) => {
    const rate = Number((r as MasterRecord & { rate?: number }).rate);
    return Number.isFinite(rate) && rate === num;
  });
  return match ? getRecordId(match, "taxId") : null;
}

function getCategoryDefaults(
  categoryId: string | null,
  categories: MasterRecord[],
  taxes: MasterRecord[],
): { hsn: string; taxId: string | null } {
  if (!categoryId) return { hsn: "", taxId: null };
  const cat = categories.find((c) => getRecordId(c, "productCategoryId") === categoryId);
  if (!cat) return { hsn: "", taxId: null };
  const rec = cat as MasterRecord & {
    hsn?: string | null;
    taxId?: string | null;
    taxName?: string | null;
    taxRate?: number | null;
    meta?: Record<string, unknown>;
  };
  const hsn = String(rec.hsn || rec.meta?.hsn || "").trim();
  const rawTaxId = String(rec.taxId || rec.meta?.taxId || "").trim();
  const rawTaxName = String(rec.taxName || rec.meta?.taxName || "").trim();
  const rawTaxRate = rec.taxRate ?? rec.meta?.taxRate;

  let resolvedTaxId: string | null = null;
  if (rawTaxId) {
    const exact = taxes.find((t) => getRecordId(t, "taxId") === rawTaxId);
    resolvedTaxId = exact ? getRecordId(exact, "taxId") : rawTaxId;
  }
  if (!resolvedTaxId && rawTaxName) {
    resolvedTaxId = findTaxMatch(rawTaxName, taxes);
  }
  if (!resolvedTaxId && rawTaxRate !== undefined && rawTaxRate !== null && rawTaxRate !== "") {
    const rateNum = Number(rawTaxRate);
    if (Number.isFinite(rateNum)) {
      const match = taxes.find((t) => {
        const rate = Number((t as MasterRecord & { rate?: number }).rate);
        return Number.isFinite(rate) && rate === rateNum;
      });
      if (match) resolvedTaxId = getRecordId(match, "taxId");
    }
  }
  return { hsn, taxId: resolvedTaxId };
}

function findWarrantyMatch(
  raw: string,
  list: MasterRecord[],
): { id: string; months: number | null } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const low = trimmed.toLowerCase();
  const compact = low.replace(/\s+/g, "");
  const match = list.find((r) => {
    const rec = r as MasterRecord & { duration?: string | null };
    return (
      r.name?.trim().toLowerCase() === low ||
      r.name?.trim().toLowerCase().replace(/\s+/g, "") === compact ||
      r.code?.trim().toLowerCase() === low ||
      rec.duration?.trim().toLowerCase() === low ||
      rec.duration?.trim().toLowerCase().replace(/\s+/g, "") === compact
    );
  });
  if (!match) return null;
  const dur = (match as MasterRecord & { duration?: string | null }).duration;
  return {
    id: getRecordId(match, "warrantyId"),
    months: parseDurationMonthsSimple(dur || match.name),
  };
}

function parseSparesInput(
  raw: string,
  spareList: MasterRecord[],
): Array<[string, number, number]> {
  if (!raw.trim()) return [];
  const entries = raw
    .split(/[;+]+/)
    .map((e) => e.trim())
    .filter(Boolean);
  const result: Array<[string, number, number]> = [];
  for (const entry of entries) {
    const [partRaw, qtyRaw, warRaw] = entry.split(":").map((s) => s.trim());
    if (!partRaw) continue;
    const matchedId = findMasterMatch(partRaw, spareList, "sparePartId");
    const qty = Math.max(1, Math.floor(Number(qtyRaw) || 1));
    const war = Math.max(0, Math.floor(Number(warRaw) || 0));
    result.push([matchedId || partRaw, qty, war]);
  }
  return result;
}

type ProductRowStatus = "ready" | "needs_mapping" | "duplicate" | "error";

interface MasterCatalogBundle {
  categories: MasterRecord[];
  units: MasterRecord[];
  brands: MasterRecord[];
  colors: MasterRecord[];
  taxes: MasterRecord[];
  warranties: MasterRecord[];
  warrantyTypes: MasterRecord[];
  spares: MasterRecord[];
  existingProducts: MasterRecord[];
}

interface ParsedProductRow {
  id: string;
  rowNum: number;
  name: string;
  rawCategory: string;
  rawUnit: string;
  rawBrand: string;
  rawColor: string;
  rawTax: string;
  rawWarranty: string;
  rawWarrantyType: string;
  categoryId: string | null;
  unitId: string | null;
  brandId: string | null;
  colorId: string | null;
  taxId: string | null;
  warrantyId: string | null;
  warrantyMonths: number | null;
  warrantyTypeId: string | null;
  spares: Array<[string, number, number]>;
  sku: string;
  barcodeOption: "auto" | "manual";
  barcode: string;
  hsn: string;
  mrp: number;
  sellPrice: number;
  cost: number;
  stock: number;
  reorderLevel: number;
  negativeStockAllowed: boolean;
  installationRequired: boolean;
  serviceRequired: boolean;
  referralCommissionEnabled: boolean;
  referralRewardType: "Fixed Amount" | "Percentage";
  referralRewardValue: number;
  description: string;
  hardErrors: string[];
  isDuplicate: boolean;
  duplicateReason?: string;
  include: boolean;
}

function evaluateRowStatus(row: ParsedProductRow): ProductRowStatus {
  if (row.hardErrors.length > 0) return "error";
  if (row.isDuplicate) return "duplicate";
  const missingReq = !row.categoryId || !row.unitId;
  const unmatchedOpt =
    (row.rawBrand && !row.brandId) ||
    (row.rawColor && !row.colorId) ||
    (row.rawTax && !row.taxId) ||
    (row.rawWarranty && !row.warrantyId) ||
    (row.rawWarrantyType && !row.warrantyTypeId);
  if (missingReq || unmatchedOpt) return "needs_mapping";
  return "ready";
}

interface ProductBulkUploadDialogProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void | Promise<unknown>;
}

export function ProductBulkUploadDialog({
  open,
  onClose,
  onImported,
}: ProductBulkUploadDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [step, setStep] = useState<"upload" | "preview">("upload");
  const [searchQuery, setSearchQuery] = useState("");
  const [defaultCategoryId, setDefaultCategoryId] = useState("");
  const [defaultUnitId, setDefaultUnitId] = useState("");
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [catalog, setCatalog] = useState<MasterCatalogBundle>({
    categories: [],
    units: [],
    brands: [],
    colors: [],
    taxes: [],
    warranties: [],
    warrantyTypes: [],
    spares: [],
    existingProducts: [],
  });
  const [rows, setRows] = useState<ParsedProductRow[]>([]);
  const [filterTab, setFilterTab] = useState<"all" | "ready" | "mapping" | "duplicate" | "error">("all");
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (!open) {
      setFileName("");
      setFileSize("");
      setStep("upload");
      setSearchQuery("");
      setDefaultCategoryId("");
      setDefaultUnitId("");
      setRows([]);
      setFilterTab("all");
      setProgressText("");
      setDragActive(false);
      return;
    }
    let active = true;
    setLoadingMasters(true);
    Promise.all([
      fetchAllMasterRecords("product-categories"),
      fetchAllMasterRecords("units"),
      fetchAllMasterRecords("brands"),
      fetchAllMasterRecords("colors"),
      fetchAllMasterRecords("taxes"),
      fetchAllMasterRecords("warranties"),
      fetchAllMasterRecords("warranty-types"),
      fetchAllMasterRecords("spare-parts"),
      fetchAllMasterRecords("products"),
    ])
      .then(([cats, units, brands, colors, taxes, warranties, warrantyTypes, spares, existingProducts]) => {
        if (!active) return;
        setCatalog({
          categories: cats,
          units: units,
          brands: brands,
          colors: colors,
          taxes: taxes,
          warranties: warranties,
          warrantyTypes: warrantyTypes,
          spares: spares,
          existingProducts: existingProducts,
        });
      })
      .catch(() => {
        if (active) toast.error("Failed to load master dropdowns for validation.");
      })
      .finally(() => {
        if (active) setLoadingMasters(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const existingLookup = useMemo(() => {
    const names = new Set<string>();
    const skus = new Set<string>();
    const barcodes = new Set<string>();
    for (const p of catalog.existingProducts) {
      if (p.name) names.add(p.name.trim().toLowerCase());
      const rec = p as MasterRecord & { sku?: string | null; barcode?: string | null };
      if (rec.sku) skus.add(String(rec.sku).trim().toLowerCase());
      if (rec.barcode) barcodes.add(String(rec.barcode).trim().toLowerCase());
    }
    return { names, skus, barcodes };
  }, [catalog.existingProducts]);

  const processCsvText = (text: string, uploadedName: string) => {
    const csvRows = parseCsvLines(text);
    if (csvRows.length < 2) {
      toast.error("CSV must contain a header row and at least one product row.");
      return;
    }

    const headerMap = new Map<string, number>();
    csvRows[0].forEach((h, i) => headerMap.set(normKey(h), i));
    const col = (r: string[], ...aliases: string[]): string => {
      for (const a of aliases) {
        const idx = headerMap.get(normKey(a));
        if (idx !== undefined && r[idx] !== undefined) return r[idx].trim();
      }
      return "";
    };

    const seenNames = new Set<string>();
    const seenSkus = new Set<string>();
    const seenBarcodes = new Set<string>();
    const parsed: ParsedProductRow[] = [];

    for (let i = 1; i < csvRows.length; i++) {
      const r = csvRows[i];
      const name = col(r, "Product Name", "Name", "Product");
      const rawCategory = col(r, "Category", "Product Category");
      const rawUnit = col(r, "Unit", "UOM");
      const rawBrand = col(r, "Brand");
      const rawColor = col(r, "Color");
      const rawTax = col(r, "Tax", "GST", "Tax Rate");
      const rawWarranty = col(r, "Warranty");
      const rawWarrantyType = col(r, "Warranty Type");
      const rawSpares = col(r, "Compatible Spares", "Spares");
      const sku = col(r, "SKU");
      const rawBarcodeOpt = col(r, "Barcode Option").toLowerCase();
      const barcodeOption: "auto" | "manual" = rawBarcodeOpt === "manual" ? "manual" : "auto";
      const barcode = col(r, "Barcode");
      const hsn = col(r, "HSN");
      const description = col(r, "Description");

      const mrpRes = parseNonNegNumber(col(r, "MRP"));
      const sellRes = parseNonNegNumber(col(r, "Selling Price", "Sale Price", "Price"));
      const costRes = parseNonNegNumber(col(r, "Cost", "Purchase Price"));
      const stockRes = parseNonNegNumber(col(r, "Stock", "Opening Stock"));
      const reorderRes = parseNonNegNumber(col(r, "Reorder Level", "Reorder"));
      const rewardValRes = parseNonNegNumber(col(r, "Referral Reward Value", "Referral Value"));

      const rawRewardType = col(r, "Referral Reward Type", "Reward Type").toLowerCase();
      const referralRewardType: "Fixed Amount" | "Percentage" =
        rawRewardType.includes("percent") || rawRewardType === "%"
          ? "Percentage"
          : "Fixed Amount";

      const hardErrors: string[] = [];
      if (!name) hardErrors.push("Product name is required");
      if (barcodeOption === "manual" && !barcode) hardErrors.push("Barcode required for manual mode");
      if (hsn.length > 15) hardErrors.push("HSN max 15 chars");
      if (!mrpRes.valid) hardErrors.push("Invalid MRP");
      if (!sellRes.valid) hardErrors.push("Invalid Selling Price");
      if (!costRes.valid) hardErrors.push("Invalid Cost");
      if (!stockRes.valid) hardErrors.push("Invalid Stock");
      if (!reorderRes.valid) hardErrors.push("Invalid Reorder Level");
      if (!rewardValRes.valid) hardErrors.push("Invalid Referral Reward Value");

      let isDuplicate = false;
      let duplicateReason: string | undefined;
      const nLow = name.toLowerCase();
      const sLow = sku.toLowerCase();
      const bLow = barcode.toLowerCase();

      if (name && (existingLookup.names.has(nLow) || seenNames.has(nLow))) {
        isDuplicate = true;
        duplicateReason = existingLookup.names.has(nLow) ? "Name exists in DB" : "Duplicate name in CSV";
      } else if (sku && (existingLookup.skus.has(sLow) || seenSkus.has(sLow))) {
        isDuplicate = true;
        duplicateReason = existingLookup.skus.has(sLow) ? "SKU exists in DB" : "Duplicate SKU in CSV";
      } else if (barcode && (existingLookup.barcodes.has(bLow) || seenBarcodes.has(bLow))) {
        isDuplicate = true;
        duplicateReason = existingLookup.barcodes.has(bLow) ? "Barcode exists in DB" : "Duplicate barcode in CSV";
      }

      if (name) seenNames.add(nLow);
      if (sku) seenSkus.add(sLow);
      if (barcode) seenBarcodes.add(bLow);

      const categoryId = findMasterMatch(rawCategory, catalog.categories, "productCategoryId");
      const catDefaults = getCategoryDefaults(categoryId, catalog.categories, catalog.taxes);
      const unitId = findMasterMatch(rawUnit, catalog.units, "unitId");
      const brandId = findMasterMatch(rawBrand, catalog.brands, "brandId");
      const colorId = findMasterMatch(rawColor, catalog.colors, "colorId");
      const explicitTaxId = findTaxMatch(rawTax, catalog.taxes);
      const taxId = explicitTaxId ?? (!rawTax ? catDefaults.taxId : null);
      const resolvedHsn = hsn || catDefaults.hsn;
      const warMatch = findWarrantyMatch(rawWarranty, catalog.warranties);
      const warrantyTypeId = findMasterMatch(rawWarrantyType, catalog.warrantyTypes, "warrantyTypeId");

      const rowObj: ParsedProductRow = {
        id: `prod-${i}`,
        rowNum: i + 1,
        name: name || "(Empty Name)",
        rawCategory,
        rawUnit,
        rawBrand,
        rawColor,
        rawTax,
        rawWarranty,
        rawWarrantyType,
        categoryId,
        unitId,
        brandId,
        colorId,
        taxId,
        warrantyId: warMatch?.id ?? null,
        warrantyMonths: warMatch?.months ?? null,
        warrantyTypeId,
        spares: parseSparesInput(rawSpares, catalog.spares),
        sku,
        barcodeOption,
        barcode,
        hsn: resolvedHsn,
        mrp: mrpRes.value,
        sellPrice: sellRes.value,
        cost: costRes.value,
        stock: Math.floor(stockRes.value),
        reorderLevel: Math.floor(reorderRes.value),
        negativeStockAllowed: parseBool(col(r, "Allow Negative Stock"), false),
        installationRequired: parseBool(col(r, "Installation Required", "Installation"), true),
        serviceRequired: parseBool(col(r, "Annual Service Required", "Service Required"), true),
        referralCommissionEnabled: parseBool(
          col(r, "Referral Commission Enabled", "Enable Referral"),
          false,
        ),
        referralRewardType,
        referralRewardValue: rewardValRes.value,
        description,
        hardErrors,
        isDuplicate,
        duplicateReason,
        include: false,
      };
      rowObj.include = evaluateRowStatus(rowObj) === "ready";
      parsed.push(rowObj);
    }

    setFileName(uploadedName);
    setRows(parsed);
    setStep("preview");
    setFilterTab("all");
    setSearchQuery("");
    setDefaultCategoryId("");
    setDefaultUnitId("");
  };

  const updateRowMapping = (
    rowId: string,
    patch: Partial<Pick<ParsedProductRow, "categoryId" | "unitId" | "brandId" | "colorId" | "taxId" | "warrantyId" | "warrantyMonths" | "warrantyTypeId">>,
  ) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const next: ParsedProductRow = { ...row, ...patch };
        if (patch.categoryId !== undefined && patch.categoryId) {
          next.rawCategory = "";
          const catDefaults = getCategoryDefaults(
            patch.categoryId,
            catalog.categories,
            catalog.taxes,
          );
          if (catDefaults.hsn) next.hsn = catDefaults.hsn;
          if (catDefaults.taxId) {
            next.taxId = catDefaults.taxId;
            next.rawTax = "";
          }
        }
        if (patch.unitId !== undefined && patch.unitId) next.rawUnit = "";
        if (patch.brandId !== undefined) next.rawBrand = "";
        if (patch.colorId !== undefined) next.rawColor = "";
        if (patch.taxId !== undefined) next.rawTax = "";
        if (patch.warrantyId !== undefined) next.rawWarranty = "";
        if (patch.warrantyTypeId !== undefined) next.rawWarrantyType = "";
        next.include = evaluateRowStatus(next) === "ready";
        return next;
      }),
    );
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a .csv file.");
      return;
    }
    setFileSize(`${(file.size / 1024).toFixed(1)} KB`);
    const reader = new FileReader();
    reader.onload = (ev) => processCsvText(String(ev.target?.result ?? ""), file.name);
    reader.onerror = () => toast.error("Failed to read CSV file.");
    reader.readAsText(file);
  };

  const handleDeleteRow = (rowId: string) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleUpdateName = (rowId: string, name: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const hardErrors = r.hardErrors.filter((e) => e !== "Product name is required");
        if (!name.trim()) hardErrors.unshift("Product name is required");
        const next = { ...r, name, hardErrors };
        next.include = evaluateRowStatus(next) === "ready";
        return next;
      }),
    );
  };

  const handleApplyBatchCategory = (categoryId: string) => {
    setDefaultCategoryId(categoryId);
    if (!categoryId) return;
    const catName =
      catalog.categories.find((c) => getRecordId(c, "productCategoryId") === categoryId)?.name ||
      "selected category";
    const catDefaults = getCategoryDefaults(categoryId, catalog.categories, catalog.taxes);
    setRows((prev) =>
      prev.map((r) => {
        const next: ParsedProductRow = {
          ...r,
          categoryId,
          rawCategory: "",
          ...(catDefaults.hsn ? { hsn: catDefaults.hsn } : {}),
          ...(catDefaults.taxId ? { taxId: catDefaults.taxId, rawTax: "" } : {}),
        };
        next.include = evaluateRowStatus(next) === "ready";
        return next;
      }),
    );
    const extras: string[] = [];
    if (catDefaults.hsn) extras.push(`HSN ${catDefaults.hsn}`);
    if (catDefaults.taxId) {
      const tName = catalog.taxes.find((t) => getRecordId(t, "taxId") === catDefaults.taxId)?.name;
      if (tName) extras.push(`Tax ${tName}`);
    }
    const suffix = extras.length ? ` (${extras.join(", ")})` : "";
    toast.success(`Applied "${catName}"${suffix} to all ${rows.length} row${rows.length === 1 ? "" : "s"}.`);
  };

  const handleApplyBatchUnit = (unitId: string) => {
    setDefaultUnitId(unitId);
    if (!unitId) return;
    const unitName =
      catalog.units.find((u) => getRecordId(u, "unitId") === unitId)?.name || "selected unit";
    setRows((prev) =>
      prev.map((r) => {
        const next = { ...r, unitId, rawUnit: "" };
        next.include = evaluateRowStatus(next) === "ready";
        return next;
      }),
    );
    toast.success(`Applied "${unitName}" to all ${rows.length} row${rows.length === 1 ? "" : "s"}.`);
  };

  const summary = useMemo(() => {
    let ready = 0;
    let needsMapping = 0;
    let duplicates = 0;
    let errors = 0;
    let selected = 0;
    for (const r of rows) {
      const st = evaluateRowStatus(r);
      if (st === "ready") ready++;
      else if (st === "needs_mapping") needsMapping++;
      else if (st === "duplicate") duplicates++;
      else errors++;
      if (r.include && st === "ready") selected++;
    }
    return { total: rows.length, ready, needsMapping, duplicates, errors, selected };
  }, [rows]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const st = evaluateRowStatus(r);
      if (filterTab === "ready" && st !== "ready") return false;
      if (filterTab === "mapping" && st !== "needs_mapping") return false;
      if (filterTab === "duplicate" && st !== "duplicate") return false;
      if (filterTab === "error" && st !== "error") return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.rawCategory.toLowerCase().includes(q) ||
        r.rawUnit.toLowerCase().includes(q) ||
        r.rawBrand.toLowerCase().includes(q) ||
        r.hardErrors.some((e) => e.toLowerCase().includes(q)) ||
        (r.duplicateReason?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, filterTab, searchQuery]);

  const readyVisibleRows = useMemo(
    () => visibleRows.filter((r) => evaluateRowStatus(r) === "ready"),
    [visibleRows],
  );
  const allReadyVisibleSelected =
    readyVisibleRows.length > 0 && readyVisibleRows.every((r) => r.include);

  const handleImport = async () => {
    const toImport = rows.filter((r) => r.include && evaluateRowStatus(r) === "ready");
    if (toImport.length === 0) {
      toast.error("No ready products selected to import.");
      return;
    }

    setImporting(true);
    let createdCount = 0;
    let failedCount = 0;
    let firstError = "";

    try {
      for (let i = 0; i < toImport.length; i++) {
        const r = toImport[i];
        setProgressText(`Importing ${i + 1} of ${toImport.length}…`);
        try {
          const payload: Record<string, unknown> = {
            name: r.name,
            isActive: true,
            categoryId: r.categoryId,
            unitId: r.unitId,
            ...(r.sku ? { sku: r.sku } : {}),
            ...(r.brandId ? { brandId: r.brandId } : {}),
            ...(r.colorId ? { colorId: r.colorId } : {}),
            ...(r.taxId ? { taxId: r.taxId } : {}),
            ...(r.warrantyId ? { warrantyId: r.warrantyId } : {}),
            ...(r.warrantyMonths !== null ? { warrantyMonths: r.warrantyMonths } : {}),
            ...(r.warrantyTypeId ? { warrantyTypeId: r.warrantyTypeId } : {}),
            ...(r.spares.length > 0 ? { spares: r.spares } : {}),
            ...(r.hsn ? { hsn: r.hsn } : {}),
            ...(r.description ? { description: r.description } : {}),
            barcodeOption: r.barcodeOption,
            ...(r.barcodeOption === "manual" && r.barcode ? { barcode: r.barcode } : {}),
            mrp: r.mrp,
            sellPrice: r.sellPrice,
            cost: r.cost,
            stock: r.stock,
            reorderLevel: r.reorderLevel,
            negativeStockAllowed: r.negativeStockAllowed,
            installationRequired: r.installationRequired,
            serviceRequired: r.serviceRequired,
            referralCommissionEnabled: r.referralCommissionEnabled,
            ...(r.referralCommissionEnabled
              ? {
                  referralRewardType: r.referralRewardType,
                  referralRewardValue: r.referralRewardValue,
                }
              : {}),
          };
          await mastersService.create("products", payload as unknown as CreateMasterInput);
          createdCount++;
        } catch (err) {
          failedCount++;
          if (!firstError) {
            firstError = err instanceof Error ? err.message : String(err);
          }
        }
      }

      await Promise.resolve(onImported());

      if (failedCount > 0 && createdCount === 0) {
        toast.error(firstError ? `Bulk upload failed: ${firstError}` : `Bulk upload failed (${failedCount} errors).`);
      } else {
        const parts = [`${createdCount} created`];
        if (failedCount > 0) parts.push(`${failedCount} failed`);
        toast.success(`Product Bulk Upload complete: ${parts.join(", ")}.`);
        onClose();
      }
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="sm:max-w-[95vw] sm:max-w-6xl max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden border-border bg-card shadow-2xl">
        {/* Modal Header (matches Leads Bulk Upload) */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
                  Bulk Product Import &amp; Validation Preview
                </DialogTitle>
                {step === "preview" && fileName && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/20">
                    {fileName}
                    {fileSize ? ` (${fileSize})` : ""}
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {step === "upload"
                  ? "Upload a CSV spreadsheet to bulk import products into your inventory catalog."
                  : "Review parsed products, map unmatched master dropdowns, check duplicates, and import with confidence."}
              </DialogDescription>
            </div>
          </div>

          {step === "preview" && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={importing}
                onClick={() => {
                  setStep("upload");
                  setFileName("");
                  setFileSize("");
                  setRows([]);
                  setFilterTab("all");
                  setSearchQuery("");
                }}
                className="h-8 text-xs cursor-pointer gap-1.5 border-border hover:bg-accent"
              >
                <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                Upload Different File
              </Button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === "upload" ? (
            /* STEP 1: FILE DROPZONE & TEMPLATE INSTRUCTIONS */
            <div className="max-w-2xl mx-auto py-6 space-y-6">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => !loadingMasters && !importing && fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 text-center",
                  dragActive
                    ? "border-primary bg-primary/5 scale-[1.01]"
                    : "border-border/80 hover:border-primary/60 hover:bg-muted/30 bg-muted/10",
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />

                <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary mb-4 shadow-sm">
                  {loadingMasters ? (
                    <Loader2 className="h-8 w-8 animate-spin" />
                  ) : (
                    <Upload className="h-8 w-8" />
                  )}
                </div>

                <h3 className="text-base font-semibold text-foreground mb-1">
                  {loadingMasters
                    ? "Loading master dropdowns…"
                    : "Click to browse or drag and drop your CSV file here"}
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mb-4">
                  {loadingMasters
                    ? "Syncing live Categories, Units, Brands, Colors, Taxes, Warranties & Spares."
                    : "Supports standard comma-separated .csv files with human-readable master names."}
                </p>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-border text-xs font-medium text-foreground shadow-sm">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  <span>Accepts: .csv</span>
                </div>
              </div>

              {/* Expected CSV Format & Reference Card */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">
                      Expected CSV Format &amp; Columns
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void downloadProductMasterReference()}
                      className="h-8 text-xs gap-1.5 border-border text-foreground hover:bg-accent font-semibold cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Master Values
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadProductBulkTemplate}
                      className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-semibold cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Download Sample CSV Template
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span>Product Name</span>
                      <span className="text-red-500 font-bold">*</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">e.g. RO Purifier Pro</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span>Category</span>
                      <span className="text-red-500 font-bold">*</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">Master Category name</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span>Unit</span>
                      <span className="text-red-500 font-bold">*</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">e.g. PCS, NOS, SET</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Brand / Color / Tax</div>
                    <span className="text-[11px] text-muted-foreground">Optional master names</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Warranty &amp; Type</div>
                    <span className="text-[11px] text-muted-foreground">e.g. 1 Year, Manufacturer</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">MRP / Selling Price</div>
                    <span className="text-[11px] text-muted-foreground">Optional (defaults 0)</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Install / Service</div>
                    <span className="text-[11px] text-muted-foreground">Yes / No flags</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Compatible Spares</div>
                    <span className="text-[11px] text-muted-foreground">Name:Qty:Warranty; …</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground bg-primary/5 p-2.5 rounded-lg border border-primary/10">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    Our validation preview matches every name against your live masters, flags duplicate names/SKUs/barcodes, and lets you map missing dropdowns inline before importing.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: PREVIEW & VALIDATION GRID (matches Leads Bulk Upload) */
            <div className="space-y-4">
              {/* Top Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border border-border bg-background shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground block">
                      Total Products
                    </span>
                    <span className="text-2xl font-bold text-foreground mt-0.5 block">
                      {summary.total}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <Layers className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
                      Ready &amp; Clean
                    </span>
                    <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                      {summary.ready}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 block">
                      Map / Duplicates
                    </span>
                    <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5 block">
                      {summary.needsMapping + summary.duplicates}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500/10 text-amber-600">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
                      Validation Errors
                    </span>
                    <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-0.5 block">
                      {summary.errors}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-rose-500/10 text-rose-600">
                    <XCircle className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Batch Default Fill Strip */}
              <div className="rounded-xl border border-border bg-muted/20 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-muted-foreground whitespace-nowrap">
                      Apply Category:
                    </span>
                    <select
                      value={defaultCategoryId}
                      disabled={importing}
                      onChange={(e) => handleApplyBatchCategory(e.target.value)}
                      className="h-8 rounded-md border border-border bg-background px-2 text-xs min-w-[165px]"
                    >
                      <option value="">Choose category…</option>
                      {catalog.categories.map((c) => {
                        const id = getRecordId(c, "productCategoryId");
                        return (
                          <option key={id} value={id}>
                            {c.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-muted-foreground whitespace-nowrap">
                      Apply Unit:
                    </span>
                    <select
                      value={defaultUnitId}
                      disabled={importing}
                      onChange={(e) => handleApplyBatchUnit(e.target.value)}
                      className="h-8 rounded-md border border-border bg-background px-2 text-xs min-w-[140px]"
                    >
                      <option value="">Choose unit…</option>
                      {catalog.units.map((u) => {
                        const id = getRecordId(u, "unitId");
                        return (
                          <option key={id} value={id}>
                            {u.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void downloadProductMasterReference()}
                    className="h-8 text-xs gap-1.5 cursor-pointer border-border hover:bg-accent"
                  >
                    <Download className="h-3.5 w-3.5 text-muted-foreground" />
                    Master Values CSV
                  </Button>
                </div>
              </div>

              {/* Filter Tabs & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setFilterTab("all")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0",
                      filterTab === "all"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    All Rows ({summary.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab("ready")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      filterTab === "ready"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40",
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Ready ({summary.ready})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab("mapping")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      filterTab === "mapping"
                        ? "bg-amber-600 text-white shadow-sm"
                        : "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40",
                    )}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Needs Mapping ({summary.needsMapping})
                  </button>
                  {summary.duplicates > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterTab("duplicate")}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                        filterTab === "duplicate"
                          ? "bg-muted-foreground text-background shadow-sm"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <MinusCircle className="h-3.5 w-3.5" />
                      Duplicates ({summary.duplicates})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilterTab("error")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      filterTab === "error"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40",
                    )}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Errors ({summary.errors})
                  </button>
                </div>

                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search name, SKU, error..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-xs bg-background"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sticky-Header Editable Validation Table */}
              <div className="rounded-xl border border-border overflow-hidden bg-background shadow-sm">
                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 z-20 bg-muted/90 backdrop-blur border-b border-border text-muted-foreground font-semibold">
                      <tr>
                        <th className="p-3 w-10 text-center">
                          <Checkbox
                            checked={allReadyVisibleSelected}
                            disabled={readyVisibleRows.length === 0 || importing}
                            onCheckedChange={(checked) =>
                              setRows((prev) =>
                                prev.map((x) => {
                                  if (evaluateRowStatus(x) !== "ready") return x;
                                  const inView = readyVisibleRows.some((v) => v.id === x.id);
                                  return inView ? { ...x, include: Boolean(checked) } : x;
                                }),
                              )
                            }
                            aria-label="Select all ready"
                          />
                        </th>
                        <th className="p-3 w-10 text-center">#</th>
                        <th className="p-3 min-w-[130px]">Validation Status</th>
                        <th className="p-3 min-w-[180px]">Product Name *</th>
                        <th className="p-3 min-w-[155px]">Category *</th>
                        <th className="p-3 min-w-[125px]">Unit *</th>
                        <th className="p-3 min-w-[150px]">Brand / Tax</th>
                        <th className="p-3 min-w-[135px]">Warranty</th>
                        <th className="p-3 text-right min-w-[95px]">MRP / Sell</th>
                        <th className="p-3 min-w-[110px]">Flags</th>
                        <th className="p-3 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {visibleRows.map((row) => {
                        const st = evaluateRowStatus(row);
                        return (
                          <tr
                            key={row.id}
                            className={cn(
                              "transition-colors",
                              st === "error"
                                ? "bg-rose-500/5 hover:bg-rose-500/10"
                                : st === "needs_mapping"
                                  ? "bg-amber-500/5 hover:bg-amber-500/10"
                                  : st === "duplicate"
                                    ? "opacity-60 bg-muted/20"
                                    : "hover:bg-muted/40",
                            )}
                          >
                            <td className="p-3 text-center align-top">
                              <Checkbox
                                checked={row.include}
                                disabled={st !== "ready" || importing}
                                onCheckedChange={(checked) =>
                                  setRows((prev) =>
                                    prev.map((x) =>
                                      x.id === row.id ? { ...x, include: Boolean(checked) } : x,
                                    ),
                                  )
                                }
                              />
                            </td>
                            <td className="p-3 text-center align-top font-mono text-[11px] text-muted-foreground">
                              {row.rowNum}
                            </td>
                            <td className="p-3 align-top">
                              {st === "ready" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3 w-3" /> Ready
                                </span>
                              )}
                              {st === "needs_mapping" && (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                                    <AlertTriangle className="h-3 w-3" /> Map Fields
                                  </span>
                                </div>
                              )}
                              {st === "duplicate" && (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                    <MinusCircle className="h-3 w-3" /> Duplicate
                                  </span>
                                  {row.duplicateReason && (
                                    <div className="text-[10px] text-muted-foreground leading-tight">
                                      • {row.duplicateReason}
                                    </div>
                                  )}
                                </div>
                              )}
                              {st === "error" && (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                    <AlertCircle className="h-3 w-3" /> Error ({row.hardErrors.length})
                                  </span>
                                  <div className="text-[10px] text-rose-600 dark:text-rose-400 leading-tight">
                                    {row.hardErrors.map((err, i) => (
                                      <div key={i}>• {err}</div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="p-3 align-top space-y-1">
                              <Input
                                value={row.name === "(Empty Name)" ? "" : row.name}
                                disabled={importing}
                                onChange={(e) => handleUpdateName(row.id, e.target.value)}
                                placeholder="Product name"
                                className={cn(
                                  "h-8 text-xs bg-background font-medium",
                                  row.hardErrors.includes("Product name is required") &&
                                    "border-rose-500 focus-visible:ring-rose-500",
                                )}
                              />
                              {row.sku && (
                                <div className="text-[10px] font-mono text-muted-foreground px-0.5">
                                  SKU: {row.sku}
                                </div>
                              )}
                            </td>
                            <td className="p-3 align-top">
                              <select
                                value={row.categoryId ?? ""}
                                disabled={importing}
                                onChange={(e) =>
                                  updateRowMapping(row.id, { categoryId: e.target.value || null })
                                }
                                className={cn(
                                  "h-8 w-full rounded-md border bg-background px-2 text-xs",
                                  !row.categoryId && "border-amber-500 text-amber-700",
                                )}
                              >
                                <option value="">
                                  {row.rawCategory
                                    ? `Unmatched: ${row.rawCategory}`
                                    : "Select category…"}
                                </option>
                                {catalog.categories.map((c) => {
                                  const id = getRecordId(c, "productCategoryId");
                                  return (
                                    <option key={id} value={id}>
                                      {c.name}
                                    </option>
                                  );
                                })}
                              </select>
                            </td>
                            <td className="p-3 align-top">
                              <select
                                value={row.unitId ?? ""}
                                disabled={importing}
                                onChange={(e) =>
                                  updateRowMapping(row.id, { unitId: e.target.value || null })
                                }
                                className={cn(
                                  "h-8 w-full rounded-md border bg-background px-2 text-xs",
                                  !row.unitId && "border-amber-500 text-amber-700",
                                )}
                              >
                                <option value="">
                                  {row.rawUnit ? `Unmatched: ${row.rawUnit}` : "Select unit…"}
                                </option>
                                {catalog.units.map((u) => {
                                  const id = getRecordId(u, "unitId");
                                  return (
                                    <option key={id} value={id}>
                                      {u.name}
                                    </option>
                                  );
                                })}
                              </select>
                            </td>
                            <td className="p-3 align-top space-y-1">
                              {row.rawBrand && !row.brandId ? (
                                <select
                                  value=""
                                  disabled={importing}
                                  onChange={(e) =>
                                    updateRowMapping(row.id, { brandId: e.target.value || null })
                                  }
                                  className="h-7 w-full rounded-md border border-amber-500 bg-background px-1.5 text-[11px]"
                                >
                                  <option value="">Brand: {row.rawBrand}?</option>
                                  {catalog.brands.map((b) => (
                                    <option
                                      key={getRecordId(b, "brandId")}
                                      value={getRecordId(b, "brandId")}
                                    >
                                      {b.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="text-[11px] text-foreground">
                                  {row.brandId
                                    ? catalog.brands.find(
                                        (b) => getRecordId(b, "brandId") === row.brandId,
                                      )?.name
                                    : <span className="text-muted-foreground">No Brand</span>}
                                </div>
                              )}
                              {row.rawTax && !row.taxId ? (
                                <select
                                  value=""
                                  disabled={importing}
                                  onChange={(e) =>
                                    updateRowMapping(row.id, { taxId: e.target.value || null })
                                  }
                                  className="h-7 w-full rounded-md border border-amber-500 bg-background px-1.5 text-[11px]"
                                >
                                  <option value="">Tax: {row.rawTax}?</option>
                                  {catalog.taxes.map((t) => (
                                    <option
                                      key={getRecordId(t, "taxId")}
                                      value={getRecordId(t, "taxId")}
                                    >
                                      {t.name}
                                    </option>
                                  ))}
                                </select>
                              ) : row.taxId ? (
                                <div className="text-[10px] text-muted-foreground">
                                  Tax:{" "}
                                  {
                                    catalog.taxes.find((t) => getRecordId(t, "taxId") === row.taxId)
                                      ?.name
                                  }
                                </div>
                              ) : null}
                              {row.hsn ? (
                                <div className="text-[10px] font-mono text-muted-foreground">
                                  HSN: {row.hsn}
                                </div>
                              ) : null}
                            </td>
                            <td className="p-3 align-top space-y-1">
                              {row.rawWarranty && !row.warrantyId ? (
                                <select
                                  value=""
                                  disabled={importing}
                                  onChange={(e) => {
                                    const id = e.target.value || null;
                                    const match = catalog.warranties.find(
                                      (w) => getRecordId(w, "warrantyId") === id,
                                    );
                                    const dur = (match as (MasterRecord & { duration?: string | null }) | undefined)?.duration;
                                    updateRowMapping(row.id, {
                                      warrantyId: id,
                                      warrantyMonths: match
                                        ? parseDurationMonthsSimple(dur || match.name)
                                        : null,
                                    });
                                  }}
                                  className="h-7 w-full rounded-md border border-amber-500 bg-background px-1.5 text-[11px]"
                                >
                                  <option value="">Warranty: {row.rawWarranty}?</option>
                                  {catalog.warranties.map((w) => (
                                    <option
                                      key={getRecordId(w, "warrantyId")}
                                      value={getRecordId(w, "warrantyId")}
                                    >
                                      {w.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="text-[11px] text-foreground">
                                  {row.warrantyId
                                    ? catalog.warranties.find(
                                        (w) => getRecordId(w, "warrantyId") === row.warrantyId,
                                      )?.name
                                    : <span className="text-muted-foreground">—</span>}
                                </div>
                              )}
                              {row.rawWarrantyType && !row.warrantyTypeId && (
                                <select
                                  value=""
                                  disabled={importing}
                                  onChange={(e) =>
                                    updateRowMapping(row.id, {
                                      warrantyTypeId: e.target.value || null,
                                    })
                                  }
                                  className="h-7 w-full rounded-md border border-amber-500 bg-background px-1.5 text-[11px]"
                                >
                                  <option value="">Type: {row.rawWarrantyType}?</option>
                                  {catalog.warrantyTypes.map((wt) => (
                                    <option
                                      key={getRecordId(wt, "warrantyTypeId")}
                                      value={getRecordId(wt, "warrantyTypeId")}
                                    >
                                      {wt.name}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="p-3 align-top text-right whitespace-nowrap font-mono text-[11px]">
                              <div className="font-semibold text-foreground">
                                ₹{row.mrp.toLocaleString("en-IN")}
                              </div>
                              <div className="text-muted-foreground">
                                ₹{row.sellPrice.toLocaleString("en-IN")}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                Qty: {row.stock}
                              </div>
                            </td>
                            <td className="p-3 align-top">
                              <div className="flex flex-wrap gap-1">
                                {row.installationRequired && (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                                    Install
                                  </Badge>
                                )}
                                {row.serviceRequired && (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                                    Service
                                  </Badge>
                                )}
                                {row.warrantyId && (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                                    Warranty
                                  </Badge>
                                )}
                                {!row.installationRequired && !row.serviceRequired && (
                                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                                    Retail
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="p-3 align-top text-center">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={importing}
                                onClick={() => handleDeleteRow(row.id)}
                                className="h-7 w-7 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                title="Delete row"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}

                      {visibleRows.length === 0 && (
                        <tr>
                          <td
                            colSpan={11}
                            className="text-center py-10 text-muted-foreground text-xs italic"
                          >
                            No rows match current tab and search filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer (matches Leads Bulk Upload) */}
        <div className="border-t border-border/80 px-6 py-3.5 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {step === "preview" ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-foreground">
                  {summary.selected} of {summary.total}
                </span>{" "}
                products ready for import.
                {summary.errors > 0 && (
                  <span className="text-rose-600 dark:text-rose-400 font-medium">
                    ({summary.errors} blocked by validation errors)
                  </span>
                )}
                {summary.needsMapping > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    • {summary.needsMapping} {summary.needsMapping === 1 ? "needs" : "need"} dropdown mapping
                  </span>
                )}
              </div>
            ) : (
              <span>Select or drop a CSV file to begin validation preview.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={importing}
              className="cursor-pointer"
            >
              Cancel
            </Button>

            {step === "preview" && (
              <Button
                size="sm"
                onClick={() => void handleImport()}
                disabled={importing || summary.selected === 0}
                className="gap-2 font-semibold cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
              >
                {importing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{progressText || "Importing…"}</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>
                      Import {summary.selected} Product{summary.selected === 1 ? "" : "s"}
                    </span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
