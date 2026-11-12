export interface OrderRequestLineItem {
  id: string;
  itemType?: "product" | "spare_part";
  productId?: string;
  sparePartId?: string;
  productName: string;
  sku?: string;
  hsn?: string;
  qty: number;
}

export type OrderRequestStatus = "Pending" | "Converted to PO" | "Cancelled";

export interface OrderRequestRecord {
  id: string;
  requestNo: string;
  code: string;
  supplierId?: string;
  supplierName: string;
  supplierType: "Registered Supplier" | "Guest";
  supplierPhone?: string;
  guestPhone?: string;
  orderDate: string;
  expectedDeliveryDate: string;
  items: OrderRequestLineItem[];
  totalItems: number;
  totalQuantity: number;
  notes?: string;
  status: OrderRequestStatus;
  convertedPurchaseOrderId?: string;
  createdBy?: string;
  createdDate: string;
  updatedDate?: string;
}

export interface CreateOrderRequestInput {
  supplierId?: string | null;
  supplierName: string;
  supplierType?: "Registered Supplier" | "Guest";
  supplierPhone?: string | null;
  guestPhone?: string | null;
  orderDate: string;
  expectedDeliveryDate: string;
  items: OrderRequestLineItem[];
  notes?: string | null;
}

export interface UpdateOrderRequestInput {
  supplierId?: string | null;
  supplierName?: string;
  supplierType?: "Registered Supplier" | "Guest";
  supplierPhone?: string | null;
  guestPhone?: string | null;
  orderDate?: string;
  expectedDeliveryDate?: string;
  items?: OrderRequestLineItem[];
  notes?: string | null;
  status?: OrderRequestStatus;
}

export interface OrderRequestQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  supplierId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface OrderRequestListResult {
  data: OrderRequestRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OrderRequestStatsResult {
  total: number;
  pending: number;
  convertedToPo: number;
}

/** Pure helper to safely normalize raw backend responses into strict OrderRequestRecord */
export function normalizeOrderRequestRecord(raw: Record<string, unknown>): OrderRequestRecord {
  const id = String(raw.id || raw.orderRequestId || raw.order_request_id || "");
  const requestNo = String(raw.requestNo || raw.request_no || raw.code || id);
  const code = String(raw.code || raw.requestNo || requestNo);
  const supplierId = raw.supplierId || raw.supplier_id ? String(raw.supplierId || raw.supplier_id) : undefined;
  const supplierName = String(raw.supplierName || raw.supplier_name || "Supplier");
  const rawType = String(raw.supplierType || raw.supplier_type || "");
  const supplierType: "Registered Supplier" | "Guest" =
    rawType.toLowerCase().includes("guest") || !supplierId ? "Guest" : "Registered Supplier";

  const supplierPhone = raw.supplierPhone || raw.supplier_phone ? String(raw.supplierPhone || raw.supplier_phone) : undefined;
  const guestPhone = raw.guestPhone || raw.guest_phone ? String(raw.guestPhone || raw.guest_phone) : undefined;
  const orderDate = String(raw.orderDate || raw.order_date || new Date().toISOString().split("T")[0]);
  const expectedDeliveryDate = String(raw.expectedDeliveryDate || raw.expected_delivery_date || "");

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items: OrderRequestLineItem[] = (rawItems as Record<string, unknown>[]).map((it, idx) => ({
    id: String(it.id || it.productId || it.product_id || idx + 1),
    itemType: it.itemType === "spare_part" ? "spare_part" : "product",
    productId: it.productId || it.product_id ? String(it.productId || it.product_id) : undefined,
    sparePartId: it.sparePartId || it.spare_part_id ? String(it.sparePartId || it.spare_part_id) : undefined,
    productName: String(it.productName || it.product_name || it.name || "Item"),
    sku: it.sku ? String(it.sku) : undefined,
    hsn: it.hsn ? String(it.hsn) : undefined,
    qty: Math.max(1, Number(it.qty || it.quantity || 1)),
  }));

  const totalItems = raw.totalItems !== undefined ? Number(raw.totalItems) : items.length;
  const totalQuantity =
    raw.totalQuantity !== undefined
      ? Number(raw.totalQuantity)
      : items.reduce((acc, it) => acc + it.qty, 0);

  const notes = raw.notes ? String(raw.notes) : undefined;
  const rawStatus = String(raw.status || "Pending");
  const status: OrderRequestStatus =
    rawStatus === "Converted to PO" || rawStatus === "Completed"
      ? "Converted to PO"
      : rawStatus === "Cancelled"
      ? "Cancelled"
      : "Pending";

  const convertedPurchaseOrderId =
    raw.convertedPurchaseOrderId || raw.converted_purchase_order_id
      ? String(raw.convertedPurchaseOrderId || raw.converted_purchase_order_id)
      : undefined;

  let createdDate = orderDate;
  if (raw.createdDate || raw.created_date) {
    const cd = raw.createdDate || raw.created_date;
    if (typeof cd === "number") {
      createdDate = new Date(cd > 1e11 ? cd : cd * 1000).toISOString().split("T")[0];
    } else if (typeof cd === "string") {
      createdDate = cd.split("T")[0];
    }
  }

  return {
    id,
    requestNo,
    code,
    supplierId,
    supplierName,
    supplierType,
    supplierPhone,
    guestPhone,
    orderDate,
    expectedDeliveryDate,
    items,
    totalItems,
    totalQuantity,
    notes,
    status,
    convertedPurchaseOrderId,
    createdBy: raw.createdBy ? String(raw.createdBy) : undefined,
    createdDate,
  };
}

