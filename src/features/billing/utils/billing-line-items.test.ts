import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateLineItem,
  createEmptyLineItem,
  hydrateLineItemFromSavedOrder,
} from "./billing-line-items.ts";

describe("billing-line-items calculateLineItem", () => {
  it("preserves precision across percentage to amount to percentage discount toggles", () => {
    const base = { ...createEmptyLineItem(), mrp: 99, offerPrice: 99, tax: 18 };
    const withPercent = calculateLineItem(base, {
      discountType: "percent",
      discountValue: 10,
    });
    assert.equal(withPercent.offerPrice, 89.1);
    assert.equal(withPercent.discountValue, 10);

    const toggledToAmount = calculateLineItem(withPercent, { discountType: "amount" });
    assert.equal(toggledToAmount.discountType, "amount");
    assert.equal(toggledToAmount.discountValue, 9.9);
    assert.equal(toggledToAmount.offerPrice, 89.1);

    const toggledBackToPercent = calculateLineItem(toggledToAmount, {
      discountType: "percent",
    });
    assert.equal(toggledBackToPercent.discountType, "percent");
    assert.equal(toggledBackToPercent.discountValue, 10);
    assert.equal(toggledBackToPercent.offerPrice, 89.1);
  });

  it("calculates GST Included and Excluded line totals accurately", () => {
    const base = { ...createEmptyLineItem(), mrp: 1180, offerPrice: 1180, qty: 2, tax: 18 };
    const included = calculateLineItem(base, {}, "Included");
    assert.equal(included.total, 2360);
    assert.equal(included.subtotal, 2000);
    assert.equal(included.taxAmount, 360);

    const excludedBase = { ...createEmptyLineItem(), mrp: 1000, offerPrice: 1000, qty: 2, tax: 18 };
    const excluded = calculateLineItem(excludedBase, {}, "Excluded");
    assert.equal(excluded.subtotal, 2000);
    assert.equal(excluded.taxAmount, 360);
    assert.equal(excluded.total, 2360);
  });

  it("hydrates saved GST-inclusive line item without double GST extraction on qty change", () => {
    // Saved from MRP 500, Discount 100, GST 5%, Qty 1 (GST Included)
    const hydrated = hydrateLineItemFromSavedOrder(
      {
        salesOrderItemId: "line-uuid-1",
        itemName: "Filter",
        quantity: 1,
        unitMrp: 500,
        unitPrice: 380.95, // GST-exclusive stored in DB
        discountAmount: 100,
        gstRate: 5,
        taxableAmount: 380.95,
        taxAmount: 19.05,
        lineTotal: 400,
      },
      "item-1",
      "Included"
    );

    assert.equal(hydrated.offerPrice, 400);
    assert.equal(hydrated.mrp, 500);
    assert.equal(hydrated.discountValue, 100);
    assert.equal(hydrated.salesOrderItemId, "line-uuid-1");

    const updated = calculateLineItem(hydrated, { qty: 2 }, "Included");
    assert.equal(updated.total, 800);
    assert.equal(updated.subtotal, 761.9);
    assert.equal(updated.taxAmount, 38.1);
    assert.equal(updated.salesOrderItemId, "line-uuid-1");
  });

  it("hydrates per-unit discount from saved total line discount when qty > 1", () => {
    // Saved from MRP 500, Discount 100/unit, GST 5%, Qty 2 => discountAmount 200
    const hydrated = hydrateLineItemFromSavedOrder(
      {
        salesOrderItemId: "line-uuid-2",
        itemName: "Filter",
        quantity: 2,
        unitMrp: 500,
        unitPrice: 380.95,
        discountAmount: 200,
        gstRate: 5,
        taxableAmount: 761.9,
        taxAmount: 38.1,
        lineTotal: 800,
      },
      "item-2",
      "Included"
    );

    assert.equal(hydrated.offerPrice, 400);
    assert.equal(hydrated.discountValue, 100);

    const updated = calculateLineItem(hydrated, { qty: 3 }, "Included");
    assert.equal(updated.total, 1200);
    assert.equal(updated.discountValue, 100);
    assert.equal(updated.salesOrderItemId, "line-uuid-2");
  });
});
