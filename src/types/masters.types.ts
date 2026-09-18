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
  | "expense-categories";

export interface MasterRecord {
  organizationId: string;
  code: string;
  name: string;
  description?: string | null;
  displayOrder: number;
  color?: string | null;
  icon?: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdDate: number;
  updatedDate: number;
  createdBy?: string | null;
  updatedBy?: string | null;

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
  id?: string;
  _id?: string;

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

  // Products & Spare Parts
  sku?: string | null;
  categoryId?: string | null;
  mrp?: number | null;
  sellPrice?: number | null;
  cost?: number | null;
  stock?: number | null;
  reorderLevel?: number | null;
  negativeStockAllowed?: boolean | null;
  specs?: any;
  warrantyMonths?: number | null;
  barcodeOption?: "auto" | "manual" | string | null;
  barcode?: string | null;
  referralRewardType?: "Fixed Amount" | "Percentage" | string | null;
  referralRewardValue?: number | null;
  renewalMonths?: number | null;
  renewalType?: "Time-based" | "Usage-based" | "None" | string | null;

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

  // Extensible for future/custom metadata
  [key: string]: any;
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
  specs?: any;
  warrantyMonths?: number | null;
  warrantyTypeId?: string | null;
  barcodeOption?: "auto" | "manual" | string | null;
  barcode?: string | null;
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

  [key: string]: any;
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
  specs?: any;
  warrantyMonths?: number | null;
  warrantyTypeId?: string | null;
  barcodeOption?: "auto" | "manual" | string | null;
  barcode?: string | null;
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

  [key: string]: any;
}

export interface MasterAuditRecord {
  auditId: string;
  organizationId: string;
  masterTable: string;
  recordId: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  fieldChanges: Record<string, { new?: any; old?: any }> | null;
  performedBy?: string | null;
  performedByName?: string | null;
  performedDate: number;
  [key: string]: any;
}

export interface MasterQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}
