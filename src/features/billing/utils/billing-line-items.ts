import type { CatalogProductItem } from "../../../components/shared/catalog/ProductSelectCombobox.tsx";
import { extractSafeProductString as extractSafeString } from "../../../components/shared/catalog/catalog-string.utils.ts";
import type {
  ItemSearchResultItem,
  MasterOptionItem,
  MasterRecord,
} from "../../../types/masters.types.ts";

export type StringOrRecord =
  | string
  | number
  | boolean
  | null
  | undefined
  | Record<string, string | number | boolean | null | undefined>;

export interface QuotationTaxOption {
  id: string;
  name: string;
  rate: number;
  label: string;
}

export interface BillingPaymentMode {
  id: string;
  name: string;
  code?: string;
  isDefault?: boolean;
}

export function buildPaymentModeOptions(
  rawModes: Array<MasterOptionItem | MasterRecord>
): BillingPaymentMode[] {
  return rawModes
    .filter((r) => r.isActive !== false && Boolean(r.name || r.code || r.label))
    .map((r) => {
      const rec = r as MasterOptionItem &
        MasterRecord & { paymentModeId?: string; _id?: string; title?: string; isDefault?: boolean };
      return {
        id: String(rec.paymentModeId || rec.id || rec._id || rec.code || rec.name),
        name: extractSafeString(
          (rec.name || rec.label || rec.title || rec.code) as StringOrRecord,
          "Payment Mode"
        ),
        code: extractSafeString(rec.code as StringOrRecord, "") || undefined,
        isDefault: Boolean(rec.isDefault),
      };
    });
}

export interface LineItem {
  id: string;
  salesOrderItemId?: string;
  productId?: string;
  sparePartId?: string;
  serviceTypeId?: string;
  itemType?: "product" | "spare_part" | "service" | string;
  category?: string;
  name: string;
  sku: string;
  hsn: string;
  cost: number; // Offer Price / Unit Price after item discount
  mrp: number; // Unit MRP
  qty: number;
  discountType: "percent" | "amount";
  discountValue: number;
  offerPrice: number;
  tax?: number; // GST Rate % (e.g. 18)
  taxId?: string; // UUID of the tax record from backend
  taxAmount: number; // Calculated Tax for this line
  subtotal: number; // Taxable base
  total: number; // Line total with GST (taxable + taxAmount)
  installationRequired?: boolean;
  serviceRequired?: boolean;
  addToCustomerProfile?: boolean;
  batchAllocationMode?: "FEFO" | "MANUAL";
  batchAllocations?: Array<{
    batchId: string;
    batchNumber: string;
    expiryDate: string | null;
    quantity: number;
  }>;
}

export interface LineBreakdownTotals {
  grossProductTotal: number;
  grossSubtotalExcl: number;
  discountBase: number;
  discountAmt: number;
  discountPct: number;
  netProductValue: number;
  discountRatio: number;
  taxableAmt: number;
  gstAmt: number;
  grandTotal: number;
}

export function extractOptionRecords(
  res:
    | MasterOptionItem[]
    | { data?: MasterOptionItem[] | MasterRecord[] }
    | MasterRecord[]
    | null
    | undefined
): Array<MasterOptionItem | MasterRecord> {
  if (Array.isArray(res)) return res;
  const data = (res as { data?: MasterOptionItem[] | MasterRecord[] } | null | undefined)?.data;
  return Array.isArray(data) ? data : [];
}

export function parseTaxRate(
  t:
    | MasterOptionItem
    | MasterRecord
    | QuotationTaxOption
    | Record<string, string | number | boolean | null | undefined>
    | null
    | undefined
): number {
  if (!t || typeof t !== "object") return 0;
  const obj = t as {
    rate?: number | string;
    name?: string;
    taxName?: string;
    label?: string;
    code?: string;
  };
  if (obj.rate !== undefined && !Number.isNaN(Number(obj.rate))) return Number(obj.rate);
  const match = String(obj.name || obj.taxName || obj.label || obj.code || "").match(
    /(\d+(?:\.\d+)?)/
  );
  return match ? parseFloat(match[1]) : 0;
}

export function buildTaxOptionsAndMap(
  rawTaxes: Array<MasterOptionItem | MasterRecord>
): { taxOptions: QuotationTaxOption[]; taxRateMap: Record<string, number> } {
  const taxRateMap: Record<string, number> = {};
  rawTaxes.forEach((t) => {
    const rec = t as MasterOptionItem & MasterRecord & { taxId?: string; taxName?: string; _id?: string };
    const rateVal = parseTaxRate(rec);
    if (rec.taxId) taxRateMap[String(rec.taxId)] = rateVal;
    if (rec.id) taxRateMap[String(rec.id)] = rateVal;
    if (rec.code) {
      taxRateMap[String(rec.code)] = rateVal;
      taxRateMap[String(rec.code).toLowerCase()] = rateVal;
    }
    if (rec._id) taxRateMap[String(rec._id)] = rateVal;
    if (rec.name) taxRateMap[String(rec.name).toLowerCase()] = rateVal;
    if (rec.label) taxRateMap[String(rec.label).toLowerCase()] = rateVal;
  });

  const mappedTaxes: QuotationTaxOption[] = rawTaxes
    .filter((t) => t.isActive !== false)
    .map((t) => {
      const rec = t as MasterOptionItem & MasterRecord & { taxId?: string; taxName?: string; _id?: string };
      const rateVal = parseTaxRate(rec);
      const nameVal = extractSafeString(
        (rec.name || rec.taxName || rec.label) as StringOrRecord,
        `GST ${rateVal}%`
      );
      const id = String(rec.taxId || rec.id || rec._id || rec.code || nameVal);
      const label = nameVal.toLowerCase().includes("gst")
        ? nameVal.includes("%")
          ? nameVal
          : `${nameVal} (${rateVal}%)`
        : `${rateVal}% GST (${nameVal})`;

      return { id, name: nameVal, rate: rateVal, label };
    })
    .sort((a, b) => a.rate - b.rate);

  const seenRates = new Set<number>();
  const taxOptions: QuotationTaxOption[] = [];
  for (const tax of mappedTaxes) {
    if (!seenRates.has(tax.rate)) {
      seenRates.add(tax.rate);
      taxOptions.push(tax);
    }
  }

  return { taxOptions, taxRateMap };
}

export function resolveProductGstRate(
  prod:
    | CatalogProductItem
    | MasterRecord
    | ItemSearchResultItem
    | Record<string, string | number | boolean | null | undefined>,
  taxRateMap?: Record<string, number>
): number | undefined {
  if (!prod || typeof prod !== "object") return undefined;
  const p = prod as Record<
    string,
    | string
    | number
    | boolean
    | null
    | undefined
    | { rate?: number; taxRate?: number; name?: string; id?: string }
  >;
  const direct = p.gstRate ?? p.taxRate ?? p.rate;
  if (direct !== undefined && !Number.isNaN(Number(direct))) return Number(direct);

  const taxObj =
    typeof p.tax === "object" && p.tax
      ? (p.tax as { rate?: number; taxRate?: number; name?: string; id?: string })
      : undefined;
  const taxRate = taxObj?.rate ?? taxObj?.taxRate;
  if (taxRate !== undefined && !Number.isNaN(Number(taxRate))) return Number(taxRate);

  const taxStr = String(taxObj?.name || p.tax || "").trim();
  const taxId = String(taxObj?.id || p.taxId || "");
  if (taxId && taxRateMap?.[taxId] !== undefined) return taxRateMap[taxId];
  if (taxStr && taxRateMap?.[taxStr] !== undefined) return taxRateMap[taxStr];
  if (taxStr && taxRateMap?.[taxStr.toLowerCase()] !== undefined) {
    return taxRateMap[taxStr.toLowerCase()];
  }

  const match = taxStr.match(/(\d+(?:\.\d+)?)\s*%/);
  if (match) return parseFloat(match[1]);

  const num = typeof p.tax === "number" ? p.tax : parseFloat(taxStr);
  return !Number.isNaN(num) && num >= 0 && num <= 100 ? num : undefined;
}

export function mapItemSearchResultsToCatalog(
  rawProds: ItemSearchResultItem[],
  taxRateMap?: Record<string, number>
): CatalogProductItem[] {
  return rawProds
    .filter((r) => r.isActive !== false && Boolean(r.name || r.code))
    .map((r) => {
      const costVal = Number(r.cost ?? r.costPrice ?? 0);
      const mrpVal = Number(r.mrp ?? r.sellPrice ?? costVal ?? 0);
      const sellPriceVal = Number(r.sellPrice ?? r.price ?? mrpVal ?? 0);
      const priceVal = sellPriceVal > 0 ? sellPriceVal : mrpVal;
      const nameVal = extractSafeString((r.name || r.code) as StringOrRecord, "Product");
      const codeVal = extractSafeString((r.code || r.sku || r.barcode) as StringOrRecord, "") || undefined;
      const hsnVal = extractSafeString(r.hsn as StringOrRecord, "8421") || "8421";
      const categoryVal =
        extractSafeString((r.category || (r as { type?: string }).type) as StringOrRecord, "") ||
        undefined;
      const gstRateVal = resolveProductGstRate(r, taxRateMap);
      const stockVal =
        r.stock !== undefined && r.stock !== null && !Number.isNaN(Number(r.stock))
          ? Number(r.stock)
          : undefined;

      return {
        id: String(r.id || r.code || r.name),
        name: nameVal,
        code: codeVal,
        mrp: mrpVal,
        sellPrice: sellPriceVal,
        cost: costVal,
        price: priceVal,
        hsn: hsnVal,
        category: categoryVal,
        gstRate: gstRateVal,
        taxId:
          r.taxId || (typeof r.tax === "object" && r.tax && "id" in r.tax ? String(r.tax.id) : undefined),
        stock: stockVal,
        storeStock: r.storeStock !== undefined && r.storeStock !== null ? Number(r.storeStock) : stockVal,
        fieldStock: r.fieldStock !== undefined && r.fieldStock !== null ? Number(r.fieldStock) : undefined,
        totalStock: r.totalStock !== undefined && r.totalStock !== null ? Number(r.totalStock) : undefined,
        negativeStockAllowed: Boolean((r as { negativeStockAllowed?: boolean }).negativeStockAllowed),
        installationRequired: (r as { installationRequired?: boolean }).installationRequired !== false,
        serviceRequired: (r as { serviceRequired?: boolean }).serviceRequired !== false,
      };
    });
}

export function createEmptyLineItem(): LineItem {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: undefined,
    sparePartId: undefined,
    serviceTypeId: undefined,
    itemType: "product",
    name: "",
    sku: "",
    hsn: "",
    cost: 0,
    mrp: 0,
    qty: 1,
    discountType: "amount",
    discountValue: 0,
    offerPrice: 0,
    tax: undefined,
    taxId: undefined,
    taxAmount: 0,
    subtotal: 0,
    total: 0,
  };
}

const round2 = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export function calculateLineItem(
  target: LineItem,
  updates: Partial<LineItem>,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const name = updates.name !== undefined ? updates.name : target.name;
  const productId = updates.productId !== undefined ? updates.productId : target.productId;
  const sparePartId = updates.sparePartId !== undefined ? updates.sparePartId : target.sparePartId;
  const serviceTypeId =
    updates.serviceTypeId !== undefined ? updates.serviceTypeId : target.serviceTypeId;
  const itemType = updates.itemType !== undefined ? updates.itemType : target.itemType;
  const taxId = updates.taxId !== undefined ? updates.taxId : target.taxId;
  const sku = updates.sku !== undefined ? updates.sku : target.sku;
  const hsn = updates.hsn !== undefined ? updates.hsn : target.hsn;
  const qty = Math.max(1, updates.qty ?? target.qty ?? 1);
  let mrp = Math.max(0, updates.mrp ?? target.mrp ?? 0);
  let discountType = updates.discountType ?? target.discountType ?? "amount";
  let discountValue = target.discountValue ?? 0;
  let offerPrice = target.offerPrice ?? target.cost ?? mrp;
  const tax = updates.tax !== undefined ? updates.tax : target.tax;

  if (
    updates.discountType !== undefined &&
    updates.discountValue === undefined &&
    updates.offerPrice === undefined
  ) {
    discountType = updates.discountType;
    if (discountType !== target.discountType) {
      if (discountType === "amount") {
        const clampedPct = Math.min(100, Math.max(0, target.discountValue ?? 0));
        discountValue = mrp > 0 ? round2((mrp * clampedPct) / 100) : 0;
      } else {
        const clampedAmt = Math.min(mrp, Math.max(0, target.discountValue ?? 0));
        discountValue = mrp > 0 ? round2((clampedAmt / mrp) * 100) : 0;
      }
    }
    offerPrice =
      discountType === "percent"
        ? round2(Math.max(0, mrp - (mrp * discountValue) / 100))
        : round2(Math.max(0, mrp - discountValue));
  } else if (updates.offerPrice !== undefined || updates.cost !== undefined) {
    const rawPrice = updates.offerPrice !== undefined ? updates.offerPrice : (updates.cost ?? 0);
    offerPrice = Math.max(0, rawPrice);
    if (offerPrice > mrp) {
      mrp = offerPrice;
      discountValue = 0;
    } else if (mrp > 0 && offerPrice < mrp) {
      discountValue =
        discountType === "amount"
          ? round2(mrp - offerPrice)
          : round2(((mrp - offerPrice) / mrp) * 100);
    } else {
      discountValue = 0;
    }
  } else if (updates.discountValue !== undefined) {
    const rawVal = Math.max(0, updates.discountValue);
    if (discountType === "percent") {
      discountValue = Math.min(100, rawVal);
      offerPrice = round2(Math.max(0, mrp - (mrp * discountValue) / 100));
    } else {
      discountValue = Math.min(mrp, rawVal);
      offerPrice = round2(Math.max(0, mrp - discountValue));
    }
  } else if (updates.mrp !== undefined) {
    if (discountValue > 0) {
      if (discountType === "percent") {
        offerPrice = round2(Math.max(0, mrp - (mrp * discountValue) / 100));
      } else {
        discountValue = Math.min(mrp, discountValue);
        offerPrice = round2(Math.max(0, mrp - discountValue));
      }
    } else {
      offerPrice = mrp;
    }
  }

  const rawLineAmount = qty * offerPrice;
  const effectiveGst = tax !== undefined ? Math.max(0, tax) : 0;
  let taxableAmount = 0;
  let taxAmount = 0;
  let total = 0;

  if (gstOption === "Included") {
    total = rawLineAmount;
    taxableAmount =
      effectiveGst > 0 ? Math.round((total / (1 + effectiveGst / 100)) * 100) / 100 : total;
    taxAmount = Math.round((total - taxableAmount) * 100) / 100;
  } else {
    taxableAmount = rawLineAmount;
    taxAmount = effectiveGst > 0 ? Math.round((taxableAmount * effectiveGst) / 100) : 0;
    total = taxableAmount + taxAmount;
  }

  return {
    id: target.id,
    salesOrderItemId:
      updates.salesOrderItemId !== undefined ? updates.salesOrderItemId : target.salesOrderItemId,
    productId,
    sparePartId,
    serviceTypeId,
    itemType,
    category: updates.category !== undefined ? updates.category : target.category,
    taxId,
    name,
    sku,
    hsn,
    cost: offerPrice,
    mrp,
    qty,
    discountType,
    discountValue,
    offerPrice,
    tax,
    taxAmount,
    subtotal: taxableAmount,
    total,
    installationRequired:
      updates.installationRequired !== undefined
        ? updates.installationRequired
        : target.installationRequired,
    serviceRequired:
      updates.serviceRequired !== undefined ? updates.serviceRequired : target.serviceRequired,
    addToCustomerProfile:
      updates.addToCustomerProfile !== undefined
        ? updates.addToCustomerProfile
        : target.addToCustomerProfile,
    batchAllocationMode:
      updates.batchAllocationMode !== undefined
        ? updates.batchAllocationMode
        : target.batchAllocationMode,
    batchAllocations:
      updates.batchAllocations !== undefined
        ? updates.batchAllocations
        : target.batchAllocations,
  };
}

export interface SavedOrderItemInput {
  id?: string | null;
  salesOrderItemId?: string | null;
  productId?: string | null;
  sparePartId?: string | null;
  serviceTypeId?: string | null;
  itemName?: string | null;
  sku?: string | null;
  hsn?: string | null;
  itemType?: "product" | "spare_part" | "service" | string | null;
  quantity?: number | string | null;
  unitPrice?: number | string | null;
  unitMrp?: number | string | null;
  discountAmount?: number | string | null;
  gstRate?: number | string | null;
  taxId?: string | null;
  taxableAmount?: number | string | null;
  taxAmount?: number | string | null;
  lineTotal?: number | string | null;
  addToCustomerProfile?: boolean | null;
}

/**
 * Hydrates a saved sales order line item (where `unitPrice` is GST-exclusive
 * and `discountAmount` is the total line discount) into a `LineItem` matching
 * the `gstOption` tax basis used by the billing editor.
 */
export function hydrateLineItemFromSavedOrder(
  it: SavedOrderItemInput,
  id: string,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const exclusiveUnitPrice = Number(it.unitPrice || 0);
  const qty = Math.max(1, Number(it.quantity || 1));
  const gstRate = Number(it.gstRate || 0);
  const subtotal = Number(it.taxableAmount || exclusiveUnitPrice * qty);
  const taxAmount = Number(it.taxAmount || (subtotal * gstRate) / 100);
  const total = Number(it.lineTotal || subtotal + taxAmount);

  const unitOfferPrice =
    gstOption === "Included"
      ? total > 0
        ? round2(total / qty)
        : gstRate > 0
          ? round2(exclusiveUnitPrice * (1 + gstRate / 100))
          : exclusiveUnitPrice
      : exclusiveUnitPrice;

  const savedLineDiscount = Number(it.discountAmount || 0);
  const unitDiscount = round2(savedLineDiscount / qty);
  const mrp = Math.max(Number(it.unitMrp || 0), unitOfferPrice);

  return {
    id,
    salesOrderItemId: it.id || it.salesOrderItemId || undefined,
    productId: it.productId || undefined,
    sparePartId: it.sparePartId || undefined,
    serviceTypeId: it.serviceTypeId || undefined,
    name: it.itemName || "Item",
    sku: it.sku || "",
    hsn: it.hsn || "8421",
    mrp,
    cost: unitOfferPrice,
    qty,
    discountType: "amount",
    discountValue: unitDiscount,
    offerPrice: unitOfferPrice,
    tax: gstRate,
    taxId: it.taxId || undefined,
    taxAmount,
    subtotal,
    total,
    itemType: it.itemType || "product",
    addToCustomerProfile:
      it.addToCustomerProfile !== undefined && it.addToCustomerProfile !== null
        ? Boolean(it.addToCustomerProfile)
        : undefined,
  };
}

export function resolveItemType(
  prod:
    | CatalogProductItem
    | MasterRecord
    | ItemSearchResultItem
    | Record<string, string | number | boolean | null | undefined>
    | null
    | undefined
): "product" | "spare_part" | "service" {
  if (!prod || typeof prod !== "object") return "product";
  const p = prod as Record<string, string | number | boolean | null | undefined>;
  const cat = String(p.category || "").toLowerCase();
  const type = String(p.itemType || p.type || "").toLowerCase();
  const code = String(p.code || p.sku || "").toLowerCase();
  if (cat.includes("spare") || type.includes("spare") || code.startsWith("spr")) return "spare_part";
  if (cat.includes("service") || type.includes("service") || code.startsWith("srv")) return "service";
  return "product";
}

export function matchesItem(
  item: LineItem,
  candidate: { id?: string; code?: string; name?: string }
): boolean {
  if (candidate.id) {
    if (item.sparePartId && item.sparePartId === candidate.id) return true;
    if (item.serviceTypeId && item.serviceTypeId === candidate.id) return true;
    if (item.productId && item.productId === candidate.id) return true;
  }
  if (candidate.code && item.sku && item.sku.toLowerCase() === candidate.code.toLowerCase()) {
    return true;
  }
  if (
    candidate.name &&
    item.name &&
    item.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export function populateItemFromCatalog(
  item: LineItem,
  prod: CatalogProductItem,
  defaultGstRate?: number,
  gstOption: "Included" | "Excluded" = "Included"
): LineItem {
  const itemType = resolveItemType(prod);
  const rawMrp = Number(prod.mrp ?? 0);
  const rawPrice = Number(prod.price ?? prod.sellPrice ?? prod.cost ?? 0);
  let mrp = rawMrp > 0 ? rawMrp : rawPrice > 0 ? rawPrice : 0;
  const salePrice = rawPrice > 0 ? rawPrice : mrp;
  if (salePrice > mrp) {
    mrp = salePrice;
  }

  let discountType: "percent" | "amount" = "amount";
  let discountValue = 0;
  let offerPrice = salePrice > 0 ? salePrice : mrp;

  if (mrp > 0 && offerPrice < mrp) {
    discountType = "amount";
    discountValue = mrp - offerPrice;
  } else {
    discountValue = 0;
    offerPrice = mrp;
  }

  const gstRate =
    prod.gstRate !== undefined && !Number.isNaN(Number(prod.gstRate))
      ? Number(prod.gstRate)
      : defaultGstRate;

  const qty = Math.max(1, item.qty || 1);
  const rawLineAmount = qty * offerPrice;
  const effectiveGst = gstRate !== undefined ? Math.max(0, gstRate) : 0;
  let taxableAmount = 0;
  let taxAmount = 0;
  let total = 0;

  if (gstOption === "Included") {
    total = rawLineAmount;
    taxableAmount =
      effectiveGst > 0 ? Math.round((total / (1 + effectiveGst / 100)) * 100) / 100 : total;
    taxAmount = Math.round((total - taxableAmount) * 100) / 100;
  } else {
    taxableAmount = rawLineAmount;
    taxAmount = effectiveGst > 0 ? Math.round((taxableAmount * effectiveGst) / 100) : 0;
    total = taxableAmount + taxAmount;
  }

  return {
    id: item.id || `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: itemType === "product" ? prod.id : undefined,
    sparePartId: itemType === "spare_part" ? prod.id : undefined,
    serviceTypeId: itemType === "service" ? prod.id : undefined,
    itemType,
    name: prod.name,
    sku: prod.code || "",
    hsn: prod.hsn || (itemType === "service" ? "9987" : "8421"),
    cost: offerPrice,
    mrp,
    qty,
    discountType,
    discountValue,
    offerPrice,
    tax: gstRate,
    taxId: prod.taxId,
    taxAmount,
    subtotal: taxableAmount,
    total,
    installationRequired: itemType === "product" ? prod.installationRequired !== false : false,
    serviceRequired: itemType === "product" ? prod.serviceRequired !== false : false,
    addToCustomerProfile: undefined,
  };
}

export function computeLineBreakdown(
  items: LineItem[],
  gstOption: "Included" | "Excluded",
  billDiscountType: "percent" | "amount",
  billDiscountValue: number,
  otherCharges = 0
): LineBreakdownTotals {
  const grossProductTotal = items.reduce((s, i) => s + (i.total || 0), 0);
  const grossSubtotalExcl = items.reduce((s, i) => s + (i.subtotal || 0), 0);
  const discountBase = gstOption === "Included" ? grossProductTotal : grossSubtotalExcl;

  let discountAmt = 0;
  if (billDiscountType === "percent") {
    const safePct = Math.min(100, Math.max(0, Number(billDiscountValue) || 0));
    discountAmt = Math.round((discountBase * safePct) / 100);
  } else {
    const safeAmt = Math.max(0, Number(billDiscountValue) || 0);
    discountAmt = Math.min(discountBase, safeAmt);
  }

  const discountPct =
    billDiscountType === "percent"
      ? Math.min(100, Math.max(0, Number(billDiscountValue) || 0))
      : discountBase > 0
        ? Math.round((discountAmt / discountBase) * 100)
        : 0;

  const netProductValue = Math.max(0, discountBase - discountAmt);
  const discountRatio = discountBase > 0 ? netProductValue / discountBase : 1;

  let totalTaxable = 0;
  let totalGst = 0;

  items.forEach((item) => {
    const effectiveGst = item.tax !== undefined ? Math.max(0, item.tax) : 0;
    if (gstOption === "Included") {
      const itemNetTotal = (item.total || 0) * discountRatio;
      const itemTaxable = effectiveGst > 0 ? itemNetTotal / (1 + effectiveGst / 100) : itemNetTotal;
      totalTaxable += itemTaxable;
      totalGst += itemNetTotal - itemTaxable;
    } else {
      const itemTaxable = (item.subtotal || 0) * discountRatio;
      totalTaxable += itemTaxable;
      totalGst += (itemTaxable * effectiveGst) / 100;
    }
  });

  const taxableAmt = Math.round(totalTaxable);
  const gstAmt = Math.round(totalGst);
  const otherAmt = Number(otherCharges) || 0;
  const grandTotal =
    gstOption === "Included"
      ? Math.round(netProductValue + otherAmt)
      : Math.round(taxableAmt + gstAmt + otherAmt);

  return {
    grossProductTotal,
    grossSubtotalExcl,
    discountBase,
    discountAmt,
    discountPct,
    netProductValue,
    discountRatio,
    taxableAmt,
    gstAmt,
    grandTotal,
  };
}
