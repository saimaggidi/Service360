import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { toMediaAssets } from "@/features/media/media.types";
import { StorageRepository, getOrgScopedStorageKey } from "@/services/storage/repository.service";
import { toSafeDate } from "@/lib/date-utils";
import { parseColorData } from "@/types/masters.types";
import type {
  MasterResourceKey,
  MasterRecord,
  MasterListResult,
  MasterCounts,
  MasterTableCount,
  CreateMasterInput,
  UpdateMasterInput,
  MasterAuditRecord,
  MasterQueryParams,
  MasterOptionItem,
  RoleDto,
  CreateRoleInput,
  UpdateRoleInput,
  MasterFieldValue,
  MasterSpares,
  MasterSpecs,
  MasterSpareTuple,
  ItemSearchResultItem,
  ItemSearchParams,
  BarcodeItemType,
  BarcodeMasterItem,
  BarcodeMasterListResult,
  BarcodeQueryParams,
  UpdateBarcodeInput,
} from "@/types/masters.types";

export interface MasterRow {
  id: string;
  code: string;
  name: string;
  description: string;
  order: number;
  color?: string;
  isDefault?: boolean;
  status: "Active" | "Inactive";
  createdAt: string;
  updatedAt: string;
  mainAreas?: string[];
  referencePerson?: string;
  referencePhone?: string;
  meta?: Record<string, any>;
  images?: string[];
}

export const MASTER_KEY_TO_RESOURCE: Record<string, MasterResourceKey> = {
  // Dedicated Master Resources
  "location": "locations",
  "locations": "locations",
  "lead-src": "lead-sources",
  "lead-sources": "lead-sources",
  "prod-cat": "product-categories",
  "product-category": "product-categories",
  "product-categories": "product-categories",
  "category": "product-categories",
  "service-type": "service-types",
  "service-types": "service-types",
  "svc-type": "service-types",
  "tax": "taxes",
  "taxes": "taxes",
  "product": "products",
  "products": "products",
  "spare": "spare-parts",
  "spare-part": "spare-parts",
  "spare-parts": "spare-parts",
  "sparePart": "spare-parts",
  "amc": "amc-plans",
  "amcPlan": "amc-plans",
  "amc-plan": "amc-plans",
  "amc-plans": "amc-plans",
  "warranty": "warranties",
  "warranties": "warranties",
  "supplier": "suppliers",
  "suppliers": "suppliers",
  "pay-mode": "payment-modes",
  "payment-modes": "payment-modes",
  "exp-for": "expense-for-persons",
  "expense-for-persons": "expense-for-persons",

  // Simple Master Resources
  "color-master": "colors",
  "color": "colors",
  "colors": "colors",
  "cust-cat": "customer-categories",
  "customer-categories": "customer-categories",
  "cust-type": "customer-types",
  "customer-types": "customer-types",
  "cust-tag": "customer-tags",
  "customer-tags": "customer-tags",
  "lead-status": "lead-statuses",
  "lead-statuses": "lead-statuses",
  "fu-type": "follow-up-types",
  "follow-up-types": "follow-up-types",
  "fu-result": "follow-up-results",
  "follow-up-results": "follow-up-results",
  "priority": "priorities",
  "priorities": "priorities",
  "lost": "lost-reasons",
  "lost-reasons": "lost-reasons",
  "brand": "brands",
  "brands": "brands",
  "uom": "units",
  "units": "units",
  "warranty-type": "warranty-types",
  "warranty-types": "warranty-types",
  "comp-type": "complaint-types",
  "complaint-types": "complaint-types",
  "svc-status": "service-statuses",
  "service-statuses": "service-statuses",
  "skill": "skills",
  "skills": "skills",
  "visit-type": "visit-types",
  "visit-types": "visit-types",
  "stk-reason": "stock-adjustment-reasons",
  "stock-adjustment-reasons": "stock-adjustment-reasons",
  "quot-status": "quotation-statuses",
  "quotation-statuses": "quotation-statuses",
  "sales-status": "sales-statuses",
  "sales-statuses": "sales-statuses",
  "exp-cat": "expense-categories",
  "expense-categories": "expense-categories",
  "role": "roles",
  "roles": "roles",
  "employeeRole": "roles",
  "employee-role": "roles",
  "barcode": "barcodes",
  "barcodes": "barcodes",
};

/**
 * Resource-specific primary key field mapping.
 * Maps each master resource to its dedicated primary key property on MasterRecord.
 */
export const RESOURCE_PRIMARY_KEY_MAP: Record<string, keyof MasterRecord> = {
  // Roles
  "roles": "id",
  "role": "id",

  // Dedicated Masters
  "locations": "locationId",
  "location": "locationId",
  "lead-sources": "leadSourceId",
  "lead-src": "leadSourceId",
  "product-categories": "productCategoryId",
  "product-category": "productCategoryId",
  "prod-cat": "productCategoryId",
  "category": "productCategoryId",
  "service-types": "serviceTypeId",
  "service-type": "serviceTypeId",
  "svc-type": "serviceTypeId",
  "taxes": "taxId",
  "tax": "taxId",
  "products": "productId",
  "product": "productId",
  "spare-parts": "sparePartId",
  "spare-part": "sparePartId",
  "sparePart": "sparePartId",
  "spare": "sparePartId",
  "amc-plans": "amcPlanId",
  "amc-plan": "amcPlanId",
  "amcPlan": "amcPlanId",
  "amc": "amcPlanId",
  "warranties": "warrantyId",
  "warranty": "warrantyId",
  "suppliers": "supplierId",
  "supplier": "supplierId",
  "payment-modes": "paymentModeId",
  "payment-mode": "paymentModeId",
  "pay-mode": "paymentModeId",

  // Simple Masters
  "colors": "colorId",
  "color": "colorId",
  "color-master": "colorId",
  "customer-categories": "customerCategoryId",
  "customer-category": "customerCategoryId",
  "cust-cat": "customerCategoryId",
  "customer-types": "customerTypeId",
  "customer-type": "customerTypeId",
  "cust-type": "customerTypeId",
  "customer-tags": "customerTagId",
  "customer-tag": "customerTagId",
  "cust-tag": "customerTagId",
  "lead-statuses": "leadStatusId",
  "lead-status": "leadStatusId",
  "follow-up-types": "followUpTypeId",
  "follow-up-type": "followUpTypeId",
  "fu-type": "followUpTypeId",
  "follow-up-results": "followUpResultId",
  "follow-up-result": "followUpResultId",
  "fu-result": "followUpResultId",
  "priorities": "priorityId",
  "priority": "priorityId",
  "lost-reasons": "lostReasonId",
  "lost-reason": "lostReasonId",
  "lost": "lostReasonId",
  "brands": "brandId",
  "brand": "brandId",
  "units": "unitId",
  "unit": "unitId",
  "uom": "unitId",
  "warranty-types": "warrantyTypeId",
  "warranty-type": "warrantyTypeId",
  "complaint-types": "complaintTypeId",
  "complaint-type": "complaintTypeId",
  "comp-type": "complaintTypeId",
  "service-statuses": "serviceStatusId",
  "service-status": "serviceStatusId",
  "svc-status": "serviceStatusId",
  "skills": "skillId",
  "skill": "skillId",
  "visit-types": "visitTypeId",
  "visit-type": "visitTypeId",
  "stock-adjustment-reasons": "stockAdjustmentReasonId",
  "stock-adjustment-reason": "stockAdjustmentReasonId",
  "stk-reason": "stockAdjustmentReasonId",
  "quotation-statuses": "quotationStatusId",
  "quotation-status": "quotationStatusId",
  "quot-status": "quotationStatusId",
  "sales-statuses": "salesStatusId",
  "sales-status": "salesStatusId",
  "expense-categories": "expenseCategoryId",
  "expense-category": "expenseCategoryId",
  "exp-cat": "expenseCategoryId",
};

/**
 * Extracts the primary ID from a MasterRecord for a given resource or generic record
 */
export function getMasterRecordId(record: MasterRecord, resourceOrKey?: string): string {
  if (!record) return "";

  // 1. If resource or key is provided, look up that resource's primary key first
  if (resourceOrKey) {
    const primaryKeyField = RESOURCE_PRIMARY_KEY_MAP[resourceOrKey];
    if (primaryKeyField && record[primaryKeyField]) {
      return String(record[primaryKeyField]);
    }
  }

  // 2. Direct primary ID or Mongo _id
  if (record.id && typeof record.id === "string") return record.id;
  if (record._id && typeof record._id === "string") return record._id;

  // 3. Entity-specific primary keys in priority order (never choose generic foreign keys over entity IDs)
  return (
    record.sparePartId ||
    record.productId ||
    record.amcPlanId ||
    record.warrantyId ||
    record.supplierId ||
    record.paymentModeId ||
    record.productCategoryId ||
    record.locationId ||
    record.leadSourceId ||
    record.serviceTypeId ||
    record.brandId ||
    record.unitId ||
    record.colorId ||
    record.customerCategoryId ||
    record.customerTypeId ||
    record.customerTagId ||
    record.leadStatusId ||
    record.followUpTypeId ||
    record.followUpResultId ||
    record.priorityId ||
    record.lostReasonId ||
    record.warrantyTypeId ||
    record.complaintTypeId ||
    record.serviceStatusId ||
    record.skillId ||
    record.visitTypeId ||
    record.stockAdjustmentReasonId ||
    record.quotationStatusId ||
    record.salesStatusId ||
    record.expenseCategoryId ||
    record.taxId ||
    record.id ||
    record._id ||
    ""
  );
}



export function extractStringValue(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const resolved = obj.name || obj.label || obj.title || obj.code;
    return typeof resolved === "string" ? resolved : "";
  }
  return "";
}

/**
 * Converts a backend API MasterRecord to frontend MasterRow
 */
export function masterRecordToRow(record: MasterRecord, resourceOrKey?: string): MasterRow {
  const id = getMasterRecordId(record, resourceOrKey);
  const meta: Record<string, any> = { ...record };

  // Common entity properties
  if (record.hsn) meta.hsn = extractStringValue(record.hsn) || record.hsn;
  if (record.taxId !== undefined && record.taxId !== null && record.taxId !== "") {
    meta.taxId = extractStringValue(record.taxId) || record.taxId;
  }
  if (record.taxName) meta.taxName = extractStringValue(record.taxName) || record.taxName;
  if (record.taxRate !== undefined && record.taxRate !== null) meta.taxRate = Number(record.taxRate);
  if (record.mainAreas) meta.mainAreas = record.mainAreas;
  if (record.referencePerson) meta.referencePerson = extractStringValue(record.referencePerson) || record.referencePerson;
  if (record.referencePhone) meta.referencePhone = extractStringValue(record.referencePhone) || record.referencePhone;
  if (record.phone) meta.phone = extractStringValue(record.phone) || record.phone;
  if (record.reasonCategory) meta.reasonCategory = extractStringValue(record.reasonCategory) || record.reasonCategory;

  // Service Type & Taxes
  if (record.price !== undefined && record.price !== null) meta.price = record.price;
  if (record.rate !== undefined && record.rate !== null) meta.rate = record.rate;
  if (record.cgst !== undefined && record.cgst !== null) meta.cgst = record.cgst;
  if (record.sgst !== undefined && record.sgst !== null) meta.sgst = record.sgst;
  if (record.igst !== undefined && record.igst !== null) meta.igst = record.igst;

  // Products & Spare Parts
  if (record.sku) meta.sku = extractStringValue(record.sku) || record.sku;
  if (resourceOrKey === "barcodes" || resourceOrKey === "barcode") {
    meta.itemType = record.itemType;
    meta.productSku = record.sku || "";
    meta.barcode = record.barcode || "";
    meta.barcodeOption = record.barcodeOption || "auto";
    meta.type = record.barcodeOption === "manual" ? "Enter Manually" : "Auto Generated";
    meta.mrp = Number(record.mrp ?? 0);
    meta.sellPrice = Number(record.sellPrice ?? 0);
  }
  if (record.brandId) meta.brandId = record.brandId;
  if (record.categoryId) meta.categoryId = record.categoryId;
  if (record.colorId) meta.colorId = record.colorId;

  const rawBrand = record.brand || record.brandName;
  if (rawBrand) {
    meta.brand = extractStringValue(rawBrand) || "";
    if (typeof rawBrand === "object" && rawBrand.id) {
      meta.brandId = meta.brandId || rawBrand.id;
    }
  }

  const rawCategory = record.category || record.categoryName || record.productCategory;
  if (rawCategory) {
    meta.category = extractStringValue(rawCategory) || "";
    if (typeof rawCategory === "object" && rawCategory.id) {
      meta.categoryId = meta.categoryId || rawCategory.id;
    }
  }

  const rawColor = record.color || record.colorName;
  if (rawColor) {
    const { id: cId, code: cCode, name: cName, hex: cHex } = parseColorData(rawColor, meta);
    if (cId) meta.colorId = cId;
    if (cCode) meta.colorCode = cCode;
    if (cName) meta.colorName = cName;
    if (cHex) meta.colorHex = cHex;
    meta.color = cName || cHex || (typeof rawColor === "string" ? rawColor : "");
  }

  const rawParent = record.parentProduct || record.productName || record.product || record.compatibleProduct;
  if (rawParent) {
    meta.parentProduct = extractStringValue(rawParent) || "";
    if (typeof rawParent === "object" && rawParent.id) {
      meta.productId = meta.productId || rawParent.id;
    }
  }

  if (record.mrp !== undefined && record.mrp !== null) meta.mrp = record.mrp;
  if (record.sellPrice !== undefined && record.sellPrice !== null) {
    meta.sellPrice = record.sellPrice;
    meta.price = record.sellPrice;
    meta.sell = record.sellPrice;
  } else if (record.price !== undefined && record.price !== null) {
    meta.sellPrice = record.price;
    meta.price = record.price;
    meta.sell = record.price;
  }
  if (record.cost !== undefined && record.cost !== null) meta.cost = record.cost;
  if (record.taxId) meta.taxId = record.taxId;

  const rawTax = record.tax || record.taxName;
  if (rawTax) {
    meta.tax = extractStringValue(rawTax) || (typeof rawTax === "object" && rawTax.rate !== undefined ? `${rawTax.rate}%` : "");
    if (typeof rawTax === "object" && rawTax.id) {
      meta.taxId = meta.taxId || rawTax.id;
    }
  }

  if (record.unitId) meta.unitId = record.unitId;
  const rawUnit = record.uom || record.unit || record.unitName;
  if (rawUnit) {
    meta.uom = extractStringValue(rawUnit) || "";
    if (typeof rawUnit === "object" && rawUnit.id) {
      meta.unitId = meta.unitId || rawUnit.id;
    }
  }

  if (record.stock !== undefined && record.stock !== null) meta.stock = record.stock;
  if (record.reorderLevel !== undefined && record.reorderLevel !== null) {
    meta.reorderLevel = record.reorderLevel;
    meta.reorder = record.reorderLevel;
  }
  if (record.negativeStockAllowed !== undefined && record.negativeStockAllowed !== null) {
    meta.negativeStockAllowed = record.negativeStockAllowed;
  }
  if (record.specs) meta.specs = record.specs;
  if (record.warrantyMonths !== undefined && record.warrantyMonths !== null) meta.warrantyMonths = record.warrantyMonths;
  if (record.installationRequired !== undefined && record.installationRequired !== null) {
    meta.installationRequired = Boolean(record.installationRequired);
  }
  if (record.serviceRequired !== undefined && record.serviceRequired !== null) {
    meta.serviceRequired = Boolean(record.serviceRequired);
  }
  if (record.warrantyTypeId) meta.warrantyTypeId = record.warrantyTypeId;

  const rawWarranty = record.warranty || record.warrantyName;
  if (rawWarranty) {
    meta.warranty = extractStringValue(rawWarranty) || "";
    if (typeof rawWarranty === "object" && rawWarranty.id) {
      meta.warrantyId = meta.warrantyId || rawWarranty.id;
    }
  }

  const rawWarrantyType = record.warrantyType || record.warrantyTypeName;
  if (rawWarrantyType) {
    meta.warrantyType = extractStringValue(rawWarrantyType) || "";
    if (typeof rawWarrantyType === "object" && rawWarrantyType.id) {
      meta.warrantyTypeId = meta.warrantyTypeId || rawWarrantyType.id;
    }
  }

  const rawSpares =
    record.spares ||
    record.spareParts ||
    (record.meta?.spares as MasterSpares | undefined) ||
    (record.meta?.spareParts as MasterSpares | undefined);
  if (Array.isArray(rawSpares)) {
    meta.spares = (rawSpares as Array<unknown>)
      .map((sp: unknown) => {
        if (Array.isArray(sp)) {
          return [extractStringValue(sp[0]) || "", Number(sp[1]) || 1, Number(sp[2]) || 12] as MasterSpareTuple;
        }
        if (sp && typeof sp === "object") {
          const spObj = sp as Record<string, unknown>;
          return [
            extractStringValue(spObj.name || spObj.sparePartName || spObj.label || spObj.code) || "",
            Number(spObj.quantity || spObj.qty || 1),
            Number(spObj.warrantyMonths || spObj.warranty || 12),
          ] as MasterSpareTuple;
        }
        return [extractStringValue(sp) || "", 1, 12] as MasterSpareTuple;
      })
      .filter((sp) => sp[0].trim() !== "");
  }

  // Images stored in object storage (R2) come back as media objects plus
  // `imageUrl`. They are authoritative: legacy string images and the
  // localStorage overrides below must not shadow them.
  const serverMedia = toMediaAssets(record.images);
  const hasServerMedia = record.imageUrl !== undefined || serverMedia.length > 0;
  if (hasServerMedia) {
    meta.media = serverMedia;
    meta.images = serverMedia.map((m) => m.url);
    meta.image = record.imageUrl || serverMedia[0]?.url || "";
  } else {
    const rawImage =
      record.image ||
      (Array.isArray(record.images) && record.images[0]) ||
      (record.meta?.image as string | undefined);
    if (rawImage) meta.image = extractStringValue(rawImage) || rawImage;
    if (Array.isArray(record.images)) meta.images = record.images;
  }

  const rawSpecs = record.specs || (record.meta?.specs as MasterSpecs | undefined);
  if (rawSpecs) meta.specs = rawSpecs;

  if (record.taxRate !== undefined && record.taxRate !== null) {
    meta.taxRate = Number(record.taxRate);
  } else if (record.meta?.taxRate !== undefined && record.meta?.taxRate !== null) {
    meta.taxRate = Number(record.meta.taxRate);
  }

  if (record.barcodeOption) meta.barcodeOption = record.barcodeOption;
  if (record.barcode) meta.barcode = extractStringValue(record.barcode) || record.barcode;
  if (record.referralCommissionEnabled !== undefined && record.referralCommissionEnabled !== null) {
    meta.referralCommissionEnabled = Boolean(record.referralCommissionEnabled);
  }
  if (record.referralRewardType) meta.referralRewardType = record.referralRewardType;
  if (record.referralRewardValue !== undefined && record.referralRewardValue !== null) {
    meta.referralRewardValue = record.referralRewardValue;
  }
  if (record.renewalMonths !== undefined && record.renewalMonths !== null) meta.renewalMonths = record.renewalMonths;
  if (record.renewalType) meta.renewalType = record.renewalType;

  // AMC Plans & Warranties
  if (record.visits !== undefined && record.visits !== null) meta.visits = record.visits;
  if (record.coverage) meta.coverage = extractStringValue(record.coverage) || record.coverage;
  if (record.validityMonths !== undefined && record.validityMonths !== null) meta.validityMonths = record.validityMonths;
  if (record.includeUnderWarranty !== undefined && record.includeUnderWarranty !== null) {
    meta.includeUnderWarranty = record.includeUnderWarranty;
  }
  if (record.duration) meta.duration = extractStringValue(record.duration) || record.duration;

  // Suppliers
  if (record.contactPerson) meta.contactPerson = extractStringValue(record.contactPerson) || record.contactPerson;
  if (record.phone) meta.phone = extractStringValue(record.phone) || record.phone;
  if (record.email) meta.email = extractStringValue(record.email) || record.email;
  if (record.address) meta.address = extractStringValue(record.address) || record.address;
  if (record.gstin) meta.gstin = extractStringValue(record.gstin) || record.gstin;
  if (record.supplierType) meta.supplierType = extractStringValue(record.supplierType) || record.supplierType;

  // Payment Modes
  if (record.paymentType) meta.paymentType = extractStringValue(record.paymentType) || record.paymentType;
  if (record.currency) meta.currency = extractStringValue(record.currency) || record.currency;
  if (record.upiId) meta.upiId = extractStringValue(record.upiId) || record.upiId;
  if (record.bankName) meta.bankName = extractStringValue(record.bankName) || record.bankName;
  if (record.accountNo) meta.accountNo = extractStringValue(record.accountNo) || record.accountNo;
  if (record.ifsc) meta.ifsc = extractStringValue(record.ifsc) || record.ifsc;
  if (record.gateway) meta.gateway = extractStringValue(record.gateway) || record.gateway;
  if (record.charge !== undefined && record.charge !== null) meta.charge = record.charge;
  if (record.ledgerAccount) meta.ledgerAccount = extractStringValue(record.ledgerAccount) || record.ledgerAccount;
  if (record.instantSettlement !== undefined && record.instantSettlement !== null) {
    meta.instantSettlement = record.instantSettlement;
  }

  const rawOrder = record.displayOrder ?? record.display_order ?? record.order;
  const order = rawOrder !== undefined && rawOrder !== null && !isNaN(Number(rawOrder)) ? Number(rawOrder) : 10;

  const rawColorVal = typeof record.color === "object" && record.color !== null
    ? (record.color as Record<string, unknown>).hex ||
      (record.color as Record<string, unknown>).color ||
      (record.color as Record<string, unknown>).name
    : record.color;

  const rawName = extractStringValue(record.name) ||
    extractStringValue(record.productName) ||
    extractStringValue(record.sparePartName) ||
    extractStringValue(record.title) ||
    "";

  const isRole = resourceOrKey === "roles" || resourceOrKey === "role" || resourceOrKey === "employeeRole";
  const rawCode = extractStringValue(record.code) || (isRole ? "" : id) || "";
  const rawDesc = extractStringValue(record.description) || "—";

  const isSystem =
    record.isSystem !== undefined
      ? Boolean(record.isSystem)
      : record.meta?.isSystem !== undefined
      ? Boolean(record.meta.isSystem)
      : undefined;

  if (isSystem !== undefined) {
    meta.isSystem = isSystem;
  }

  const rawCreated =
    record.createdDate ??
    record.createdAt ??
    record.created_at ??
    meta.createdDate ??
    meta.createdAt;
  const rawUpdated =
    record.updatedDate ??
    record.updatedAt ??
    record.updated_at ??
    meta.updatedDate ??
    meta.updatedAt ??
    rawCreated;

  const toSafeIsoString = (val: unknown): string => {
    if (val === undefined || val === null || val === "") return "";
    const d = toSafeDate(val as number | string | Date);
    return d ? d.toISOString() : String(val);
  };

  if (rawCreated !== undefined && rawCreated !== null) meta.createdDate = rawCreated;
  if (rawUpdated !== undefined && rawUpdated !== null) meta.updatedDate = rawUpdated;

  const resolvedId = id || rawCode || String(Date.now());
  const metaOverride = getCatalogMetaOverride(resolvedId) || (rawCode ? getCatalogMetaOverride(rawCode) : null);
  if (metaOverride) {
    for (const [key, val] of Object.entries(metaOverride)) {
      if (
        val !== undefined &&
        val !== null &&
        val !== "" &&
        (meta[key] === undefined || meta[key] === null || meta[key] === "" || meta[key] === "—")
      ) {
        meta[key] = val;
      }
    }
    if (!hasServerMedia) {
      if (!meta.image && metaOverride.image) meta.image = metaOverride.image;
      if ((!meta.images || (Array.isArray(meta.images) && meta.images.length === 0)) && metaOverride.images) {
        meta.images = metaOverride.images;
      }
    } else {
      // The generic copy loop above may have pulled in stale local images.
      meta.image = record.imageUrl || serverMedia[0]?.url || "";
      meta.images = serverMedia.map((m) => m.url);
    }
    if ((!meta.spares || (Array.isArray(meta.spares) && meta.spares.length === 0)) && metaOverride.spares) {
      meta.spares = metaOverride.spares;
    }
  }

  const rowImages: string[] | undefined =
    Array.isArray(meta.images) && meta.images.length > 0
      ? (meta.images as string[])
      : typeof meta.image === "string" && meta.image
      ? [meta.image]
      : undefined;

  return {
    id: resolvedId,
    code: rawCode,
    name: rawName,
    description: rawDesc,
    order,
    color: typeof rawColorVal === "string" ? rawColorVal : undefined,
    isDefault: Boolean(record.isDefault),
    status: record.isActive ? "Active" : "Inactive",
    createdAt: toSafeIsoString(rawCreated),
    updatedAt: toSafeIsoString(rawUpdated),
    meta,
    images: rowImages,
  };
}

const CATALOG_META_STORAGE_KEY = "catalog_meta_overrides";

export function saveCatalogMetaOverride(
  idOrSku: string,
  metaData: Record<string, any>
) {
  if (typeof window === "undefined" || !idOrSku) return;
  try {
    const key = getOrgScopedStorageKey(CATALOG_META_STORAGE_KEY);
    if (!key) return;
    const raw = localStorage.getItem(key) || "{}";
    const parsed = JSON.parse(raw);
    parsed[idOrSku] = {
      ...(parsed[idOrSku] || {}),
      ...metaData,
    };
    localStorage.setItem(key, JSON.stringify(parsed));
  } catch (e: unknown) {
    // ignore
  }
}

export function getCatalogMetaOverride(
  idOrSku: string
): Record<string, any> | null {
  if (typeof window === "undefined" || !idOrSku) return null;
  try {
    const key = getOrgScopedStorageKey(CATALOG_META_STORAGE_KEY);
    if (!key) return null;
    const raw = localStorage.getItem(key) || "{}";
    const parsed = JSON.parse(raw);
    return parsed[idOrSku] || null;
  } catch (e: unknown) {
    return null;
  }
}

/**
 * Converts a frontend MasterRow/input to a clean, strictly-typed API input payload
 * adhering to the Swagger OpenAPI schema for each specific master resource.
 */
export function masterRowToApiInput(
  resourceOrMasterKey: MasterResourceKey | string | undefined,
  row: Partial<MasterRow> & { mainAreas?: string[]; referencePerson?: string; referencePhone?: string }
): CreateMasterInput {
  // Resolve resource key if a masterKey (e.g. "color-master", "cust-type") was passed
  const resolvedResource: MasterResourceKey | string =
    (resourceOrMasterKey && MASTER_KEY_TO_RESOURCE[resourceOrMasterKey]) ||
    resourceOrMasterKey ||
    "";

  const displayOrder =
    row.order !== undefined && row.order !== null && !isNaN(Number(row.order))
      ? Number(row.order)
      : 10;
  const meta = row.meta || {};
  const name = row.name?.trim() || "";
  const description =
    row.description?.trim() && row.description.trim() !== "—" ? row.description.trim() : undefined;
  const color = row.color?.trim() || undefined;
  const isDefault = Boolean(row.isDefault);
  const isActive = row.status !== undefined ? row.status === "Active" : true;

  // Base payload present in all simple & dedicated masters
  const basePayload = {
    name,
    ...(description !== undefined ? { description } : {}),
    displayOrder,
    ...(color !== undefined ? { color } : {}),
    isDefault,
    isActive,
  };

  let payload: Record<string, unknown>;

  switch (resolvedResource) {
    case "roles": {
      payload = {
        name,
        ...(description !== undefined ? { description } : {}),
        isActive,
      };
      break;
    }

    case "locations": {
      const mainAreas = row.mainAreas || meta.mainAreas;
      payload = {
        ...basePayload,
        ...(Array.isArray(mainAreas) && mainAreas.length > 0 ? { mainAreas } : {}),
      };
      break;
    }

    case "lead-sources": {
      const referencePerson = row.referencePerson || meta.referencePerson;
      const referencePhone = row.referencePhone || meta.referencePhone;
      payload = {
        ...basePayload,
        ...(referencePerson ? { referencePerson: String(referencePerson).trim() } : {}),
        ...(referencePhone ? { referencePhone: String(referencePhone).trim() } : {}),
      };
      break;
    }

    case "expense-for-persons": {
      const phone = meta.phone ?? (row as { phone?: string }).phone;
      const reasonCategory = meta.reasonCategory ?? (row as { reasonCategory?: string }).reasonCategory;
      payload = {
        ...basePayload,
        phone: phone ? String(phone).trim() : null,
        reasonCategory: reasonCategory ? String(reasonCategory).trim() : null,
      };
      break;
    }

    case "product-categories": {
      const hsn = meta.hsn || (row as { hsn?: string }).hsn;
      const rawTaxId = meta.taxId !== undefined ? meta.taxId : (row as { taxId?: string | null }).taxId;
      const cleanTaxId = rawTaxId && String(rawTaxId).trim() && String(rawTaxId) !== "__none__"
        ? String(rawTaxId).trim()
        : null;
      payload = {
        ...basePayload,
        ...(hsn ? { hsn: String(hsn).trim() } : {}),
        taxId: cleanTaxId,
      };
      break;
    }

    case "service-types": {
      const price =
        meta.price !== undefined && meta.price !== null && meta.price !== ""
          ? Number(meta.price)
          : meta.labor !== undefined && meta.labor !== null && meta.labor !== ""
          ? Number(meta.labor)
          : 0;

      const targetId = row.id || row.code;
      if (targetId) {
        saveCatalogMetaOverride(targetId, {
          category: meta.category,
          labor: price,
          visit: meta.visit !== undefined && meta.visit !== null && meta.visit !== "" ? Number(meta.visit) : 0,
          gst: meta.gst !== undefined && meta.gst !== null && meta.gst !== "" ? Number(meta.gst) : 18,
          price,
        });
      }

      payload = {
        name,
        ...(description !== undefined ? { description } : {}),
        displayOrder,
        ...(color !== undefined ? { color } : {}),
        isDefault,
        isActive,
        price,
      };
      break;
    }

    case "taxes": {
      const rate = meta.rate !== undefined && meta.rate !== null ? Number(meta.rate) : 0;
      payload = {
        ...basePayload,
        rate,
        ...(meta.cgst !== undefined && meta.cgst !== null ? { cgst: Number(meta.cgst) } : {}),
        ...(meta.sgst !== undefined && meta.sgst !== null ? { sgst: Number(meta.sgst) } : {}),
        ...(meta.igst !== undefined && meta.igst !== null ? { igst: Number(meta.igst) } : {}),
      };
      break;
    }

    case "products": {
      const sku = meta.sku ? String(meta.sku).trim() : (row.code || "");
      const unitId = meta.unitId || undefined;

      // Resolve updated selling price from meta: prioritize price/sell if changed, otherwise sellPrice
      const rawSellingPrice =
        meta.price !== undefined && meta.price !== null && meta.price !== "" && meta.price !== meta.sellPrice
          ? meta.price
          : meta.sell !== undefined && meta.sell !== null && meta.sell !== "" && meta.sell !== meta.sellPrice
          ? meta.sell
          : meta.sellPrice !== undefined && meta.sellPrice !== null && meta.sellPrice !== ""
          ? meta.sellPrice
          : meta.price !== undefined && meta.price !== null && meta.price !== ""
          ? meta.price
          : meta.sell;
      const numSellingPrice =
        rawSellingPrice !== undefined && rawSellingPrice !== null && rawSellingPrice !== ""
          ? Number(rawSellingPrice)
          : undefined;

      const cleanSpares = Array.isArray(meta.spares)
        ? meta.spares
            .filter((sp: unknown) => {
              if (Array.isArray(sp)) return sp[0] && String(sp[0]).trim() !== "";
              if (sp && typeof sp === "object") {
                const spObj = sp as Record<string, unknown>;
                return Boolean(spObj.name || spObj.sparePartName || spObj.id || spObj.code);
              }
              return typeof sp === "string" && sp.trim() !== "";
            })
            .map((sp: unknown) => {
              if (Array.isArray(sp)) {
                return [String(sp[0]).trim(), Number(sp[1]) || 1, Number(sp[2]) || 12];
              }
              return sp;
            })
        : undefined;

      const cleanSpecs = Array.isArray(meta.specs)
        ? meta.specs.filter((s: unknown) => {
            if (Array.isArray(s)) return s[0] && String(s[0]).trim() !== "";
            if (s && typeof s === "object") {
              const sObj = s as Record<string, unknown>;
              return Boolean(sObj.key || sObj.name || sObj.label);
            }
            return typeof s === "string" && s.trim() !== "";
          })
        : undefined;

      // Save client metadata overrides (spares) so UI retains them.
      // Product images live in object storage (/api/media), not localStorage.
      if (row.id || sku) {
        saveCatalogMetaOverride(row.id || sku, {
          spares: cleanSpares as MasterSpareTuple[] | undefined,
        });
      }

      // STRICT Swagger OpenAPI CreateProductInput & UpdateProductInput payload:
      // additionalProperties: false is enforced by backend validator.
      // Do NOT send: brand, brandName, category, categoryName, color, colorName,
      // price, tax, taxName, uom, unit, unitName, reorder, allowNegative,
      // spares, spareParts, warranty, warrantyName, warrantyType, warrantyTypeName,
      // image, images, warehouses, or meta!
      payload = {
        name,
        ...(description !== undefined ? { description } : {}),
        isActive,
        ...(sku ? { sku } : {}),
        ...(unitId ? { unitId } : {}),
        ...(meta.brandId ? { brandId: meta.brandId } : {}),
        ...(meta.categoryId ? { categoryId: meta.categoryId } : {}),
        ...(meta.colorId ? { colorId: meta.colorId } : {}),
        ...(meta.mrp !== undefined && meta.mrp !== null && meta.mrp !== "" ? { mrp: Number(meta.mrp) } : {}),
        ...(numSellingPrice !== undefined ? { sellPrice: numSellingPrice } : {}),
        ...(meta.cost !== undefined && meta.cost !== null && meta.cost !== "" ? { cost: Number(meta.cost) } : {}),
        ...(meta.taxId ? { taxId: meta.taxId } : {}),
        ...(meta.hsn ? { hsn: String(meta.hsn).trim() } : {}),
        ...(meta.stock !== undefined && meta.stock !== null && meta.stock !== "" ? { stock: Number(meta.stock) } : {}),
        ...(meta.reorderLevel !== undefined && meta.reorderLevel !== null && meta.reorderLevel !== ""
          ? { reorderLevel: Number(meta.reorderLevel) }
          : meta.reorder !== undefined && meta.reorder !== null && meta.reorder !== ""
          ? { reorderLevel: Number(meta.reorder) }
          : {}),
        ...(meta.negativeStockAllowed !== undefined
          ? { negativeStockAllowed: Boolean(meta.negativeStockAllowed) }
          : meta.allowNegative !== undefined
          ? { negativeStockAllowed: Boolean(meta.allowNegative) }
          : {}),
        ...(cleanSpecs !== undefined ? { specs: cleanSpecs } : {}),
        ...(cleanSpares !== undefined ? { spares: cleanSpares } : {}),
        ...(meta.warrantyMonths !== undefined && meta.warrantyMonths !== null && meta.warrantyMonths !== ""
          ? { warrantyMonths: Number(meta.warrantyMonths) }
          : {}),
        ...(meta.installationRequired !== undefined
          ? { installationRequired: Boolean(meta.installationRequired) }
          : {}),
        ...(meta.serviceRequired !== undefined
          ? { serviceRequired: Boolean(meta.serviceRequired) }
          : {}),
        ...(meta.warrantyTypeId ? { warrantyTypeId: meta.warrantyTypeId } : {}),
        ...(meta.warrantyId ? { warrantyId: meta.warrantyId } : {}),
        ...(meta.barcodeOption ? { barcodeOption: meta.barcodeOption } : {}),
        ...(meta.barcode ? { barcode: String(meta.barcode).trim() } : {}),
        ...(meta.referralCommissionEnabled !== undefined
          ? { referralCommissionEnabled: Boolean(meta.referralCommissionEnabled) }
          : {}),
        ...(meta.referralRewardType ? { referralRewardType: meta.referralRewardType } : {}),
        ...(meta.referralRewardValue !== undefined && meta.referralRewardValue !== null && meta.referralRewardValue !== ""
          ? { referralRewardValue: Number(meta.referralRewardValue) }
          : {}),
      };
      break;
    }

    case "spare-parts": {
      const sku = meta.sku ? String(meta.sku).trim() : (row.code || "");
      const unitId = meta.unitId || undefined;

      // Resolve updated selling price from meta: prioritize price/sell if changed, otherwise sellPrice
      const rawSellingPrice =
        meta.price !== undefined && meta.price !== null && meta.price !== "" && meta.price !== meta.sellPrice
          ? meta.price
          : meta.sell !== undefined && meta.sell !== null && meta.sell !== "" && meta.sell !== meta.sellPrice
          ? meta.sell
          : meta.sellPrice !== undefined && meta.sellPrice !== null && meta.sellPrice !== ""
          ? meta.sellPrice
          : meta.price !== undefined && meta.price !== null && meta.price !== ""
          ? meta.price
          : meta.sell;
      const numSellingPrice =
        rawSellingPrice !== undefined && rawSellingPrice !== null && rawSellingPrice !== ""
          ? Number(rawSellingPrice)
          : undefined;

      const cleanSpecs = Array.isArray(meta.specs)
        ? meta.specs.filter((s: unknown) => {
            if (Array.isArray(s)) return s[0] && String(s[0]).trim() !== "";
            if (s && typeof s === "object") {
              const sObj = s as Record<string, unknown>;
              return Boolean(sObj.key || sObj.name || sObj.label);
            }
            return typeof s === "string" && s.trim() !== "";
          })
        : undefined;

      // Save client metadata overrides (image, images, parentProduct, category) so UI retains them
      if (row.id || sku) {
        saveCatalogMetaOverride(row.id || sku, {
          image: meta.image,
          images: Array.isArray(meta.images) && meta.images.length > 0 ? (meta.images as string[]) : typeof meta.image === "string" ? [meta.image] : undefined,
          parentProduct: meta.parentProduct || meta.productName,
          category: meta.category || meta.categoryName,
        });
      }

      // STRICT Swagger OpenAPI CreateSparePartInput & UpdateSparePartInput payload:
      // additionalProperties: false is enforced by backend validator.
      payload = {
        name,
        ...(description !== undefined ? { description } : {}),
        isActive,
        ...(sku ? { sku } : {}),
        ...(unitId ? { unitId } : {}),
        ...(meta.brandId ? { brandId: meta.brandId } : {}),
        ...(meta.categoryId ? { categoryId: meta.categoryId } : {}),
        ...(meta.colorId ? { colorId: meta.colorId } : {}),
        ...(meta.mrp !== undefined && meta.mrp !== null && meta.mrp !== "" ? { mrp: Number(meta.mrp) } : {}),
        ...(numSellingPrice !== undefined ? { sellPrice: numSellingPrice } : {}),
        ...(meta.cost !== undefined && meta.cost !== null && meta.cost !== "" ? { cost: Number(meta.cost) } : {}),
        ...(meta.stock !== undefined && meta.stock !== null && meta.stock !== "" ? { stock: Number(meta.stock) } : {}),
        ...(meta.reorderLevel !== undefined && meta.reorderLevel !== null && meta.reorderLevel !== ""
          ? { reorderLevel: Number(meta.reorderLevel) }
          : meta.reorder !== undefined && meta.reorder !== null && meta.reorder !== ""
          ? { reorderLevel: Number(meta.reorder) }
          : {}),
        ...(meta.negativeStockAllowed !== undefined
          ? { negativeStockAllowed: Boolean(meta.negativeStockAllowed) }
          : meta.allowNegative !== undefined
          ? { negativeStockAllowed: Boolean(meta.allowNegative) }
          : {}),
        ...(meta.taxId ? { taxId: meta.taxId } : {}),
        ...(meta.hsn ? { hsn: String(meta.hsn).trim() } : {}),
        ...(meta.barcodeOption ? { barcodeOption: meta.barcodeOption } : {}),
        ...(meta.barcode ? { barcode: String(meta.barcode).trim() } : {}),
        ...(cleanSpecs !== undefined ? { specs: cleanSpecs } : {}),
        ...(meta.renewalMonths !== undefined && meta.renewalMonths !== null && meta.renewalMonths !== ""
          ? { renewalMonths: Number(meta.renewalMonths) }
          : {}),
        ...(meta.renewalType ? { renewalType: meta.renewalType } : {}),
      };
      break;
    }

    case "amc-plans": {
      payload = {
        ...basePayload,
        ...(meta.visits !== undefined && meta.visits !== null && meta.visits !== "" ? { visits: Number(meta.visits) } : {}),
        ...(meta.price !== undefined && meta.price !== null && meta.price !== "" ? { price: Number(meta.price) } : {}),
        ...(meta.coverage ? { coverage: meta.coverage } : {}),
        ...(meta.validityMonths !== undefined && meta.validityMonths !== null ? { validityMonths: Number(meta.validityMonths) } : {}),
      };
      break;
    }

    case "warranties": {
      payload = {
        ...basePayload,
        ...(meta.duration ? { duration: meta.duration } : {}),
        ...(meta.coverage ? { coverage: meta.coverage } : {}),
        ...(meta.visits !== undefined && meta.visits !== null && meta.visits !== "" ? { visits: Number(meta.visits) } : {}),
      };
      break;
    }

    case "suppliers": {
      payload = {
        ...basePayload,
        ...(meta.contactPerson ? { contactPerson: String(meta.contactPerson).trim() } : {}),
        ...(meta.phone ? { phone: String(meta.phone).trim() } : {}),
        ...(meta.email ? { email: String(meta.email).trim() } : {}),
        ...(meta.address ? { address: String(meta.address).trim() } : {}),
        ...(meta.gstin ? { gstin: String(meta.gstin).trim() } : {}),
        ...(meta.supplierType ? { supplierType: meta.supplierType } : {}),
      };
      break;
    }

    case "payment-modes": {
      const paymentType =
        meta.paymentType ||
        (["Cash", "UPI", "Bank", "Card"].includes(name) ? name : "Cash");
      payload = {
        ...basePayload,
        paymentType,
        currency: meta.currency || "INR",
        ...(meta.upiId ? { upiId: String(meta.upiId).trim() } : {}),
        ...(meta.bankName ? { bankName: String(meta.bankName).trim() } : {}),
        ...(meta.accountNo ? { accountNo: String(meta.accountNo).trim() } : {}),
        ...(meta.ifsc ? { ifsc: String(meta.ifsc).trim() } : {}),
        ...(meta.gateway ? { gateway: String(meta.gateway).trim() } : {}),
        ...(meta.charge !== undefined && meta.charge !== null ? { charge: Number(meta.charge) } : {}),
        ...(meta.ledgerAccount || meta.account ? { ledgerAccount: String(meta.ledgerAccount || meta.account).trim() } : {}),
        ...(meta.instantSettlement !== undefined
          ? { instantSettlement: Boolean(meta.instantSettlement) }
          : meta.instant !== undefined
          ? { instantSettlement: Boolean(meta.instant) }
          : {}),
      };
      break;
    }

    case "barcodes": {
      const barcodeOption: "auto" | "manual" =
        meta.barcodeOption === "manual" || meta.type === "Enter Manually" ? "manual" : "auto";
      payload = {
        ...basePayload,
        itemType: meta.itemType === "spare_part" ? "spare_part" : "product",
        barcodeOption,
        barcode: typeof meta.barcode === "string" ? meta.barcode : null,
      };
      break;
    }

    default: {
      // All Simple Masters: ONLY basePayload (name, description, displayOrder, color, isDefault, isActive)
      payload = {
        ...basePayload,
      };
      break;
    }
  }

  // Remove code property as backend auto-generates code on POST and forbids code on PUT
  delete (payload as Record<string, unknown>).code;

  return payload as CreateMasterInput;
}

class MastersService {
  private repo = new StorageRepository<MasterRow>("system_masters", []);
  private allCountsInFlight: Promise<MasterTableCount[]> | null = null;
  private allCountsCache: { data: MasterTableCount[]; timestamp: number } | null = null;
  private resourceCountsInFlight: Record<string, Promise<MasterCounts> | undefined> = {};
  private listInFlight: Record<string, Promise<MasterListResult> | undefined> = {};

  constructor() {
    if (typeof window !== "undefined") {
      const reset = () => {
        this.allCountsInFlight = null;
        this.allCountsCache = null;
        this.resourceCountsInFlight = {};
        this.listInFlight = {};
        this.optionsInFlightCache.clear();
      };
      window.addEventListener("auth:logout", reset);
      window.addEventListener("storage-org-cache-cleared", reset);
    }
  }

  /**
   * Checks if a master key corresponds to a backend REST resource
   */
  public isApiResource(masterKey: string): boolean {
    return Boolean(MASTER_KEY_TO_RESOURCE[masterKey]);
  }

  /**
   * Resolves UI master key to backend resource name
   */
  public getResourceKey(masterKey: string): MasterResourceKey | undefined {
    return MASTER_KEY_TO_RESOURCE[masterKey];
  }

  /**
   * GET /api/masters/{resource}
   * Fetches paginated list of master records with in-flight deduplication
   */
  public async list(
    resource: MasterResourceKey,
    params?: MasterQueryParams,
    options?: { signal?: AbortSignal }
  ): Promise<MasterListResult> {
    if (resource === "barcodes") {
      const barcodeRes = await this.listBarcodes(params, options);
      const mappedData: MasterRecord[] = (barcodeRes.data || []).map((item) => ({
        organizationId: "",
        id: item.id,
        code: item.code,
        name: item.name,
        description: item.description || "",
        displayOrder: 10,
        isDefault: false,
        isActive: Boolean(item.isActive),
        createdDate: item.createdDate,
        updatedDate: item.updatedDate,
        itemType: item.itemType,
        sku: item.sku,
        barcode: item.barcode,
        barcodeOption: item.barcodeOption,
        mrp: item.mrp,
        sellPrice: item.sellPrice,
      }));
      return {
        totalPages: barcodeRes.totalPages,
        totalElements: barcodeRes.totalElements,
        pageOffset: barcodeRes.pageOffset,
        pageSize: barcodeRes.pageSize,
        data: mappedData,
      };
    }

    if (resource === "roles") {
      const roles = await apiClient.get<RoleDto[]>("/api/roles", undefined, options);
      const list = Array.isArray(roles) ? roles : [];
      let filtered = list;
      if (params?.search && params.search.trim()) {
        const q = params.search.trim().toLowerCase();
        filtered = list.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            (r.description && r.description.toLowerCase().includes(q))
        );
      }
      if (params?.isActive !== undefined) {
        filtered = filtered.filter((r) => r.isActive === params.isActive);
      }
      const mappedData: MasterRecord[] = filtered.map((r) => ({
        organizationId: "",
        code: "",
        name: r.name,
        description: r.description || "",
        displayOrder: 10,
        isDefault: false,
        isActive: Boolean(r.isActive),
        createdDate: r.createdAt,
        updatedDate: r.updatedAt,
        id: r.id,
        isSystem: Boolean(r.isSystem),
        meta: {
          isSystem: Boolean(r.isSystem),
        },
      }));

      const page = params?.page || 1;
      const limit = params?.limit || 50;
      const totalElements = mappedData.length;
      const totalPages = Math.ceil(totalElements / limit) || 1;
      const startIndex = (page - 1) * limit;
      const paginatedData = mappedData.slice(startIndex, startIndex + limit);

      return {
        totalPages,
        totalElements,
        pageOffset: startIndex,
        pageSize: limit,
        data: paginatedData,
      };
    }

    const queryParams: Record<string, string | number | boolean | undefined> = {};
    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.search !== undefined && params.search.trim()) queryParams.search = params.search.trim();
    if (params?.isActive !== undefined) queryParams.isActive = params.isActive;

    const cacheKey = `${resource}:${JSON.stringify(queryParams)}`;
    if (!options?.signal && this.listInFlight[cacheKey]) {
      return this.listInFlight[cacheKey]!;
    }

    const promise = apiClient
      .get<MasterListResult>(`/api/masters/${resource}`, queryParams, options)
      .finally(() => {
        delete this.listInFlight[cacheKey];
      });

    if (!options?.signal) {
      this.listInFlight[cacheKey] = promise;
    }

    return promise;
  }

  private optionsInFlightCache = new Map<string, Promise<MasterOptionItem[]>>();

  /**
   * GET /api/masters/{resource}/options
   * Fetches lightweight, unpaginated dropdown options for a master resource
   */
  public async getOptions(
    resource: MasterResourceKey | string,
    params?: { search?: string; isActive?: boolean },
    options?: { signal?: AbortSignal; force?: boolean }
  ): Promise<MasterOptionItem[]> {
    const key = `${resource}:${JSON.stringify(params || {})}`;
    if (!options?.force && this.optionsInFlightCache.has(key)) {
      return this.optionsInFlightCache.get(key)!;
    }

    const promise = (async () => {
      try {
        if (resource === "roles" || resource === "role") {
          type RoleOptionItem = { id: string; name: string; isSystem?: boolean };
          const res = await apiClient.get<RoleOptionItem[] | { data?: RoleOptionItem[] | null }>(
            "/api/roles/options",
            undefined,
            options
          );
          const data = unwrapApiData(res);
          const list = Array.isArray(data) ? data : [];
          return list.map((r) => ({
            id: r.id,
            name: r.name,
            code: r.id,
            isDefault: false,
            displayOrder: 10,
            isActive: true,
            isSystem: r.isSystem,
          }));
        }

        return await apiClient.get<MasterOptionItem[]>(
          `/api/masters/${resource}/options`,
          params,
          options
        );
      } finally {
        setTimeout(() => {
          this.optionsInFlightCache.delete(key);
        }, 5000);
      }
    })();

    this.optionsInFlightCache.set(key, promise);
    return promise;
  }

  /**
   * Clears in-flight and short-lived options cache so stock updates reflect immediately
   */
  public clearOptionsCache(): void {
    this.optionsInFlightCache.clear();
  }

  /**
   * GET /api/masters/{resource}/{id}
   * Fetches single master record by ID
   */
  public async getById(
    resource: MasterResourceKey,
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<MasterRecord> {
    return apiClient.get<MasterRecord>(`/api/masters/${resource}/${encodeURIComponent(id)}`, undefined, options);
  }

  /**
   * POST /api/masters/{resource}
   * Creates a new master record
   */
  public async create(resource: MasterResourceKey, input: CreateMasterInput): Promise<MasterRecord> {
    if (resource === "roles") {
      const rawInput = input as Record<string, unknown>;
      const roleInput: CreateRoleInput = {
        name: String(rawInput.name || "").trim(),
        ...(rawInput.description !== undefined && rawInput.description !== null && String(rawInput.description).trim() !== "—"
          ? { description: String(rawInput.description).trim() }
          : { description: null }),
        isActive: rawInput.isActive !== undefined ? Boolean(rawInput.isActive) : true,
      };
      const created = await apiClient.post<RoleDto>("/api/roles", roleInput);
      return {
        organizationId: "",
        code: created.id,
        name: created.name,
        description: created.description || "",
        displayOrder: 10,
        isDefault: false,
        isActive: Boolean(created.isActive),
        createdDate: created.createdAt,
        updatedDate: created.updatedAt,
        id: created.id,
        isSystem: Boolean(created.isSystem),
        meta: { isSystem: Boolean(created.isSystem) },
      };
    }

    const { code, id, _id, createdAt, updatedAt, createdDate, updatedDate, ...cleanInput } = input as Record<string, unknown>;
    const sanitizedInput: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cleanInput)) {
      if (v !== undefined) {
        sanitizedInput[k] = v;
      }
    }
    return apiClient.post<MasterRecord>(`/api/masters/${resource}`, sanitizedInput as CreateMasterInput);
  }

  /**
   * PUT /api/masters/{resource}/{id}
   * Updates an existing master record
   */
  public async update(
    resource: MasterResourceKey,
    id: string,
    input: UpdateMasterInput
  ): Promise<MasterRecord> {
    if (resource === "barcodes") {
      const itemType: BarcodeItemType = input.itemType === "spare_part" ? "spare_part" : "product";
      const barcodeOption: "auto" | "manual" = input.barcodeOption === "manual" ? "manual" : "auto";
      const updated = await this.updateBarcode(itemType, id, {
        barcodeOption,
        ...(input.barcode !== undefined ? { barcode: input.barcode } : {}),
      });
      return {
        organizationId: "",
        id: updated.id,
        code: updated.code,
        name: updated.name,
        description: updated.description || "",
        displayOrder: 10,
        isDefault: false,
        isActive: Boolean(updated.isActive),
        createdDate: updated.createdDate,
        updatedDate: updated.updatedDate,
        itemType: updated.itemType,
        sku: updated.sku,
        barcode: updated.barcode,
        barcodeOption: updated.barcodeOption,
        mrp: updated.mrp,
        sellPrice: updated.sellPrice,
      };
    }

    if (resource === "roles") {
      const rawInput = input as Record<string, unknown>;
      const roleInput: UpdateRoleInput = {
        ...(rawInput.name !== undefined ? { name: String(rawInput.name).trim() } : {}),
        ...(rawInput.description !== undefined
          ? { description: rawInput.description && String(rawInput.description).trim() !== "—" ? String(rawInput.description).trim() : null }
          : {}),
        ...(rawInput.isActive !== undefined ? { isActive: Boolean(rawInput.isActive) } : {}),
      };
      const updated = await apiClient.put<RoleDto>(`/api/roles/${encodeURIComponent(id)}`, roleInput);
      return {
        organizationId: "",
        code: updated.id,
        name: updated.name,
        description: updated.description || "",
        displayOrder: 10,
        isDefault: false,
        isActive: Boolean(updated.isActive),
        createdDate: updated.createdAt,
        updatedDate: updated.updatedAt,
        id: updated.id,
        isSystem: Boolean(updated.isSystem),
        meta: { isSystem: Boolean(updated.isSystem) },
      };
    }

    const { code, id: _rowId, _id, createdAt, updatedAt, createdDate, updatedDate, ...cleanInput } = input as Record<string, unknown>;
    const sanitizedInput: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cleanInput)) {
      if (v !== undefined) {
        sanitizedInput[k] = v;
      }
    }
    return apiClient.put<MasterRecord>(`/api/masters/${resource}/${encodeURIComponent(id)}`, sanitizedInput as UpdateMasterInput);
  }

  /**
   * DELETE /api/masters/{resource}/{id}
   * Soft-deletes a master record
   */
  public async delete(resource: MasterResourceKey, id: string): Promise<{ success: boolean }> {
    if (resource === "roles") {
      throw new Error("Roles cannot be deleted via the API");
    }
    return apiClient.delete<{ success: boolean }>(`/api/masters/${resource}/${encodeURIComponent(id)}`);
  }

  /**
   * GET /api/masters/counts
   * Aggregate row counts across all master tables with in-flight deduplication & 5s cache.
   */
  public async getAllCounts(
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<MasterTableCount[]> {
    if (!options?.forceRefresh) {
      if (this.allCountsCache && Date.now() - this.allCountsCache.timestamp < 5000) {
        return this.allCountsCache.data;
      }
      if (this.allCountsInFlight) return this.allCountsInFlight;
    }

    this.allCountsInFlight = Promise.allSettled([
      apiClient.get<MasterTableCount[]>("/api/masters/counts", undefined, options),
      apiClient.get<RoleDto[]>("/api/roles", undefined, options).catch(() => []),
    ])
      .then(([mastersRes, rolesRes]) => {
        const list = mastersRes.status === "fulfilled" && Array.isArray(mastersRes.value) ? mastersRes.value : [];
        if (rolesRes.status === "fulfilled" && Array.isArray(rolesRes.value)) {
          const roles = rolesRes.value;
          const total = roles.length;
          const active = roles.filter((r) => r.isActive).length;
          const inactive = total - active;
          const roleCountItem: MasterTableCount = {
            resource: "roles",
            tableName: "roles",
            count: total,
          };
          const existingIdx = list.findIndex((c) => c.resource === "roles");
          if (existingIdx >= 0) {
            list[existingIdx] = roleCountItem;
          } else {
            list.push(roleCountItem);
          }
        }
        const productsCount = list.find((c) => c.resource === "products")?.count || 0;
        const sparePartsCount = list.find((c) => c.resource === "spare-parts")?.count || 0;
        const barcodeCountItem: MasterTableCount = {
          resource: "barcodes",
          tableName: "barcodes",
          count: productsCount + sparePartsCount,
        };
        const existingBarcodeIdx = list.findIndex((c) => c.resource === "barcodes");
        if (existingBarcodeIdx >= 0) {
          list[existingBarcodeIdx] = barcodeCountItem;
        } else {
          list.push(barcodeCountItem);
        }
        this.allCountsCache = { data: list, timestamp: Date.now() };
        return list;
      })
      .finally(() => {
        this.allCountsInFlight = null;
      });

    return this.allCountsInFlight;
  }

  /**
   * GET /api/masters/{resource}/counts
   * Fetches aggregate total, active, inactive, and default counts for a master resource
   */
  public async getCounts(
    resource: MasterResourceKey,
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<MasterCounts> {
    if (resource === "barcodes") {
      const [prodCounts, spareCounts] = await Promise.all([
        this.getCounts("products", options).catch(() => ({ total: 0, active: 0, inactive: 0, default: 0 })),
        this.getCounts("spare-parts", options).catch(() => ({ total: 0, active: 0, inactive: 0, default: 0 })),
      ]);
      return {
        total: (prodCounts.total || 0) + (spareCounts.total || 0),
        active: (prodCounts.active || 0) + (spareCounts.active || 0),
        inactive: (prodCounts.inactive || 0) + (spareCounts.inactive || 0),
        default: 0,
      };
    }

    if (resource === "roles") {
      const roles = await apiClient.get<RoleDto[]>("/api/roles", undefined, options);
      const list = Array.isArray(roles) ? roles : [];
      const total = list.length;
      const active = list.filter((r) => r.isActive).length;
      const inactive = total - active;
      return { total, active, inactive, default: 0 };
    }

    if (!options?.forceRefresh && this.resourceCountsInFlight[resource]) {
      return this.resourceCountsInFlight[resource]!;
    }

    const promise = apiClient
      .get<MasterCounts>(`/api/masters/${resource}/counts`, undefined, options)
      .finally(() => {
        delete this.resourceCountsInFlight[resource];
      });

    this.resourceCountsInFlight[resource] = promise;
    return promise;
  }

  /**
   * GET /api/masters/{resource}/{id}/audit
   * Fetches audit trail log for a master record
   */
  public async getAudit(
    resource: MasterResourceKey,
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<MasterAuditRecord[]> {
    if (resource === "barcodes") {
      return [];
    }
    return apiClient.get<MasterAuditRecord[]>(`/api/masters/${resource}/${encodeURIComponent(id)}/audit`, undefined, options);
  }

  // --- Local Fallback Methods ---
  public getCountsLocal(rows: MasterRow[]): MasterCounts {
    let act = 0;
    let def = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].status === "Active") act++;
      if (rows[i].isDefault) def++;
    }
    return {
      total: rows.length,
      active: act,
      inactive: Math.max(0, rows.length - act),
      default: def,
    };
  }

  /**
   * GET /api/masters/item-search?q=<text>&context=purchase|sales&limit=100
   * Common item search across products & spare parts tailored for purchase or sales
   */
  public async itemSearch(
    params?: ItemSearchParams,
    options?: { signal?: AbortSignal }
  ): Promise<ItemSearchResultItem[]> {
    const q = params?.q?.trim() || "";
    const queryParams: Record<string, string | number> = {
      q,
      context: params?.context || "sales",
      limit: params?.limit || 100,
    };
    if (params?.type) {
      queryParams.type = params.type;
    } else if (params?.onlySpares) {
      queryParams.type = "spare_parts";
    } else if (params?.onlyProducts) {
      queryParams.type = "products";
    }

    try {
      const res = await apiClient.get<unknown>(
        "/api/masters/item-search",
        queryParams,
        options
      );

      let payload: unknown = res;
      if (res && typeof res === "object" && "data" in res && (res as { data: unknown }).data) {
        payload = (res as { data: unknown }).data;
      }

      if (Array.isArray(payload)) {
        return payload as ItemSearchResultItem[];
      }

      if (payload && typeof payload === "object") {
        const pObj = payload as Record<string, unknown>;
        const prods = Array.isArray(pObj.products) ? pObj.products : [];
        const spares = Array.isArray(pObj.spareParts) ? pObj.spareParts : [];
        const svcs = Array.isArray(pObj.serviceTypes) ? pObj.serviceTypes : [];

        const combined: ItemSearchResultItem[] = [];
        const isSparesOnly = Boolean(params?.onlySpares || params?.type === "spare_parts");

        if (!isSparesOnly) {
          prods.forEach((p) => {
            if (p && typeof p === "object") {
              const item = p as ItemSearchResultItem;
              const uomVal = extractStringValue((p as { uom?: unknown }).uom || (p as { unit?: unknown }).unit) || "PCS";
              combined.push({
                ...item,
                type: (p as { type?: string }).type || "Product",
                category: (p as { category?: string }).category || "Product",
                warrantyMonths: (p as { warrantyMonths?: number | null }).warrantyMonths ?? null,
                warrantyName: (p as { warrantyName?: string | null }).warrantyName ?? null,
                installationRequired: (p as { installationRequired?: boolean }).installationRequired !== false,
                serviceRequired: (p as { serviceRequired?: boolean }).serviceRequired !== false,
                stock: (p as { stock?: number }).stock !== undefined ? Number((p as { stock?: number }).stock) : undefined,
                negativeStockAllowed: Boolean((p as { negativeStockAllowed?: boolean }).negativeStockAllowed),
                uom: uomVal,
              });
            }
          });

          if (params?.onlyProducts) {
            return combined;
          }
        }

        spares.forEach((s) => {
          if (s && typeof s === "object") {
            const item = s as ItemSearchResultItem;
            const uomVal = extractStringValue((s as { uom?: unknown }).uom || (s as { unit?: unknown }).unit) || "PCS";
            combined.push({
              ...item,
              type: (s as { type?: string }).type || "Spare Part",
              category: (s as { category?: string }).category || "Spare Part",
              isSparePart: true,
              stock: (s as { stock?: number }).stock !== undefined ? Number((s as { stock?: number }).stock) : undefined,
              storeStock: (s as { storeStock?: number }).storeStock !== undefined ? Number((s as { storeStock?: number }).storeStock) : ((s as { stock?: number }).stock !== undefined ? Number((s as { stock?: number }).stock) : undefined),
              fieldStock: (s as { fieldStock?: number }).fieldStock !== undefined ? Number((s as { fieldStock?: number }).fieldStock) : undefined,
              totalStock: (s as { totalStock?: number }).totalStock !== undefined ? Number((s as { totalStock?: number }).totalStock) : undefined,
              negativeStockAllowed: Boolean((s as { negativeStockAllowed?: boolean }).negativeStockAllowed),
              uom: uomVal,
            });
          }
        });

        if (!isSparesOnly) {
          svcs.forEach((svc) => {
            if (svc && typeof svc === "object") {
              const item = svc as ItemSearchResultItem;
              combined.push({
                ...item,
                type: (svc as { type?: string }).type || "Service",
                category: (svc as { category?: string }).category || "Service",
              });
            }
          });
        }

        if (combined.length > 0) return combined;

        if (Array.isArray(pObj.items)) return pObj.items as ItemSearchResultItem[];
      }

      return [];
    } catch (err: unknown) {
      console.warn("[MastersService] GET /api/masters/item-search failed:", err);
      return [];
    }
  }

  public getAllLocal(): MasterRow[] {
    return this.repo.getAll();
  }

  public getByIdLocal(id: string): MasterRow | undefined {
    return this.repo.getById(id);
  }

  public createLocal(item: Omit<MasterRow, "id"> & { id?: string }): MasterRow {
    const newItem: MasterRow = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public updateLocal(id: string, updates: Partial<MasterRow>): MasterRow | undefined {
    return this.repo.update(id, updates);
  }

  public deleteLocal(id: string): boolean {
    return this.repo.delete(id);
  }

  public async listBarcodes(
    params?: BarcodeQueryParams,
    options?: { signal?: AbortSignal }
  ): Promise<BarcodeMasterListResult> {
    const query: Record<string, string | number | boolean> = {
      page: params?.page || 1,
      limit: params?.limit || 25,
    };
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.itemType && params.itemType !== "all") query.itemType = params.itemType;
    if (params?.barcodeOption && params.barcodeOption !== "all") query.barcodeOption = params.barcodeOption;
    if (params?.isActive !== undefined) query.isActive = params.isActive;

    return apiClient.get<BarcodeMasterListResult>("/api/masters/barcodes", query, options);
  }

  public async updateBarcode(
    itemType: "product" | "spare_part",
    id: string,
    input: UpdateBarcodeInput
  ): Promise<BarcodeMasterItem> {
    return apiClient.patch<BarcodeMasterItem>(
      `/api/masters/barcodes/${encodeURIComponent(itemType)}/${encodeURIComponent(id)}`,
      input
    );
  }

  public subscribe(callback: (data: MasterRow[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const mastersService = new MastersService();
export type MastersServiceItem = MasterRow;
