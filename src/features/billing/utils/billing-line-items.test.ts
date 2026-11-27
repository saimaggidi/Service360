import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateLineItem, createEmptyLineItem } from "./billing-line-items.ts";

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
});
