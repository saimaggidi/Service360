import type { MediaAsset } from "@/features/media/media.types";
export type MasterResourceKey =
  | "locations"
  | "lead-sources"
  | "product-categories"
  | "service-types"
  | "taxes"
  | "products"
  | "spare-parts"
  | "amc-plans"
  | "warranties"
  | "suppliers"
  | "payment-modes"
  | "colors"
  | "customer-categories"
  | "customer-types"
  | "customer-tags"
  | "lead-statuses"
  | "follow-up-types"
  | "follow-up-results"
  | "priorities"
  | "lost-reasons"
  | "brands"
  | "units"
  | "warranty-types"
  | "complaint-types"
  | "service-statuses"
  | "skills"
  | "visit-types"
  | "stock-adjustment-reasons"
  | "quotation-statuses"
  | "sales-statuses"
  | "expense-categories"
  | "expense-for-persons"
  | "roles"
  | "barcodes";

export type MasterPrimitive = string | number | boolean | null | undefined;

export type MasterSpecTuple = [string, string];

export interface MasterSpecItem {
  label?: string;
  key?: string;
  name?: string;
  value?: string | number | boolean;
  val?: string | number | boolean;
}

export type MasterSpecs =
  | MasterSpecTuple[]
  | MasterSpecItem[]
  | Record<string, MasterPrimitive>;

export type MasterSpareTuple = [string, number, number];

export interface MasterSpareItem {
  id?: string;
  name?: string;
  sparePartName?: string;
  label?: string;
  code?: string;
  quantity?: number;
  qty?: number;
  warrantyMonths?: number;
  warranty?: number;
}

export type MasterSpares = MasterSpareTuple[] | MasterSpareItem[] | string[];

export interface MasterObjectRef {
  id?: string;
  name?: string;
  code?: string;
  title?: string;
  rate?: number;
  hex?: string;
  color?: string;
  [key: string]: MasterPrimitive;
}

export interface MasterColorRef {
  id?: string;
  name?: string;
  code?: string;
  color?: string;
  hex?: string;
}

export interface ParsedColorData {
  id: string;
  code: string;
  name: string;
  hex: string;
}

export function parseColorData(
  colorInput?: unknown,
  meta?: Record<string, unknown>
): ParsedColorData {
  const cObj =
    typeof colorInput === "object" && colorInput !== null
      ? (colorInput as MasterColorRef)
      : typeof meta?.color === "object" && meta.color !== null
      ? (meta.color as MasterColorRef)
      : null;

  const id =
    (typeof meta?.colorId === "string" ? meta.colorId : "") ||
    cObj?.id ||
    "";

  const code =
    (typeof meta?.colorCode === "string" ? meta.colorCode : "") ||
    cObj?.code ||
    "";

  const name =
    (typeof meta?.colorName === "string" ? meta.colorName : "") ||
    cObj?.name ||
    (typeof colorInput === "string" && !colorInput.startsWith("#") && !colorInput.startsWith("rgb") ? colorInput : "") ||
    (typeof meta?.color === "string" && !meta.color.startsWith("#") && !meta.color.startsWith("rgb") ? meta.color : "");

  const hex =
    (typeof meta?.colorHex === "string" ? meta.colorHex : "") ||
    cObj?.color ||
    cObj?.hex ||
    (typeof colorInput === "string" && (colorInput.startsWith("#") || colorInput.startsWith("rgb")) ? colorInput : "") ||
    (typeof meta?.color === "string" && (meta.color.startsWith("#") || meta.color.startsWith("rgb")) ? meta.color : "");

  return { id, code, name, hex };
}

export type MasterFieldValue =
  | MasterPrimitive
  | MasterPrimitive[]
  | MasterSpecTuple[]
  | MasterSpecItem[]
  | MasterSpareTuple[]
  | MasterSpareItem[]
  | (string | number)[][]
  | MasterObjectRef
  | Record<string, MasterPrimitive>
  | Record<string, unknown>
  | Record<string, unknown>[];

export interface MasterRecord {
  organizationId: string;
  code: string;
  name: string;
  description?: string | null;
  displayOrder: number;
  color?: string | MasterObjectRef | null;
  icon?: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdDate: number;
  updatedDate: number;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | number | null;
  updatedAt?: string | number | null;
  created_at?: string | number | null;
  updated_at?: string | number | null;

  // Resource-specific primary keys
  productCategoryId?: string;
  locationId?: string;
  leadSourceId?: string;
  serviceTypeId?: string;
  taxId?: string;
  productId?: string;
  sparePartId?: string;
  amcPlanId?: string;
  warrantyId?: string;
  supplierId?: string;
  paymentModeId?: string;
  colorId?: string;
  customerCategoryId?: string;
  customerTypeId?: string;
  customerTagId?: string;
  leadStatusId?: string;
  followUpTypeId?: string;
  followUpResultId?: string;
  priorityId?: string;
  lostReasonId?: string;
  brandId?: string;
  unitId?: string;
  warrantyTypeId?: string;
  complaintTypeId?: string;
  serviceStatusId?: string;
  skillId?: string;
  visitTypeId?: string;
  stockAdjustmentReasonId?: string;
  quotationStatusId?: string;
  salesStatusId?: string;
  expenseCategoryId?: string;
  roleId?: string;
  id?: string;
  _id?: string;
  isSystem?: boolean;
  meta?: Record<string, unknown>;

  // Specific properties across master entities
  hsn?: string | null;
  mainAreas?: string[] | null;
  referencePerson?: string | null;
  referencePhone?: string | null;

  // Service Type & Taxes
  price?: number | null;
  rate?: number | null;
  cgst?: number | null;
  sgst?: number | null;
  igst?: number | null;
  tax?: string | MasterObjectRef | null;
  taxName?: string | null;

  // Products & Spare Parts
  sku?: string | null;
  brand?: string | MasterObjectRef | null;
  brandName?: string | null;
  categoryId?: string | null;
  category?: string | MasterObjectRef | null;
  categoryName?: string | null;
  productCategory?: string | null;
  colorName?: string | null;
  parentProduct?: string | MasterObjectRef | null;
  productName?: string | null;
  product?: string | MasterObjectRef | null;
  compatibleProduct?: string | null;
  mrp?: number | null;
  sellPrice?: number | null;
  cost?: number | null;
  unit?: string | MasterObjectRef | null;
  unitName?: string | null;
  uom?: string | MasterObjectRef | null;
  stock?: number | null;
  reorderLevel?: number | null;
  negativeStockAllowed?: boolean | null;
  specs?: MasterSpecs | null;
  spares?: MasterSpares | null;
  warrantyMonths?: number | null;
  warranty?: string | MasterObjectRef | null;
  warrantyName?: string | null;
  warrantyType?: string | MasterObjectRef | null;
  warrantyTypeName?: string | null;
  barcodeOption?: "auto" | "manual" | string | null;
  barcode?: string | null;
  itemType?: BarcodeItemType;
  referralRewardType?: "Fixed Amount" | "Percentage" | string | null;
  referralRewardValue?: number | null;
  renewalMonths?: number | null;
  renewalType?: "Time-based" | "Usage-based" | "None" | string | null;
  image?: string | null;
  /** Legacy: string URLs. Products now return stored media objects (see MediaAsset). */
  images?: string[] | MediaAsset[] | null;
  /** Primary image URL (products, served from object storage). */
  imageUrl?: string | null;
  spareParts?: MasterSpares | null;
  taxRate?: number | null;

  // AMC Plans & Warranties
  visits?: number | null;
  coverage?: string | null;
  validityMonths?: number | null;
  includeUnderWarranty?: boolean | null;
  duration?: string | null;

  // Suppliers
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstin?: string | null;
  supplierType?: "Manufacturer" | "Distributor" | "Wholesaler" | "Retailer" | "OEM" | "Service Provider" | "Other" | string | null;

  // Payment Modes
  paymentType?: "Cash" | "UPI" | "Bank" | "Card" | string | null;
  currency?: string | null;
  upiId?: string | null;
  bankName?: string | null;
  accountNo?: string | null;
  ifsc?: string | null;
  gateway?: string | null;
  charge?: number | null;
  ledgerAccount?: string | null;
  instantSettlement?: boolean | null;

  // Alternate backend aliases
  display_order?: number | null;
  order?: number | null;
  title?: string | null;
  sparePartName?: string | null;

  // Extensible for future/custom metadata
  [key: string]: MasterFieldValue;
}

export interface MasterCounts {
  total: number;
  active: number;
  inactive: number;
  default: number;
}

export interface MasterTableCount {
  resource: string;
  tableName: string;
  count: number;
}

export interface MasterListResult {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: MasterRecord[];
}

export interface CreateMasterInput {
  code?: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  color?: string | null;
  icon?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  hsn?: string | null;
  mainAreas?: string[] | null;
  referencePerson?: string | null;
  referencePhone?: string | null;

  // Specific entity fields
  price?: number | null;
  rate?: number | null;
  cgst?: number | null;
  sgst?: number | null;
  igst?: number | null;

  sku?: string | null;
  brandId?: string | null;
  categoryId?: string | null;
  colorId?: string | null;
  mrp?: number | null;
  sellPrice?: number | null;
  cost?: number | null;
  taxId?: string | null;
  unitId?: string | null;
  stock?: number | null;
  reorderLevel?: number | null;
  negativeStockAllowed?: boolean | null;
  specs?: MasterSpecs | null;
  spares?: MasterSpares | null;
  warrantyMonths?: number | null;
  warrantyTypeId?: string | null;
  barcodeOption?: "auto" | "manual" | string | null;
  barcode?: string | null;
  itemType?: BarcodeItemType;
  referralRewardType?: string | null;
  referralRewardValue?: number | null;
  renewalMonths?: number | null;
  renewalType?: string | null;

  visits?: number | null;
  coverage?: string | null;
  validityMonths?: number | null;
  includeUnderWarranty?: boolean | null;
  duration?: string | null;

  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstin?: string | null;
  supplierType?: string | null;

  paymentType?: string | null;
  currency?: string | null;
  upiId?: string | null;
  bankName?: string | null;
  accountNo?: string | null;
  ifsc?: string | null;
  gateway?: string | null;
  charge?: number | null;
  ledgerAccount?: string | null;
  instantSettlement?: boolean | null;

  [key: string]: MasterFieldValue;
}

export interface UpdateMasterInput {
  code?: string;
  name?: string;
  description?: string | null;
  displayOrder?: number;
  color?: string | null;
  icon?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  hsn?: string | null;
  mainAreas?: string[] | null;
  referencePerson?: string | null;
  referencePhone?: string | null;

  // Specific entity fields
  price?: number | null;
  rate?: number | null;
  cgst?: number | null;
  sgst?: number | null;
  igst?: number | null;

  sku?: string | null;
  brandId?: string | null;
  categoryId?: string | null;
  colorId?: string | null;
  mrp?: number | null;
  sellPrice?: number | null;
  cost?: number | null;
  taxId?: string | null;
  unitId?: string | null;
  stock?: number | null;
  reorderLevel?: number | null;
  negativeStockAllowed?: boolean | null;
  specs?: MasterSpecs | null;
  spares?: MasterSpares | null;
  warrantyMonths?: number | null;
  warrantyTypeId?: string | null;
  barcodeOption?: "auto" | "manual" | string | null;
  barcode?: string | null;
  itemType?: BarcodeItemType;
  referralRewardType?: string | null;
  referralRewardValue?: number | null;
  renewalMonths?: number | null;
  renewalType?: string | null;

  visits?: number | null;
  coverage?: string | null;
  validityMonths?: number | null;
  includeUnderWarranty?: boolean | null;
  duration?: string | null;

  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstin?: string | null;
  supplierType?: string | null;

  paymentType?: string | null;
  currency?: string | null;
  upiId?: string | null;
  bankName?: string | null;
  accountNo?: string | null;
  ifsc?: string | null;
  gateway?: string | null;
  charge?: number | null;
  ledgerAccount?: string | null;
  instantSettlement?: boolean | null;

  [key: string]: MasterFieldValue;
}

export type MasterAuditDiffValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | string[]
  | number[];

export interface MasterFieldDiff {
  new?: MasterAuditDiffValue;
  old?: MasterAuditDiffValue;
}

export interface MasterAuditRecord {
  auditId: string;
  organizationId: string;
  masterTable: string;
  recordId: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  fieldChanges: Record<string, MasterFieldDiff> | null;
  performedBy?: string | null;
  performedByName?: string | null;
  performedDate: number;
  performed_by_name?: string | null;
  userName?: string | null;
  user_name?: string | null;
  [key: string]:
    | MasterAuditDiffValue
    | Record<string, MasterFieldDiff>
    | null
    | undefined;
}

export interface MasterQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface MasterOptionItem {
  id?: string;
  _id?: string;
  leadStatusId?: string;
  leadSourceId?: string;
  productCategoryId?: string;
  productId?: string;
  code?: string;
  name?: string;
  label?: string;
  value?: string;
  color?: string | null;
  isDefault?: boolean | null;
  isActive?: boolean | null;
  rate?: number | null;
  duration?: string | null;
  [key: string]: MasterFieldValue;
}

export interface RoleDto {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CreateRoleInput {
  name: string;
  description?: string | null;
  isActive?: boolean;
}

/**
 * Result item from GET /api/masters/item-search
 */
export interface ItemSearchResultItem {
  id: string;
  name: string;
  code?: string;
  sku?: string;
  barcode?: string;
  type?: string;
  mrp?: number;
  price?: number;
  sellPrice?: number;
  cost?: number;
  costPrice?: number;
  unitCost?: number;
  hsn?: string;
  category?: string;
  gstRate?: number;
  taxRate?: number;
  rate?: number;
  tax?: { rate?: number; id?: string; name?: string } | number | string;
  taxId?: string;
  unit?: { id?: string; name?: string } | string;
  uom?: string;
  description?: string;
  isActive?: boolean;
  stock?: number;
  storeStock?: number;
  fieldStock?: number;
  totalStock?: number;
  negativeStockAllowed?: boolean;
  isSparePart?: boolean;
  warrantyMonths?: number | null;
  warrantyName?: string | null;
  installationRequired?: boolean;
  serviceRequired?: boolean;
}

export interface ItemSearchParams {
  q?: string;
  context?: "purchase" | "sales";
  limit?: number;
  onlyProducts?: boolean;
  onlySpares?: boolean;
  type?: "all" | "spare_parts" | "products";
}

export interface UpdateRoleInput {
  name?: string;
  description?: string | null;
  isActive?: boolean;
}

export type BarcodeItemType = "product" | "spare_part";

export interface BarcodeMasterItem {
  id: string;
  itemType: BarcodeItemType;
  code: string;
  name: string;
  sku: string;
  description: string | null;
  barcode: string | null;
  barcodeOption: "auto" | "manual";
  mrp: number;
  sellPrice: number;
  isActive: boolean;
  createdDate: number;
  updatedDate: number;
}

export interface BarcodeMasterListResult {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: BarcodeMasterItem[];
}

export interface BarcodeQueryParams extends MasterQueryParams {
  itemType?: "all" | BarcodeItemType;
  barcodeOption?: "all" | "auto" | "manual";
}

export interface UpdateBarcodeInput {
  barcodeOption?: "auto" | "manual";
  barcode?: string | null;
}
