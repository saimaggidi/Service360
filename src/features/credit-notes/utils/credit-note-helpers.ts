import {
  calculateLineItem,
  createEmptyLineItem,
  type LineItem,
} from "@/features/billing/utils/billing-line-items";
import type {
  CreditNoteGstOption,
  CreditNoteLineItem,
} from "@/types/credit-note.types";

export {
  computeConversionPreview,
  type CreditNoteConversionPreview,
} from "./credit-note-conversion";

/**
 * Hydrates frontend Billing-style LineItem[] state from persisted Credit Note items
 * so the 4-step Edit drawer preserves item pricing, discounts, HSN, and GST math.
 */
export function mapCreditNoteItemsToLineItems(
  items: CreditNoteLineItem[] | undefined | null,
  gstOption: CreditNoteGstOption
): LineItem[] {
  if (!Array.isArray(items) || items.length === 0) {
    return [createEmptyLineItem()];
  }

  return items.map((item) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const mrp = Math.max(0, Number(item.unitMrp ?? item.offerPrice ?? 0));
    const discountType = item.discountType === "percent" ? "percent" : "amount";
    const discountValue = Math.max(0, Number(item.discountValue || 0));
    const offerPrice = Math.max(0, Number(item.offerPrice ?? mrp));
    const gstRate = Math.max(0, Number(item.gstRate ?? 0));

    const baseRow: LineItem = {
      id: item.creditNoteItemId || item.id,
      productId: item.itemType === "product" ? item.productId || undefined : undefined,
      sparePartId: item.itemType === "spare_part" ? item.sparePartId || undefined : undefined,
      serviceTypeId: item.itemType === "service" ? item.serviceTypeId || undefined : undefined,
      itemType: item.itemType || "product",
      name: item.itemName || "",
      sku: item.sku || "",
      hsn: item.hsn || "",
      cost: offerPrice,
      mrp,
      qty,
      discountType,
      discountValue,
      offerPrice,
      tax: gstRate,
      taxId: item.taxId || undefined,
      taxAmount: Number(item.taxAmount || 0),
      subtotal: Number(item.taxableAmount || 0),
      total: Number(item.lineTotal || 0),
    };

    return calculateLineItem(baseRow, {}, gstOption);
  });
}
