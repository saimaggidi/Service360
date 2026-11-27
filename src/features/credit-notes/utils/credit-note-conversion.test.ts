import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeConversionPreview } from "./credit-note-conversion.ts";

describe("credit-note-conversion", () => {
  it("computes remaining balance and due requirement across full, partial, and zero extra collections", () => {
    const fiftyPercentNote = {
      status: "Issued" as const,
      grandTotal: 10000,
      creditAmount: 5000,
      remainingCredit: 5000,
    };

    const keepAllDue = computeConversionPreview(fiftyPercentNote, 0);
    assert.equal(keepAllDue.appliedCredit, 5000);
    assert.equal(keepAllDue.remainingBeforeCollection, 5000);
    assert.equal(keepAllDue.collectedNow, 0);
    assert.equal(keepAllDue.finalBalanceDue, 5000);
    assert.equal(keepAllDue.requiresDueDate, true);
    assert.equal(keepAllDue.isOverCollecting, false);

    const partialExtra = computeConversionPreview(fiftyPercentNote, 3000);
    assert.equal(partialExtra.collectedNow, 3000);
    assert.equal(partialExtra.totalSettledOnInvoice, 8000);
    assert.equal(partialExtra.finalBalanceDue, 2000);
    assert.equal(partialExtra.requiresDueDate, true);

    const fullExtra = computeConversionPreview(fiftyPercentNote, 5000);
    assert.equal(fullExtra.collectedNow, 5000);
    assert.equal(fullExtra.totalSettledOnInvoice, 10000);
    assert.equal(fullExtra.finalBalanceDue, 0);
    assert.equal(fullExtra.requiresDueDate, false);

    const overCollected = computeConversionPreview(fiftyPercentNote, 7000);
    assert.equal(overCollected.isOverCollecting, true);
    assert.equal(overCollected.requestedCollectAmount, 7000);
    assert.equal(overCollected.collectedNow, 5000);
    assert.equal(overCollected.excessAmount, 2000);
    assert.equal(overCollected.finalBalanceDue, 0);
  });

  it("handles Draft and partially adjusted credit notes accurately", () => {
    const draftNote = {
      status: "Draft" as const,
      grandTotal: 12000,
      creditAmount: 4000,
      remainingCredit: 0,
    };
    const draftPreview = computeConversionPreview(draftNote, 8000);
    assert.equal(draftPreview.appliedCredit, 4000);
    assert.equal(draftPreview.remainingBeforeCollection, 8000);
    assert.equal(draftPreview.finalBalanceDue, 0);
    assert.equal(draftPreview.requiresDueDate, false);

    const partiallyAdjusted = {
      status: "Issued" as const,
      grandTotal: 12000,
      creditAmount: 5000,
      remainingCredit: 3000,
    };
    const adjPreview = computeConversionPreview(partiallyAdjusted, 0);
    assert.equal(adjPreview.appliedCredit, 3000);
    assert.equal(adjPreview.remainingBeforeCollection, 9000);
    assert.equal(adjPreview.finalBalanceDue, 9000);
    assert.equal(adjPreview.requiresDueDate, true);
  });
});
