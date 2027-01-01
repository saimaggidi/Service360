import { toSafeDate } from "@/lib/date-utils";

/**
 * Canonical Purchase Order Status
 */
export type PurchaseOrderStatus =
  | "Draft"
  | "Placed"
  | "Pending"
  | "Received"
  | "Partially Received"
  | "Cancelled"
  | string;

/**
 * Payment Status for Purchase Orders
 */
export type PurchaseOrderPaymentStatus =
  | "Draft"
  | "Unpaid"
  | "Partially Paid"
  | "Paid"
  | string;

/**
 * Line item input for creating / updating Purchase Orders
 * Matches Swagger schema for POST /api/purchase-orders → items[]
 */
export interface PurchaseOrderItemInput {
  itemType: "product" | "spare_part" | string;
  itemName: string;
  gstRate: number;
  productId?: string;
  sparePartId?: string;
  itemId?: string;
  sku?: string;
  hsn?: string;
  quantity: number;
  unitCost: number;
  unitMrp?: number;
  discountAmount?: number;
  taxId?: string;
  taxableAmount?: number;
  taxAmount?: number;
  lineTotal?: number;
  batchNumber?: string | null;
  manufacturingDate?: string | null;
  expiryDate?: string | null;
  // UI aliases for backwards compatibility with local display components
  name?: string;
  productName?: string;
  qty?: number;
  cost?: number;
  tax?: number;
  total?: number;
  subtotal?: number;
}

/**
 * Payment record applied towards a purchase order
 * Matches Swagger schema for POST /api/purchase-orders → payments[]
 */
export interface PurchaseOrderPaymentInput {
  paymentModeId: string;
  paymentDate: number;
  amount: number;
  referenceNo?: string;
  notes?: string;
  method?: string;
}

/**
 * Request payload for POST /api/purchase-orders
 * Only includes fields accepted by the backend API
 */
export interface CreatePurchaseOrderInput {
  supplierId?: string | null;
  supplierName: string;
  supplierPhone?: string | null;
  supplierEmail?: string | null;
  poDate: number;
  expectedDeliveryDate?: number | null;
  status?: PurchaseOrderStatus;
  notes?: string | null;
  grossAmount?: number;
  discountAmount?: number;
  taxableAmount?: number;
  taxAmount: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  otherCharges?: number;
  grandTotal: number;
  items: PurchaseOrderItemInput[];
  payments?: PurchaseOrderPaymentInput[];
}

/**
 * Request payload for PUT /api/purchase-orders/{id}
 */
export interface UpdatePurchaseOrderInput extends Partial<CreatePurchaseOrderInput> {
  deliveryStatus?: PurchaseOrderStatus;
  paymentStatus?: PurchaseOrderPaymentStatus;
}

/**
 * Purchase order detail DTO returned by POST /api/purchase-orders and GET /api/purchase-orders/{id}
 * Also used for local cache representation with extra UI fields.
 */
export interface PurchaseOrderDto {
  id: string;
  orderNo?: string;
  code?: string;
  supplierId?: string | null;
  supplierName: string;
  supplierPhone?: string | null;
  supplierEmail?: string | null;
  supplierAddress?: string | null;
  supplierGstin?: string | null;
  supplierStateName?: string | null;
  supplierStateCode?: string | null;
  orderDate: number | string;
  poDate?: number | string;
  expectedDeliveryDate?: number | string | null;
  deliveryStatus: PurchaseOrderStatus;
  paymentStatus: PurchaseOrderPaymentStatus;
  subtotal: number;
  taxAmount: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  otherCharges?: number;
  grandTotal: number;
  totalPaid?: number;
  amountPaid?: number;
  duePayment?: number;
  balanceDue?: number;
  notes?: string | null;
  items?: PurchaseOrderItemInput[];
  payments?: PurchaseOrderPaymentInput[];
  mrp?: number;
  discountType?: "percentage" | "amount" | string;
  discountValue?: number;
  discountAmt?: number;
  discountPct?: number;
  gstPct?: number;
  gstAmt?: number;
  createdAt?: number | string;
  updatedAt?: number | string;
}

/**
 * Paginated list response for GET /api/purchase-orders
 */
export interface PurchaseOrderListResult {
  totalPages?: number;
  totalElements?: number;
  pageOffset?: number;
  pageSize?: number;
  data: PurchaseOrderDto[];
}

/**
 * Query parameters for GET /api/purchase-orders
 */
export interface PurchaseOrderQueryParams {
  page?: number;
  limit?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  supplierId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: "createdAt" | "poDate" | "code" | "grandTotal" | "supplierName";
  sortOrder?: "asc" | "desc";
}

/**
 * Normalizes raw backend record or local cache object into standard PurchaseOrderDto
 */
export function normalizePurchaseOrderRecord(raw: unknown): PurchaseOrderDto {
  if (!raw || typeof raw !== "object") {
    return {
      id: "PO-UNKNOWN",
      orderNo: "PO-UNKNOWN",
      code: "PO-UNKNOWN",
      supplierName: "Unknown Supplier",
      orderDate: new Date().toISOString().split("T")[0],
      deliveryStatus: "Draft",
      paymentStatus: "Unpaid",
      subtotal: 0,
      taxAmount: 0,
      grandTotal: 0,
      items: [],
    };
  }

  const r = raw as Record<string, unknown>;

  const id = String(r.id || r._id || r.orderNo || r.code || r.poNumber || `PO-${Date.now()}`);
  const orderNo = String(r.orderNo || r.code || r.poNumber || id);

  const s = r.supplier && typeof r.supplier === "object" ? (r.supplier as Record<string, unknown>) : null;
  const supplierId = String(r.supplierId || s?.id || s?._id || "") || null;
  const supplierName = String(r.supplierName || s?.name || s?.supplierName || r.supplier || "Unknown Supplier");
  const supplierPhone = String(r.supplierPhone || s?.supplierPhone || s?.phone || s?.contact || "") || null;
  const supplierEmail = String(r.supplierEmail || s?.email || "") || null;
  const supplierAddress = String(r.supplierAddress || s?.address || "") || null;

  const parseIsoDate = (val: unknown) => {
    if (!val) return undefined;
    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    const d = toSafeDate(val as string | number);
    return d ? d.toISOString().split("T")[0] : undefined;
  };

  const orderDate = parseIsoDate(r.orderDate) || parseIsoDate(r.createdAt) || new Date().toISOString().split("T")[0];
  const expectedDeliveryDate = parseIsoDate(r.expectedDeliveryDate || r.expectedDate) || null;
  const deliveryStatus = String(r.deliveryStatus || r.status || "Draft");

  const subtotal = Number(r.subtotal || r.subTotal || r.itemsTotal || r.grossAmount || 0);
  const taxAmount = Number(
    r.taxAmount ||
      r.taxTotal ||
      r.tax ||
      r.gstAmt ||
      Number(r.cgstAmount || 0) + Number(r.sgstAmount || 0) + Number(r.igstAmount || 0) ||
      0
  );
  const otherCharges = Number(r.otherCharges || r.freight || r.shipping || 0);
  const grandTotal = Number(r.grandTotal ?? r.total ?? r.totalAmount ?? subtotal + taxAmount + otherCharges);

  const rawPaymentsList = Array.isArray(r.payments) ? r.payments : [];
  const paymentsSum = rawPaymentsList.reduce((acc: number, p: unknown) => {
    if (p && typeof p === "object") {
      return acc + Number((p as Record<string, unknown>).amount || 0);
    }
    return acc;
  }, 0);

  const rawPaid = Number(r.amountPaid ?? r.paidAmount ?? r.totalPaid ?? 0);
  const totalPaid = rawPaid > 0 ? rawPaid : paymentsSum;
  const duePayment = Math.max(0, Number(r.balanceDue ?? r.duePayment ?? (grandTotal - totalPaid)));
  const discountAmount = Number(r.discountAmount ?? r.discountAmt ?? 0);

  const rawOverallStatus = String(r.status || r.deliveryStatus || "").toLowerCase();
  const rawPS = String(r.paymentStatus || "").toLowerCase();
  const paymentStatus: PurchaseOrderPaymentStatus =
    rawOverallStatus === "draft" || rawPS === "draft"
      ? "Draft"
      : rawPS === "paid" || (totalPaid >= grandTotal && grandTotal > 0)
      ? "Paid"
      : rawPS.includes("part") || (totalPaid > 0 && duePayment > 0)
      ? "Partially Paid"
      : "Unpaid";

  const rawItems = Array.isArray(r.items) ? r.items : Array.isArray(r.lineItems) ? r.lineItems : [];
  const items: PurchaseOrderItemInput[] = rawItems.map((itemRaw: unknown) => {
    if (!itemRaw || typeof itemRaw !== "object") {
      return { itemType: "product", itemName: "Item", gstRate: 0, quantity: 1, unitCost: 0, taxableAmount: 0, lineTotal: 0 };
    }
    const it = itemRaw as Record<string, unknown>;
    const qty = Number(it.quantity || it.qty || 1);
    const unitCost = Number(it.unitCost || it.cost || it.price || 0);
    const tax = Number(it.gstRate || it.tax || it.taxRate || 0);
    const itemSubtotal = Number(it.taxableAmount || it.subtotal || qty * unitCost);
    const itemTax = Number(it.taxAmount || (itemSubtotal * tax) / 100);
    const lineTotal = Number(it.lineTotal || it.total || itemSubtotal + itemTax);

    const rawType = String(it.itemType || it.category || "").toLowerCase();
    const itemType = rawType.includes("spare") ? "spare_part" : "product";
    const itemName = String(it.itemName || it.productName || it.name || "Item");
    const rawId = it.sparePartId || it.productId || it.itemId || it.id;
    const resolvedId = rawId ? String(rawId) : undefined;

    return {
      itemType,
      itemName,
      gstRate: tax,
      sparePartId: itemType === "spare_part" ? resolvedId : undefined,
      productId: itemType === "product" ? resolvedId : undefined,
      productName: itemName,
      name: itemName,
      sku: it.sku ? String(it.sku) : undefined,
      hsn: it.hsn ? String(it.hsn) : undefined,
      quantity: qty,
      qty,
      unitCost,
      cost: unitCost,
      tax,
      taxableAmount: itemSubtotal,
      subtotal: itemSubtotal,
      discountAmount: Number(it.discountAmount ?? 0),
      taxAmount: itemTax,
      lineTotal,
      total: lineTotal,
    };
  });

  return {
    id,
    orderNo,
    code: String(r.code || orderNo),
    supplierId,
    supplierName,
    supplierPhone,
    supplierEmail,
    supplierAddress,
    supplierGstin: String(r.supplierGstin || s?.gstin || "") || null,
    supplierStateName: String(r.supplierStateName || s?.stateName || "") || null,
    supplierStateCode: String(r.supplierStateCode || s?.stateCode || "") || null,
    orderDate,
    expectedDeliveryDate,
    deliveryStatus,
    paymentStatus,
    subtotal,
    discountAmt: discountAmount,
    taxAmount,
    cgstAmount: r.cgstAmount !== undefined ? Number(r.cgstAmount) : undefined,
    sgstAmount: r.sgstAmount !== undefined ? Number(r.sgstAmount) : undefined,
    igstAmount: r.igstAmount !== undefined ? Number(r.igstAmount) : undefined,
    otherCharges,
    grandTotal,
    totalPaid,
    amountPaid: totalPaid,
    duePayment,
    balanceDue: duePayment,
    notes: r.notes ? String(r.notes) : null,
    items,
    payments: rawPaymentsList as PurchaseOrderPaymentInput[],
    createdAt: r.createdAt ? String(r.createdAt) : undefined,
    updatedAt: r.updatedAt ? String(r.updatedAt) : undefined,
  };
}

