import React, { useState, useEffect, useCallback } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ProductThumb,
  MetaTile,
  ImageGallery,
  formatMoney,
  formatCatalogCode,
  resolvePerformerName,
  resolveColorDisplay,
} from "./CatalogPrimitives";
import { useMasterOptions } from "@/features/masters/hooks/useMasterOptions";
import type { MasterAuditRecord, MasterColorRef } from "@/types/masters.types";
import { cn } from "@/lib/utils";
import { formatDisplayDateTime } from "@/lib/date-utils";

function formatAuditValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
    return String(val);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "None";
    return val
      .map((entry) => {
        if (entry && typeof entry === "object") {
          const obj = entry as Record<string, unknown>;
          return String(obj.name ?? obj.label ?? obj.title ?? obj.code ?? JSON.stringify(obj));
        }
        return String(entry);
      })
      .join(", ");
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if ("code" in obj || "gst" in obj || "chapter" in obj) {
      const parts: string[] = [];
      if (obj.code) parts.push(`HSN ${String(obj.code)}`);
      if (obj.gst !== undefined && obj.gst !== null) parts.push(`GST ${String(obj.gst)}%`);
      if (obj.chapter) parts.push(`Ch. ${String(obj.chapter)}`);
      if (parts.length > 0) return parts.join(" · ");
    }
    if ("name" in obj && obj.name) return String(obj.name);
    if ("label" in obj && obj.label) return String(obj.label);
    const entries = Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== "");
    if (entries.length === 0) return "—";
    return entries.map(([k, v]) => `${k}: ${formatAuditValue(v)}`).join(", ");
  }
  return String(val);
}
import {
  ArrowLeft,
  Pencil,
  History,
  Wrench,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronRight,
  PackageMinus,
} from "lucide-react";
import {
  AdjustStockDrawer,
  StockAdjustmentDetailDialog,
  stockAdjustmentService,
} from "@/features/inventory";
import type { StockAdjustmentRecord } from "@/types/stock-adjustment.types";
import { MediaGallery, type MediaAsset } from "@/features/media";

export interface CatalogViewItem {
  id: string;
  code?: string;
  name?: string;
  sku?: string;
  brand?: string;
  brandId?: string;
  category?: string;
  categoryId?: string;
  color?: string | MasterColorRef | null;
  colorName?: string | null;
  colorHex?: string | null;
  colorId?: string | null;
  colorCode?: string | null;
  barcode?: string;
  barcodeOption?: string;
  mrp?: number | string;
  price?: number | string;
  sellPrice?: number | string;
  sell?: number | string;
  cost?: number | string;
  tax?: string;
  taxId?: string;
  taxRate?: number | string;
  hsn?: string;
  uom?: string;
  unit?: string;
  unitId?: string;
  warranty?: string;
  warrantyMonths?: number | string;
  warrantyType?: string;
  warrantyTypeId?: string;
  stock?: number | string;
  storeStock?: number;
  fieldStock?: number;
  totalStock?: number;
  reorder?: number | string;
  reorderLevel?: number | string;
  allowNegative?: boolean;
  installationRequired?: boolean;
  serviceRequired?: boolean;
  referralCommissionEnabled?: boolean;
  referralRewardType?: string;
  referralRewardValue?: number | string;
  status?: string;
  parentProduct?: string;
  productId?: string;
  renewalMonths?: number | string;
  renewalType?: string;
  labor?: number | string;
  visit?: number | string;
  gst?: number | string;
  image?: string;
  images?: string[];
  /** Stored images (object storage), primary first. */
  media?: MediaAsset[];
  specs?: Array<[string, string]> | Array<{ key?: string; label?: string; value?: string }> | Record<string, string>;
  spares?: Array<[string, number, number]> | Array<{ id?: string; name?: string; sparePartName?: string; label?: string; code?: string; quantity?: number; qty?: number; warrantyMonths?: number; warranty?: number }> | string[];
  spareParts?: Array<[string, number, number]> | Array<{ id?: string; name?: string; sparePartName?: string; label?: string; code?: string; quantity?: number; qty?: number; warrantyMonths?: number; warranty?: number }> | string[];
  description?: string;
  order?: number;
  isDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdDate?: number | string;
  updatedDate?: number | string;
  created_at?: string;
  updated_at?: string;
  meta?: Record<string, string | number | boolean | null>;
}

export interface CatalogViewDrawerProps {
  open: boolean;
  type: "product" | "spare" | "pricing";
  item: CatalogViewItem | null;
  onClose: () => void;
  onEdit?: (item: CatalogViewItem) => void;
  onDuplicate?: (item: CatalogViewItem) => void;
  onAdjustStock?: (
    updatedItem: CatalogViewItem,
    adjustment: StockAdjustmentRecord
  ) => void;
  getAuditHistory?: (id: string) => Promise<MasterAuditRecord[]>;
  showCostPrice?: boolean;
}

export function CatalogViewDrawer({
  open,
  type,
  item,
  onClose,
  onEdit,
  onDuplicate,
  onAdjustStock,
  getAuditHistory,
  showCostPrice = true,
}: CatalogViewDrawerProps) {
  const { colors } = useMasterOptions(["colors"], open);
  const [auditLogs, setAuditLogs] = useState<MasterAuditRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Stock Adjustment States
  const [adjustStockOpen, setAdjustStockOpen] = useState(false);
  const [selectedAdjustment, setSelectedAdjustment] =
    useState<StockAdjustmentRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [historyCategory, setHistoryCategory] = useState<
    "adjustments" | "audit"
  >("adjustments");
  const [adjustments, setAdjustments] = useState<StockAdjustmentRecord[]>([]);

  const loadAdjustments = useCallback(() => {
    if (!item?.id) {
      setAdjustments([]);
      return;
    }
    const list = stockAdjustmentService.getAdjustmentsForItem(
      item.id,
      item.code
    );
    setAdjustments(list);
  }, [item?.id, item?.code]);

  useEffect(() => {
    if (open && item?.id) {
      loadAdjustments();
    } else {
      setAdjustments([]);
    }
  }, [open, item?.id, loadAdjustments]);

  useEffect(() => {
    return stockAdjustmentService.subscribe(() => {
      if (open && item?.id) {
        loadAdjustments();
      }
    });
  }, [open, item?.id, loadAdjustments]);

  const handleAdjustmentComplete = (
    updatedItem: CatalogViewItem,
    adjustment: StockAdjustmentRecord
  ) => {
    loadAdjustments();
    if (onAdjustStock) {
      onAdjustStock(updatedItem, adjustment);
    }
  };

  const fetchAuditLogs = useCallback(async () => {
    if (!item?.id || !getAuditHistory) {
      setAuditLogs([]);
      return;
    }
    setAuditLoading(true);
    try {
      const res = await getAuditHistory(item.id);
      setAuditLogs(res || []);
    } catch {
      setAuditLogs([]);
    } finally {
      setAuditLoading(false);
    }
  }, [item?.id, getAuditHistory]);

  useEffect(() => {
    if (open && item?.id) {
      fetchAuditLogs();
    } else {
      setAuditLogs([]);
    }
  }, [open, item?.id, fetchAuditLogs]);

  if (!item) return null;
  const isProductish = type === "product" || type === "spare";
  const displayCode = formatCatalogCode(type, item.code, item.id);

  const rawSpecs = item.specs;
  let specEntries: Array<[string, string]> = [];
  if (Array.isArray(rawSpecs)) {
    specEntries = rawSpecs.map((s: [string, string] | Record<string, string>) => {
      if (Array.isArray(s)) return [String(s[0] ?? ""), String(s[1] ?? "")];
      if (s && typeof s === "object") {
        const sObj = s as Record<string, string>;
        return [
          String(sObj.key || sObj.label || sObj.name || "Spec"),
          String(sObj.value ?? sObj.val ?? ""),
        ];
      }
      return ["Spec", String(s ?? "")];
    });
  } else if (rawSpecs && typeof rawSpecs === "object") {
    specEntries = Object.entries(rawSpecs).map(([k, v]) => [String(k), String(v)]);
  }

  const rawSpares =
    item.spares ||
    item.spareParts ||
    item.meta?.spares ||
    item.meta?.spareParts;
  let spareEntries: Array<{ name: string; qty: number; warranty: number }> = [];
  if (Array.isArray(rawSpares)) {
    spareEntries = (rawSpares as Array<[string, number, number] | Record<string, string | number>>)
      .map((sp: [string, number, number] | Record<string, string | number>) => {
        if (Array.isArray(sp)) {
          return {
            name: String(sp[0] ?? ""),
            qty: Number(sp[1]) || 1,
            warranty: Number(sp[2]) || 12,
          };
        }
        if (sp && typeof sp === "object") {
          const spObj = sp as Record<string, string | number>;
          return {
            name: String(spObj.name || spObj.sparePartName || spObj.label || spObj.code || ""),
            qty: Number(spObj.quantity || spObj.qty || 1),
            warranty: Number(spObj.warrantyMonths || spObj.warranty || 12),
          };
        }
        return { name: String(sp ?? ""), qty: 1, warranty: 12 };
      })
      .filter((s) => s.name.trim() !== "");
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent hideCloseButton className="w-full sm:max-w-2xl overflow-y-auto p-0 bg-background border-l">
        {/* Header Tools */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur flex justify-between items-center gap-3">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground font-medium cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Back to List
          </button>
          <div className="flex items-center gap-2 shrink-0">
            {onEdit && (
              <Button size="sm" onClick={() => onEdit(item)}>
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="px-6 py-5">
          <div className="flex items-start gap-4">
            {isProductish ? (
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-muted">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ProductThumb
                    color={
                      typeof item.colorHex === "string" && item.colorHex
                        ? item.colorHex
                        : typeof item.color === "string"
                        ? item.color
                        : ""
                    }
                    name={item.name}
                    large
                    className="h-full w-full border-0 rounded-none bg-transparent"
                  />
                )}
              </div>
            ) : (
              <div
                className="grid h-14 w-14 place-items-center rounded-xl border text-white font-bold"
                style={{
                  backgroundColor:
                    typeof item.colorHex === "string"
                      ? item.colorHex
                      : typeof item.color === "string" &&
                        (item.color.startsWith("#") || item.color.startsWith("rgb"))
                      ? item.color
                      : "#3B82F6",
                }}
              >
                <Wrench className="h-6 w-6" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 shrink-0">
                <h2 className="text-xl font-bold text-foreground leading-tight">
                  {item.name}
                </h2>
                {(() => {
                  const stockNum = Number(item.stock || 0);
                  const reorderNum = Number(item.reorder || item.reorderLevel || 0);
                  const isOutOfStock = stockNum <= 0;
                  const isLowStock = reorderNum > 0 && stockNum <= reorderNum;

                  return (
                    <StatusBadge
                      tone={
                        type === "pricing"
                          ? item.status === "Active"
                            ? "success"
                            : "muted"
                          : isOutOfStock
                          ? "destructive"
                          : isLowStock
                          ? "warning"
                          : "success"
                      }
                    >
                      {type === "pricing"
                        ? item.status || "Active"
                        : isOutOfStock
                        ? "Out of Stock"
                        : isLowStock
                        ? "Low Stock"
                        : "In Stock"}
                    </StatusBadge>
                  );
                })()}
              </div>
              <div className="mt-1 font-mono text-xs text-muted-foreground">
                <span className="font-semibold text-foreground/90">{displayCode}</span>
                {item.sku && item.sku !== displayCode && item.sku !== "—" ? ` · SKU: ${item.sku}` : ""}
                {item.brand && item.brand !== "—" ? ` · Brand: ${item.brand}` : ""}
                {type === "pricing" && item.order ? ` · Order ${item.order}` : ""}
              </div>
              {item.description && (
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
          </div>

          <Tabs defaultValue="details" className="w-full mt-6">
            <TabsList className="w-full shrink-0">
              <TabsTrigger value="details">Details</TabsTrigger>
              {isProductish && <TabsTrigger value="media">Media Gallery</TabsTrigger>}
              {isProductish && (
                <TabsTrigger value="specs">
                  {type === "product" ? "Specs & Spares" : "Specifications"}
                </TabsTrigger>
              )}
              {isProductish && (
                <TabsTrigger value="inventory">Inventory Stock</TabsTrigger>
              )}
              <TabsTrigger value="history" className="gap-1.5">
                <History className="h-3.5 w-3.5" /> History
              </TabsTrigger>
            </TabsList>

            {/* ────────── DETAILS TAB ────────── */}
            <TabsContent value="details" className="mt-4">
              {(() => {
                const colorInfo = resolveColorDisplay(item, colors);

                const rawCreated =
                  item.createdAt ||
                  item.createdDate ||
                  item.created_at ||
                  item.meta?.createdDate ||
                  item.meta?.createdAt;
                const rawUpdated =
                  item.updatedAt ||
                  item.updatedDate ||
                  item.updated_at ||
                  item.meta?.updatedDate ||
                  item.meta?.updatedAt ||
                  rawCreated;

                const createdDisplay = formatDisplayDateTime(rawCreated as string | number | null, "—");
                const updatedDisplay = formatDisplayDateTime(
                  rawUpdated as string | number | null,
                  createdDisplay !== "—" ? createdDisplay : "—"
                );

                return (
                  <Card className="divide-y border border-border/70 overflow-hidden shadow-sm">
                    {type === "product" &&
                      [
                        ["Code", displayCode],
                        ["SKU", item.sku || "—"],
                        ["Brand", item.brand || "—"],
                        ["Category", item.category || "—"],
                        ["Color", colorInfo ? (
                          <div className="inline-flex items-center gap-2">
                            {colorInfo.hex && (
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-black/20 dark:border-white/20 shrink-0 shadow-xs"
                                style={{ backgroundColor: colorInfo.hex }}
                              />
                            )}
                            <span>{colorInfo.name}</span>
                          </div>
                        ) : "—"],
                        [
                          "Barcode Option",
                          item.barcodeOption === "manual"
                            ? "Enter Manually"
                            : "Auto Generate",
                        ],
                        ["Barcode", item.barcode || "—"],
                        ["MRP", formatMoney(item.mrp)],
                        ["Selling Price", formatMoney(item.price ?? item.sellPrice)],
                        ...(showCostPrice ? ([["Cost", formatMoney(item.cost)]] as [string, string][]) : []),
                        [
                          "Tax",
                          item.tax || (item.taxRate ? `${item.taxRate}%` : "—"),
                        ],
                        ["HSN", item.hsn || "—"],
                        ["UoM", item.uom || "—"],
                        [
                          "Warranty",
                          item.warrantyMonths
                            ? `${item.warranty && item.warranty !== "—" ? `${item.warranty} · ` : ""}${item.warrantyMonths} months${
                                item.warrantyType && item.warrantyType !== "—"
                                  ? ` (${item.warrantyType})`
                                  : ""
                              }`
                            : item.warranty || "—",
                        ],
                        [
                          "Spare Parts",
                          spareEntries.length > 0
                            ? `${spareEntries.length} part${spareEntries.length > 1 ? "s" : ""} linked`
                            : "—",
                        ],
                        ["Stock", item.stock ?? "—"],
                        ["Reorder Level", item.reorder ?? item.reorderLevel ?? "—"],
                        ["Allow Negative Stock", item.allowNegative ? "Yes" : "No"],
                        ["Installation Required", item.installationRequired === false ? "No" : "Yes"],
                        ["Annual / Periodic Service", item.serviceRequired === false ? "No" : "Yes"],
                        [
                          "Referral Commission",
                          item.referralCommissionEnabled === false ? "Disabled" : "Enabled",
                        ],
                        [
                          "Referral Reward Type",
                          item.referralRewardType || "Fixed Amount",
                        ],
                        [
                          "Referral Reward Value",
                          item.referralRewardType === "Percentage"
                            ? `${item.referralRewardValue || 0}%`
                            : formatMoney(item.referralRewardValue || 0),
                        ],
                        ["Status", item.status || "Active"],
                        ["Created Date", createdDisplay],
                        ["Last Updated Date", updatedDisplay],
                      ].map(([k, v], i) => (
                        <div
                          key={i}
                          className="grid grid-cols-[180px_1fr] gap-3 px-4 py-3 text-sm"
                        >
                          <span className="text-muted-foreground">
                            {k}
                          </span>
                          <span className="font-medium text-foreground">
                            {typeof v === "object" && React.isValidElement(v) ? v : String(v ?? "—")}
                          </span>
                        </div>
                      ))}

                    {type === "spare" &&
                      [
                        ["Code", displayCode],
                        ["SKU", item.sku || "—"],
                        [
                          "Parent / Compatible Product",
                          item.parentProduct || "—",
                        ],
                        ["Brand", item.brand || "—"],
                        ["Category", item.category || "—"],
                        ["Color", colorInfo ? (
                          <div className="inline-flex items-center gap-2">
                            {colorInfo.hex && (
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-black/20 dark:border-white/20 shrink-0 shadow-xs"
                                style={{ backgroundColor: colorInfo.hex }}
                              />
                            )}
                            <span>{colorInfo.name}</span>
                          </div>
                        ) : "—"],
                        [
                          "Barcode Option",
                          item.barcodeOption === "manual"
                            ? "Enter Manually"
                            : "Auto Generate",
                        ],
                        ["Barcode", item.barcode || "—"],
                        ["MRP", formatMoney(item.mrp)],
                        ["Selling Price", formatMoney(item.price ?? item.sellPrice)],
                        ...(showCostPrice
                          ? ([
                              ["Cost Price", formatMoney(item.cost)],
                              [
                                "Estimated Margin",
                                Number(item.price || 0) > 0 && Number(item.cost || 0) > 0
                                  ? formatMoney(Number(item.price) - Number(item.cost))
                                  : "—",
                              ],
                            ] as [string, string][])
                          : []),
                        [
                          "Tax Slab",
                          item.tax || (item.taxRate ? `${item.taxRate}%` : "—"),
                        ],
                        ["HSN Code", item.hsn || "—"],
                        ["Unit of Measurement (UoM)", item.uom || "—"],
                        ["Stock on Hand (Store)", item.storeStock ?? item.stock ?? "—"],
                        ["Field Agent Stock", item.fieldStock ?? 0],
                        [
                          "Total Stock",
                          item.totalStock ??
                            (Number(item.storeStock ?? item.stock ?? 0) +
                              Number(item.fieldStock ?? 0)),
                        ],
                        ["Reorder Alert Level", item.reorder ?? item.reorderLevel ?? "—"],
                        ["Allow Negative Stock", item.allowNegative ? "Yes" : "No"],
                        [
                          "Renewal Period",
                          item.renewalMonths
                            ? `${item.renewalMonths} months (${
                                item.renewalType || "Recurring"
                              })`
                            : "—",
                        ],
                        ["Status", item.status || "Active"],
                        ["Created Date", createdDisplay],
                        ["Last Updated Date", updatedDisplay],
                      ].map(([k, v], i) => (
                        <div
                          key={i}
                          className="grid grid-cols-[180px_1fr] gap-3 px-4 py-3 text-sm"
                        >
                          <span className="text-muted-foreground">
                            {k}
                          </span>
                          <span className="font-medium text-foreground">
                            {typeof v === "object" && React.isValidElement(v) ? v : String(v ?? "—")}
                          </span>
                        </div>
                      ))}

                    {type === "pricing" &&
                      [
                        ["Code", item.code || item.id || "—"],
                        ["Service Name", item.name || "—"],
                        ["Display Order", item.order ?? 10],
                        [
                          "Service Price",
                          formatMoney(item.labor ?? item.price),
                        ],
                        ["Status", item.status || "Active"],
                        ["Created Date", createdDisplay],
                        ["Last Updated Date", updatedDisplay],
                        ["Description", item.description || "—"],
                      ].map(([k, v], i) => (
                        <div
                          key={i}
                          className="grid grid-cols-[180px_1fr] gap-3 px-4 py-3 text-sm"
                        >
                          <span className="text-muted-foreground">
                            {k}
                          </span>
                          <span className="font-medium text-foreground">
                            {typeof v === "object" && React.isValidElement(v) ? v : String(v ?? "—")}
                          </span>
                        </div>
                      ))}
                  </Card>
                );
              })()}
            </TabsContent>

            {/* ────────── MEDIA GALLERY TAB ────────── */}
            {isProductish && (
              <TabsContent value="media" className="mt-4">
                {type === "product" ? (
                  <MediaGallery
                    title="Product images"
                    items={Array.isArray(item.media) ? item.media : []}
                    emptyText="No images uploaded for this product"
                  />
                ) : (
                  <ImageGallery readOnly value={item.image || ""} />
                )}
              </TabsContent>
            )}

            {/* ────────── SPECIFICATIONS & SPARES TAB ────────── */}
            {isProductish && (
              <TabsContent value="specs" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Technical Specifications
                  </div>
                  {specEntries.length > 0 ? (
                    <Card className="divide-y border border-border/70 overflow-hidden shadow-sm">
                      {specEntries.map(([k, v], i) => (
                        <div
                          key={i}
                          className="grid grid-cols-[180px_1fr] gap-3 px-4 py-3 text-sm"
                        >
                          <span className="text-muted-foreground">
                            {k || "Spec"}
                          </span>
                          <span className="font-medium text-foreground">
                            {v || "—"}
                          </span>
                        </div>
                      ))}
                    </Card>
                  ) : (
                    <Card className="p-6 text-center border-dashed border-border/70 text-muted-foreground text-xs">
                      No technical specifications recorded for this item.
                    </Card>
                  )}
                </div>

                {type === "product" && (
                  <div className="space-y-2 mt-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Compatible Spare Parts ({spareEntries.length})
                    </div>
                    {spareEntries.length > 0 ? (
                      <Card className="divide-y border border-border/70 overflow-hidden shadow-sm">
                        <div className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-4 py-2.5 text-xs font-semibold text-muted-foreground bg-muted/30">
                          <span>Spare Part</span>
                          <span className="text-center">Quantity</span>
                          <span className="text-right">Warranty</span>
                        </div>
                        {spareEntries.map((sp, i) => (
                          <div
                            key={i}
                            className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-4 py-3 text-sm items-center"
                          >
                            <span className="font-medium text-foreground">
                              {sp.name}
                            </span>
                            <span className="text-center tabular-nums text-muted-foreground font-mono">
                              {sp.qty}
                            </span>
                            <span className="text-right text-muted-foreground">
                              {sp.warranty} months
                            </span>
                          </div>
                        ))}
                      </Card>
                    ) : (
                      <Card className="p-6 text-center border-dashed border-border/70 text-muted-foreground text-xs">
                        No spare parts linked to this product.
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>
            )}

            {/* ────────── INVENTORY STOCK TAB ────────── */}
            {isProductish && (
              <TabsContent value="inventory" className="mt-4 space-y-4">
                {type === "spare" ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MetaTile
                      label="Store Stock"
                      value={`${item.storeStock ?? item.stock ?? 0} ${item.uom || "PCS"}`}
                      tone="primary"
                    />
                    <MetaTile
                      label="Field Staff Stock"
                      value={`${item.fieldStock ?? 0} ${item.uom || "PCS"}`}
                      tone="warning"
                    />
                    <MetaTile
                      label="Total Physical"
                      value={`${item.totalStock ?? (Number(item.storeStock ?? item.stock ?? 0) + Number(item.fieldStock ?? 0))} ${item.uom || "PCS"}`}
                      tone="primary"
                    />
                    <MetaTile
                      label="Reorder Lvl"
                      value={
                        Number(item.reorder || item.reorderLevel || 0) > 0
                          ? `${item.reorder || item.reorderLevel} ${item.uom || ""}`.trim()
                          : "—"
                      }
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MetaTile
                      label="On Hand"
                      value={`${item.stock ?? 0} ${item.uom || ""}`}
                      tone="primary"
                    />
                    <MetaTile
                      label="Reorder Lvl"
                      value={
                        Number(item.reorder || item.reorderLevel || 0) > 0
                          ? `${item.reorder || item.reorderLevel} ${item.uom || ""}`.trim()
                          : "—"
                      }
                      tone="warning"
                    />
                    <MetaTile label="UoM" value={item.uom || "—"} />
                    <MetaTile label="HSN" value={item.hsn || "—"} />
                  </div>
                )}

                <Card className="border border-border/70 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Inventory Policy & Status
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground font-medium">Stock Status</span>
                      <span>
                        {Number(item.stock || 0) <= 0 ? (
                          <Badge variant="destructive" className="h-5 text-xs">Out of Stock</Badge>
                        ) : Number(item.reorder || item.reorderLevel || 0) > 0 &&
                          Number(item.stock || 0) <= Number(item.reorder || item.reorderLevel || 0) ? (
                          <Badge variant="outline" className="h-5 text-xs border-amber-500 text-amber-600 bg-amber-500/10">Low Stock</Badge>
                        ) : (
                          <Badge variant="outline" className="h-5 text-xs border-emerald-500 text-emerald-600 bg-emerald-500/10">In Stock</Badge>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground font-medium">Allow Negative Stock</span>
                      <span className="font-medium text-foreground">{item.allowNegative ? "Yes" : "No"}</span>
                    </div>
                    {item.renewalMonths ? (
                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="text-muted-foreground font-medium">Renewal Period</span>
                        <span className="font-medium text-foreground">{item.renewalMonths} months ({item.renewalType || "Recurring"})</span>
                      </div>
                    ) : null}
                    {showCostPrice && Number(item.cost || 0) > 0 && (
                      <div className="flex items-center justify-between last:border-0 pb-1">
                        <span className="text-muted-foreground font-medium">Total Inventory Valuation</span>
                        <span className="font-bold tabular-nums text-foreground">{formatMoney(Number(item.totalStock ?? item.stock ?? 0) * Number(item.cost))}</span>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Adjust Stock Action Button (Bottom of Inventory Stock section) */}
                <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-border/60">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAdjustStockOpen(true)}
                    disabled={Number(item.stock || 0) <= 0}
                    className="w-full sm:w-auto gap-2 border-border/80 hover:bg-muted font-medium cursor-pointer"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-primary" />
                    Adjust Stock
                  </Button>
                  {Number(item.stock || 0) <= 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      No stock available on-hand to adjust.
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">
                      Deduct damaged stock and update on-hand quantity.
                    </span>
                  )}
                </div>
              </TabsContent>
            )}

            {/* ────────── HISTORY TAB ────────── */}
            <TabsContent value="history" className="mt-4 space-y-3">
              {/* Category Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight text-foreground">
                    Transaction History
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Stock adjustments and system audit logs for this record
                  </p>
                </div>

                {/* Transaction Category Selector */}
                <div className="inline-flex items-center rounded-lg bg-muted/60 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setHistoryCategory("adjustments")}
                    className={cn(
                      "px-3 py-1 rounded-md font-medium transition cursor-pointer flex items-center gap-1.5",
                      historyCategory === "adjustments"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>Stock Adjustment</span>
                    <Badge variant="secondary" className="h-4 px-1 text-[10px] font-bold">
                      {adjustments.length}
                    </Badge>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHistoryCategory("audit")}
                    className={cn(
                      "px-3 py-1 rounded-md font-medium transition cursor-pointer flex items-center gap-1.5",
                      historyCategory === "audit"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>Audit Trail</span>
                    <Badge variant="secondary" className="h-4 px-1 text-[10px] font-bold">
                      {auditLogs.length}
                    </Badge>
                  </button>
                </div>
              </div>

              {/* 1. STOCK ADJUSTMENT VIEW */}
              {historyCategory === "adjustments" && (
                <div className="space-y-3">
                  {adjustments.length > 0 ? (
                    <div className="rounded-lg border border-border/70 overflow-hidden bg-card shadow-xs">
                      <Table>
                        <TableHeader className="bg-muted/40">
                          <TableRow>
                            <TableHead className="w-[95px] text-xs font-bold uppercase">
                              Adjustment #
                            </TableHead>
                            <TableHead className="w-[125px] text-xs font-bold uppercase">
                              Date & Time
                            </TableHead>
                            <TableHead className="text-xs font-bold uppercase">
                              Product
                            </TableHead>
                            <TableHead className="text-right text-xs font-bold uppercase">
                              Damaged
                            </TableHead>
                            <TableHead className="text-right text-xs font-bold uppercase">
                              Prev Stock
                            </TableHead>
                            <TableHead className="text-right text-xs font-bold uppercase">
                              Remaining
                            </TableHead>
                            <TableHead className="text-xs font-bold uppercase">
                              Reason / Remarks
                            </TableHead>
                            <TableHead className="text-xs font-bold uppercase">
                              Adjusted By
                            </TableHead>
                            <TableHead className="text-center text-xs font-bold uppercase">
                              Status
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {adjustments.map((adj) => (
                            <TableRow
                              key={adj.id}
                              onClick={() => {
                                setSelectedAdjustment(adj);
                                setDetailOpen(true);
                              }}
                              className="cursor-pointer hover:bg-muted/40 transition-colors group text-xs"
                            >
                              {/* Adjustment Number */}
                              <TableCell className="font-mono font-bold text-primary group-hover:underline">
                                {adj.adjustmentNumber}
                              </TableCell>

                              {/* Date & Time */}
                              <TableCell className="text-muted-foreground whitespace-nowrap">
                                {formatDisplayDateTime(adj.createdAt)}
                              </TableCell>

                              {/* Product */}
                              <TableCell className="font-medium text-foreground max-w-[130px] truncate">
                                {adj.itemName}
                              </TableCell>

                              {/* Damaged Quantity */}
                              <TableCell className="text-right font-bold text-destructive whitespace-nowrap">
                                -{adj.damagedQuantity} {adj.uom}
                              </TableCell>

                              {/* Previous Stock */}
                              <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                                {adj.previousStock} {adj.uom}
                              </TableCell>

                              {/* Remaining Stock */}
                              <TableCell className="text-right font-bold text-emerald-600 whitespace-nowrap">
                                {adj.remainingStock} {adj.uom}
                              </TableCell>

                              {/* Reason / Remarks */}
                              <TableCell
                                className="max-w-[180px] truncate text-muted-foreground"
                                title={adj.reason}
                              >
                                {adj.reason}
                              </TableCell>

                              {/* Adjusted By */}
                              <TableCell className="text-muted-foreground font-medium">
                                {adj.adjustedBy}
                              </TableCell>

                              {/* Status */}
                              <TableCell className="text-center whitespace-nowrap">
                                <StatusBadge tone="success">
                                  {adj.status}
                                </StatusBadge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground space-y-3 bg-muted/10">
                      <PackageMinus className="h-8 w-8 mx-auto text-muted-foreground/50" />
                      <div>
                        <div className="font-semibold text-foreground text-sm">
                          No Stock Adjustments
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          No damaged stock adjustments have been recorded for this item yet.
                        </div>
                      </div>
                      {Number(item.stock || 0) > 0 && (
                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setAdjustStockOpen(true)}
                            className="gap-1.5 text-xs font-semibold"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                            Adjust Damaged Stock
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 2. AUDIT TRAIL VIEW */}
              {historyCategory === "audit" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-xs text-muted-foreground font-medium">
                      Server Audit Log Records
                    </span>
                    {getAuditHistory && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={fetchAuditLogs}
                        disabled={auditLoading}
                        className="h-7 text-xs gap-1.5"
                      >
                        <RefreshCw
                          className={cn("h-3 w-3", auditLoading && "animate-spin")}
                        />
                        Refresh
                      </Button>
                    )}
                  </div>

                  {auditLoading ? (
                    <div className="flex flex-col items-center justify-center p-8 text-muted-foreground gap-2 rounded-lg border border-dashed">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs font-medium">
                        Fetching audit logs from server...
                      </span>
                    </div>
                  ) : auditLogs.length > 0 ? (
                    <div className="space-y-3">
                      {auditLogs.map((log) => {
                        const actionTone =
                          log.action === "INSERT"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                            : log.action === "UPDATE"
                            ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400"
                            : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400";

                        const formattedDate = log.performedDate
                          ? new Date(
                              log.performedDate > 1e11
                                ? log.performedDate
                                : log.performedDate * 1000
                            ).toLocaleString()
                          : "Just now";

                        const changes = log.fieldChanges
                          ? Object.entries(log.fieldChanges)
                          : [];
                        const performedByName = resolvePerformerName(log);

                        return (
                          <Card
                            key={log.auditId}
                            className="p-3 border text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 shrink-0">
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-[10px] font-bold uppercase",
                                    actionTone
                                  )}
                                >
                                  {log.action}
                                </Badge>
                                <span className="font-medium text-foreground">
                                  {performedByName}
                                </span>
                              </div>
                              <span className="text-[11px] text-muted-foreground">
                                {formattedDate}
                              </span>
                            </div>

                            {changes.length > 0 && (
                              <div className="rounded bg-muted/40 p-2.5 space-y-1.5 font-mono text-[11px]">
                                {changes.map(([field, diff]) => (
                                  <div
                                    key={field}
                                    className="flex items-start justify-between gap-3 border-b border-border/40 pb-1.5 last:border-0 last:pb-0"
                                  >
                                    <span className="font-semibold text-muted-foreground shrink-0 select-none">
                                      {field}:
                                    </span>
                                    <div className="text-right break-words flex-1 min-w-0 leading-relaxed">
                                      {Boolean(diff?.old) && (
                                        <span className="line-through text-red-500 mr-2 break-words">
                                          {formatAuditValue(diff.old)}
                                        </span>
                                      )}
                                      <span className="text-emerald-600 font-semibold break-words">
                                        {formatAuditValue(diff?.new ?? diff)}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground space-y-2">
                      <History className="h-8 w-8 mx-auto text-muted-foreground/50" />
                      <div>No audit events recorded yet for this entry.</div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Adjust Stock Drawer */}
        <AdjustStockDrawer
          open={adjustStockOpen}
          item={item}
          itemType={type === "spare" ? "spare" : "product"}
          onClose={() => setAdjustStockOpen(false)}
          onAdjustmentComplete={handleAdjustmentComplete}
        />

        {/* Adjustment Complete Details Modal */}
        <StockAdjustmentDetailDialog
          open={detailOpen}
          adjustment={selectedAdjustment}
          onOpenChange={setDetailOpen}
        />
      </SheetContent>
    </Sheet>
  );
}
