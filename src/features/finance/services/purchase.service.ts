import { apiClient } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import { toSafeDate } from "@/lib/date-utils";
import {
  type CreatePurchaseOrderInput,
  type PurchaseOrderDto,
  type PurchaseOrderItemInput,
  type PurchaseOrderPaymentInput,
  type PurchaseOrderListResult,
  type PurchaseOrderQueryParams,
  type PurchaseOrderStatus,
  type PurchaseOrderPaymentStatus,
  type UpdatePurchaseOrderInput,
  normalizePurchaseOrderRecord,
} from "@/types/purchase.types";

function isValidUuid(val: unknown): val is string {
  return (
    typeof val === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim())
  );
}

function toUnixSeconds(val: unknown): number {
  if (typeof val === "number" && !isNaN(val) && val > 0) {
    return val > 1e11 ? Math.floor(val / 1000) : Math.floor(val);
  }
  const d = toSafeDate(val as string | number) || new Date();
  return Math.floor(d.getTime() / 1000);
}

function cleanPurchaseItem(i: PurchaseOrderItemInput): Record<string, unknown> {
  const r = i as unknown as Record<string, unknown>;
  const rawType = String(r.itemType || r.category || "").toLowerCase();
  const prodId = r.productId || r.itemId || r.id;
  const numVal = (v: unknown) => (v !== undefined && !isNaN(Number(v)) ? Number(v) : undefined);
  const strVal = (v: unknown) => (v && String(v).trim() ? String(v).trim() : undefined);

  return {
    itemType: rawType.includes("spare") ? "spare_part" : "product",
    itemName: String(r.itemName || r.name || r.productName || "Item").trim(),
    quantity: Math.max(1, Number(r.quantity || r.qty || 1)),
    unitCost: Math.max(0, Number(r.unitCost || r.cost || r.price || 0)),
    gstRate: Number(r.gstRate ?? r.tax ?? r.taxRate ?? 0),
    ...(isValidUuid(prodId) ? { productId: prodId } : {}),
    ...(isValidUuid(r.taxId) ? { taxId: r.taxId } : {}),
    ...(strVal(r.sku) ? { sku: strVal(r.sku) } : {}),
    ...(strVal(r.hsn) ? { hsn: strVal(r.hsn) } : {}),
    ...(numVal(r.discountAmount) !== undefined ? { discountAmount: numVal(r.discountAmount) } : {}),
    ...(numVal(r.taxAmount) !== undefined ? { taxAmount: numVal(r.taxAmount) } : {}),
    ...(numVal(r.taxableAmount ?? r.subtotal) !== undefined ? { taxableAmount: numVal(r.taxableAmount ?? r.subtotal) } : {}),
    ...(numVal(r.lineTotal ?? r.total) !== undefined ? { lineTotal: numVal(r.lineTotal ?? r.total) } : {}),
  };
}

function cleanPurchasePayment(p: PurchaseOrderPaymentInput, fallbackDate: number): Record<string, unknown> {
  return {
    paymentModeId: p.paymentModeId,
    paymentDate: p.paymentDate ? toUnixSeconds(p.paymentDate) : fallbackDate,
    amount: Number(p.amount),
    ...(p.referenceNo?.trim() ? { referenceNo: p.referenceNo.trim() } : {}),
    ...(p.notes?.trim() ? { notes: p.notes.trim() } : {}),
  };
}

class PurchaseService {
  private repo = new StorageRepository<PurchaseOrderDto>("service360_purchase_orders", []);

  /**
   * POST /api/purchase-orders
   * Creates a purchase order in the backend database per OpenAPI schema
   */
  public async create(input: CreatePurchaseOrderInput): Promise<PurchaseOrderDto> {
    const poDateNum = toUnixSeconds(input.poDate || (input as { orderDate?: string | number }).orderDate);
    const isDraft = input.status === "Draft" || (input as { deliveryStatus?: string }).deliveryStatus === "Draft";
    const finalStatus: "Draft" | "Completed" = isDraft ? "Draft" : "Completed";

    const cleanItems = (input.items || []).map(cleanPurchaseItem);
    const cleanPayments = (input.payments || [])
      .filter((p) => Number(p.amount) > 0 && isValidUuid(p.paymentModeId))
      .map((p) => cleanPurchasePayment(p, poDateNum));

    // Construct the STRICT payload for POST /api/purchase-orders (Zero unrecognized keys)
    const postPayload: Record<string, unknown> = {
      supplierName: String(input.supplierName || "Supplier").trim(),
      poDate: poDateNum,
      status: finalStatus,
      taxAmount: Math.max(0, Number(input.taxAmount || 0)),
      grandTotal: Math.max(0, Number(input.grandTotal || 0)),
      items: cleanItems,
      ...(isValidUuid(input.supplierId) ? { supplierId: input.supplierId } : {}),
      ...(input.supplierPhone?.trim() ? { supplierPhone: input.supplierPhone.trim() } : {}),
      ...(input.supplierEmail?.trim() ? { supplierEmail: input.supplierEmail.trim() } : {}),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
      ...(input.discountAmount !== undefined && !isNaN(Number(input.discountAmount)) ? { discountAmount: Number(input.discountAmount) } : {}),
      ...(input.otherCharges !== undefined && !isNaN(Number(input.otherCharges)) ? { otherCharges: Number(input.otherCharges) } : {}),
      ...(input.expectedDeliveryDate ? { expectedDeliveryDate: toUnixSeconds(input.expectedDeliveryDate) } : {}),
      ...(cleanPayments.length > 0 ? { payments: cleanPayments } : {}),
    };

    try {
      const response = await apiClient.post<PurchaseOrderDto | { data: PurchaseOrderDto }>(
        "/api/purchase-orders",
        postPayload
      );

      const created =
        response && typeof response === "object" && "data" in response && response.data
          ? response.data
          : (response as PurchaseOrderDto);

      const normalizedCreated = normalizePurchaseOrderRecord(created);

      // Cache locally so list & draft views stay in sync
      if (normalizedCreated && normalizedCreated.id) {
        this.saveToLocalCache(normalizedCreated);
      }

      return normalizedCreated;
    } catch (err: unknown) {
      // If backend fails (e.g. offline or server error), create offline fallback with synthesized ID
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[PurchaseService] POST /api/purchase-orders failed, persisting locally:", msg);

      const fallbackId = `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      const orderDateStr = new Date(poDateNum * 1000).toISOString().split("T")[0];
      const fallbackPo: PurchaseOrderDto = {
        id: fallbackId,
        orderNo: fallbackId,
        code: fallbackId,
        supplierId: input.supplierId,
        supplierName: input.supplierName,
        supplierPhone: input.supplierPhone,
        supplierEmail: input.supplierEmail,
        orderDate: orderDateStr,
        poDate: poDateNum,
        expectedDeliveryDate: input.expectedDeliveryDate,
        deliveryStatus: finalStatus,
        paymentStatus: cleanPayments.length > 0 ? "Paid" : "Unpaid",
        subtotal: Math.max(0, Number(input.grandTotal - (input.taxAmount || 0))),
        taxAmount: input.taxAmount,
        otherCharges: input.otherCharges || 0,
        grandTotal: input.grandTotal,
        totalPaid: cleanPayments.reduce((s, p) => s + Number(p.amount), 0),
        duePayment: Math.max(0, input.grandTotal - cleanPayments.reduce((s, p) => s + Number(p.amount), 0)),
        notes: input.notes,
        items: input.items,
        payments: input.payments,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.saveToLocalCache(fallbackPo);
      return fallbackPo;
    }
  }

  /**
   * GET /api/purchase-orders
   * Fetches paginated list of purchase orders from the backend API
   */
  public async list(params?: PurchaseOrderQueryParams): Promise<PurchaseOrderListResult> {
    const limit = params?.limit ?? params?.pageSize ?? 10;
    const queryParams: Record<string, string | number | boolean | undefined> = {
      limit,
      ...(params?.page !== undefined ? { page: params.page } : {}),
      ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
      ...(params?.status && params.status !== "all" ? { status: params.status } : {}),
      ...(params?.supplierId && params.supplierId !== "all" ? { supplierId: params.supplierId } : {}),
      ...(params?.startDate ? { startDate: params.startDate } : {}),
      ...(params?.endDate ? { endDate: params.endDate } : {}),
    };

    try {
      const res = await apiClient.get<
        | {
          totalPages?: number;
          totalElements?: number;
          total?: number;
          pageOffset?: number;
          pageSize?: number;
          page?: number;
          limit?: number;
          data?: unknown[];
          items?: unknown[];
          rows?: unknown[];
        }
        | unknown[]
      >("/api/purchase-orders", queryParams);

      if (Array.isArray(res)) {
        const normalized = res.map((r) => normalizePurchaseOrderRecord(r));
        this.syncCache(normalized);
        return {
          totalPages: 1,
          totalElements: normalized.length,
          pageOffset: 0,
          pageSize: normalized.length,
          data: normalized,
        };
      }

      if (res && typeof res === "object") {
        const rawList = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.items)
            ? res.items
            : Array.isArray(res.rows)
              ? res.rows
              : [];

        const normalized = rawList.map((r) => normalizePurchaseOrderRecord(r));
        if (normalized.length > 0) {
          this.syncCache(normalized);
        }

        const total = res.totalElements ?? res.total ?? normalized.length;
        const limit = res.pageSize ?? res.limit ?? (queryParams.limit as number) ?? 50;
        const page =
          res.page ??
          (res.pageOffset !== undefined ? res.pageOffset + 1 : (queryParams.page as number) ?? 1);
        const totalPages = res.totalPages ?? Math.max(1, Math.ceil(total / (limit || 1)));

        return {
          totalPages,
          totalElements: total,
          pageOffset: Math.max(0, page - 1),
          pageSize: limit,
          data: normalized,
        };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[PurchaseService] GET /api/purchase-orders failed, using local cache:", msg);
    }

    // Offline / fallback cache handling
    const local = this.repo.getAll();
    let filtered = local;
    if (params?.search?.trim()) {
      const q = params.search.trim().toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          (o.orderNo && o.orderNo.toLowerCase().includes(q)) ||
          o.supplierName.toLowerCase().includes(q)
      );
    }
    if (params?.status && params.status !== "all") {
      filtered = filtered.filter((o) => o.deliveryStatus.toLowerCase() === params.status!.toLowerCase());
    }
    if (params?.supplierId && params.supplierId !== "all") {
      filtered = filtered.filter((o) => o.supplierId === params.supplierId);
    }

    const pageSize = (params?.limit as number) || 50;
    const page = (params?.page as number) || 1;
    const startIndex = (page - 1) * pageSize;
    const paginated = filtered.slice(startIndex, startIndex + pageSize);

    return {
      totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      totalElements: filtered.length,
      pageOffset: page - 1,
      pageSize,
      data: paginated,
    };
  }

  /**
   * GET /api/purchase-orders/{id}
   * Fetches single purchase order by ID
   */
  public async getById(id: string): Promise<PurchaseOrderDto | undefined> {
    try {
      const res = await apiClient.get<unknown>(
        `/api/purchase-orders/${encodeURIComponent(id)}`
      );
      if (res && typeof res === "object") {
        if ("data" in res && (res as { data: unknown }).data) {
          return normalizePurchaseOrderRecord((res as { data: unknown }).data);
        }
        return normalizePurchaseOrderRecord(res);
      }
    } catch (err: unknown) {
      console.warn(`[PurchaseService] GET /api/purchase-orders/${id} failed, checking local cache:`, err);
    }
    const local = this.repo.getById(id);
    return local ? normalizePurchaseOrderRecord(local) : undefined;
  }

  /**
   * PUT /api/purchase-orders/{id}
   * Updates an existing purchase order
   */
  public async update(id: string, input: UpdatePurchaseOrderInput): Promise<PurchaseOrderDto> {
    const rawStatus = input.status || (input as { deliveryStatus?: string }).deliveryStatus;
    const rawDate = input.poDate ?? (input as { orderDate?: string | number }).orderDate;

    const cleanPayments = (input.payments || [])
      .filter((p) => Number(p.amount) > 0 && isValidUuid(p.paymentModeId))
      .map((p) => cleanPurchasePayment(p, Math.floor(Date.now() / 1000)));

    const putPayload: Record<string, unknown> = {
      ...(rawStatus ? { status: rawStatus === "Draft" ? "Draft" : "Completed" } : {}),
      ...(rawDate !== undefined ? { poDate: toUnixSeconds(rawDate) } : {}),
      ...(isValidUuid(input.supplierId) ? { supplierId: input.supplierId } : {}),
      ...(input.supplierName?.trim() ? { supplierName: input.supplierName.trim() } : {}),
      ...(input.supplierPhone?.trim() ? { supplierPhone: input.supplierPhone.trim() } : {}),
      ...(input.supplierEmail?.trim() ? { supplierEmail: input.supplierEmail.trim() } : {}),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
      ...(input.discountAmount !== undefined ? { discountAmount: Number(input.discountAmount) } : {}),
      ...(input.taxAmount !== undefined ? { taxAmount: Number(input.taxAmount) } : {}),
      ...(input.otherCharges !== undefined ? { otherCharges: Number(input.otherCharges) } : {}),
      ...(input.grandTotal !== undefined ? { grandTotal: Number(input.grandTotal) } : {}),
      ...(input.items ? { items: input.items.map(cleanPurchaseItem) } : {}),
      ...(cleanPayments.length > 0 ? { payments: cleanPayments } : {}),
    };

    try {
      const res = await apiClient.put<unknown>(
        `/api/purchase-orders/${encodeURIComponent(id)}`,
        putPayload
      );
      const updated =
        res && typeof res === "object" && "data" in res && (res as { data: unknown }).data
          ? (res as { data: unknown }).data
          : res;

      const normalized = normalizePurchaseOrderRecord(updated);
      this.saveToLocalCache(normalized);
      return normalized;
    } catch {
      const existing = this.repo.getById(id);
      if (existing) {
        const merged: PurchaseOrderDto = {
          ...existing,
          ...input,
          updatedAt: new Date().toISOString(),
        };
        const normalized = normalizePurchaseOrderRecord(merged);
        this.saveToLocalCache(normalized);
        return normalized;
      }
      throw new Error(`Purchase order ${id} not found`);
    }
  }

  /**
   * DELETE /api/purchase-orders/{id}
   * Deletes a purchase order
   */
  public async delete(id: string): Promise<boolean> {
    try {
      await apiClient.delete(`/api/purchase-orders/${encodeURIComponent(id)}`);
      this.removeFromLocalCache(id);
      return true;
    } catch {
      this.removeFromLocalCache(id);
      return true;
    }
  }

  /**
   * Updates status of a purchase order (e.g. Received, Cancelled, Placed)
   */
  public async updateStatus(
    id: string,
    deliveryStatus: PurchaseOrderStatus,
    paymentStatus?: PurchaseOrderPaymentStatus
  ): Promise<PurchaseOrderDto> {
    return this.update(id, {
      deliveryStatus,
      ...(paymentStatus ? { paymentStatus } : {}),
    });
  }

  /**
   * Helper to persist PO into browser storage so Draft and Preview screens read it immediately
   */
  public saveToLocalCache(po: PurchaseOrderDto): void {
    if (typeof window === "undefined") return;
    try {
      const existing = this.repo.getAll();
      const filtered = existing.filter((item) => item.id !== po.id);
      const updated = [po, ...filtered];
      localStorage.setItem("service360_purchase_orders", JSON.stringify(updated));
      localStorage.setItem("service360_draft_preview_id", po.id);
    } catch (e) {
      console.error("[PurchaseService] Failed to cache PO locally:", e);
    }
  }

  /**
   * Helper to remove PO from browser storage
   */
  private removeFromLocalCache(id: string): void {
    if (typeof window === "undefined") return;
    try {
      const existing = this.repo.getAll();
      const filtered = existing.filter((item) => item.id !== id);
      localStorage.setItem("service360_purchase_orders", JSON.stringify(filtered));
    } catch (e) {
      console.error("[PurchaseService] Failed to remove PO from cache:", e);
    }
  }

  /**
   * Synchronizes incoming backend records into local cache without losing local-only records
   */
  private syncCache(incoming: PurchaseOrderDto[]): void {
    if (typeof window === "undefined") return;
    try {
      const existing = this.repo.getAll();
      const incomingIds = new Set(incoming.map((i) => i.id));
      const untouched = existing.filter((e) => !incomingIds.has(e.id));
      const merged = [...incoming, ...untouched];
      localStorage.setItem("service360_purchase_orders", JSON.stringify(merged));
    } catch (e) {
      console.error("[PurchaseService] Failed to sync cache:", e);
    }
  }
}

export const purchaseService = new PurchaseService();

