/**
 * Canonical Supplier Type matching OpenAPI / Swagger schema enum for /api/masters/suppliers
 */
export type SupplierType =
  | "Manufacturer"
  | "Distributor"
  | "Wholesaler"
  | "Importer"
  | "Sub-contractor";

export const SUPPLIER_TYPES: readonly SupplierType[] = [
  "Manufacturer",
  "Distributor",
  "Wholesaler",
  "Importer",
  "Sub-contractor",
] as const;

/**
 * Backend representation from Swagger schema for /api/masters/suppliers
 */
export interface BackendSupplierRecord {
  organizationId?: string;
  code?: string;
  supplierId: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  color?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  createdDate?: number;
  updatedDate?: number;
  createdBy?: string | null;
  updatedBy?: string | null;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstin?: string | null;
  supplierType?: SupplierType | null;
}

/**
 * Frontend SupplierRecord model used across Suppliers features
 */
export interface SupplierRecord {
  id: string;
  supplierId?: string;
  code?: string;
  organizationId?: string;
  name: string;
  contactPerson?: string | null;
  contact: string; // compatibility alias for contactPerson
  phone?: string | null;
  email?: string | null;
  city: string;
  gstin?: string | null;
  gst?: string; // compatibility alias for gstin
  address?: string;
  category?: string;
  activeOrders: number;
  rating?: number;
  paymentTerms?: string;
  supplierType?: SupplierType | null;
  vendorType?: string; // compatibility alias for supplierType
  description?: string | null;
  notes?: string; // compatibility alias for description
  displayOrder?: number;
  color?: string | null;
  isDefault?: boolean;
  isActive: boolean;
  status: "Active" | "Inactive";
  createdDate?: number;
  updatedDate?: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Request payload for POST /api/masters/suppliers
 */
export interface CreateSupplierInput {
  name: string;
  description?: string | null;
  displayOrder?: number;
  color?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstin?: string | null;
  supplierType?: SupplierType | null;
  city?: string;
  category?: string;
  paymentTerms?: string;
}

/**
 * Request payload for PUT /api/masters/suppliers/{id}
 */
export type UpdateSupplierInput = Partial<CreateSupplierInput>;

/**
 * Response for GET /api/masters/suppliers
 */
export interface SupplierListResult {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: SupplierRecord[];
}

export interface SupplierQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  sort?: string;
  order?: "asc" | "desc";
}

/**
 * Safe converter from Backend / Master response to unified SupplierRecord
 */
export function normalizeSupplierRecord(
  raw: Partial<BackendSupplierRecord> & {
    id?: string;
    contact?: string;
    gst?: string;
    vendorType?: string;
    notes?: string;
    city?: string;
    activeOrders?: number;
    rating?: number;
    paymentTerms?: string;
    category?: string;
  }
): SupplierRecord {
  const id = raw.supplierId || raw.id || raw.code || "";
  const contactPerson = raw.contactPerson || raw.contact || "";
  const gstin = raw.gstin || raw.gst || "";
  const rawType = (raw.supplierType || raw.vendorType) as SupplierType | undefined;
  const supplierType: SupplierType | null =
    rawType && SUPPLIER_TYPES.includes(rawType) ? rawType : null;
  const description = raw.description || raw.notes || "";
  const address = raw.address || "";

  let city = raw.city || "";
  if (!city && address) {
    const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      city = parts[parts.length - 1];
    } else {
      city = address;
    }
  }
  if (!city) city = "Bengaluru";

  const isActive = raw.isActive ?? true;

  return {
    id,
    supplierId: raw.supplierId || id,
    code: raw.code || id,
    organizationId: raw.organizationId,
    name: raw.name || "",
    contactPerson: contactPerson || null,
    contact: contactPerson || "—",
    phone: raw.phone || "",
    email: raw.email || "—",
    city,
    address,
    gstin: gstin || null,
    gst: gstin || "—",
    supplierType,
    vendorType: supplierType || "Wholesaler",
    description: description || null,
    notes: description || "",
    displayOrder: raw.displayOrder ?? 10,
    color: raw.color || null,
    isDefault: Boolean(raw.isDefault),
    isActive,
    status: isActive ? "Active" : "Inactive",
    createdDate: raw.createdDate,
    updatedDate: raw.updatedDate,
    activeOrders: raw.activeOrders ?? 0,
    rating: raw.rating ?? 5.0,
    paymentTerms: raw.paymentTerms || "Net 30 Days",
    category: raw.category || "General",
  };
}
