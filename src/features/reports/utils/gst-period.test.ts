import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { GstInvoiceRowDto } from "../../../types/gst-filing.types.ts";
import {
  computeGstSelectionTotals,
  istEndSec,
  istStartSec,
  resolveGstPeriodBounds,
} from "./gst-period.ts";

function makeInvoice(overrides: Partial<GstInvoiceRowDto>): GstInvoiceRowDto {
  return {
    salesOrderId: "id-1",
    code: "INV-001",
    orderDate: 1796800000,
    customerName: "Acme",
    customerPhone: "9999999999",
    customerGstin: null,
    segment: "B2C",
    taxableAmount: 100,
    cgstAmount: 9,
    sgstAmount: 9,
    igstAmount: 0,
    taxAmount: 18,
    grandTotal: 118,
    amountPaid: 118,
    balanceDue: 0,
    dueStatus: "Completed",
    filingStatus: "Unfiled",
    bundleId: null,
    bundleCode: null,
    bundleTitle: null,
    ...overrides,
  };
}

describe("GST Period & Selection Helpers", () => {
  it("resolves Indian Financial Year boundaries before and after April 1 IST", () => {
    const febDate = new Date("2026-02-15T10:00:00+05:30");
    const febThisFy = resolveGstPeriodBounds("this_fy", "2026-02", "", "", febDate);
    assert.equal(febThisFy.label, "FY 2025-26");
    assert.equal(febThisFy.fromSec, istStartSec("2025-04-01"));
    assert.equal(febThisFy.toSec, istEndSec("2026-03-31"));

    const decDate = new Date("2026-12-10T10:00:00+05:30");
    const decThisFy = resolveGstPeriodBounds("this_fy", "2026-12", "", "", decDate);
    assert.equal(decThisFy.label, "FY 2026-27");
    assert.equal(decThisFy.fromSec, istStartSec("2026-04-01"));
    assert.equal(decThisFy.toSec, istEndSec("2027-03-31"));

    const decLastFy = resolveGstPeriodBounds("last_fy", "2026-12", "", "", decDate);
    assert.equal(decLastFy.label, "FY 2025-26");
    assert.equal(decLastFy.fromSec, istStartSec("2025-04-01"));
    assert.equal(decLastFy.toSec, istEndSec("2026-03-31"));
  });

  it("clamps inverted custom date ranges to fromDate", () => {
    const ref = new Date("2026-12-10T10:00:00+05:30");
    const res = resolveGstPeriodBounds("custom", "2026-12", "2026-12-10", "2026-12-01", ref);
    assert.equal(res.fromSec, istStartSec("2026-12-10"));
    assert.equal(res.toSec, istEndSec("2026-12-10"));
  });

  it("computes mixed B2B/B2C selection totals with 2-decimal rounding", () => {
    const totals = computeGstSelectionTotals([
      makeInvoice({
        salesOrderId: "1",
        segment: "B2B",
        customerGstin: "29ABCDE1234F1Z5",
        taxableAmount: 100.1,
        cgstAmount: 9.01,
        sgstAmount: 9.01,
        igstAmount: 0,
        taxAmount: 18.02,
        grandTotal: 118.12,
      }),
      makeInvoice({
        salesOrderId: "2",
        segment: "B2C",
        taxableAmount: 200.2,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 36.04,
        taxAmount: 36.04,
        grandTotal: 236.24,
      }),
    ]);

    assert.equal(totals.count, 2);
    assert.equal(totals.inferredSegment, "MIXED");
    assert.equal(totals.taxable, 300.3);
    assert.equal(totals.cgst, 9.01);
    assert.equal(totals.sgst, 9.01);
    assert.equal(totals.igst, 36.04);
    assert.equal(totals.tax, 54.06);
    assert.equal(totals.grand, 354.36);
  });
});
