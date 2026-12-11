import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatMonthYearLabel,
  formatTargetValue,
  getAttainmentTone,
  getPaceTone,
  getPreviousMonth,
} from "./staff-performance.ts";

describe("staff-performance helpers", () => {
  it("formats currency, percent, and count target values", () => {
    assert.equal(formatTargetValue(500000, "currency"), "₹5,00,000");
    assert.equal(formatTargetValue(95, "percent"), "95%");
    assert.equal(formatTargetValue(42, "count"), "42");
  });

  it("maps pace and attainment to expected StatusTone", () => {
    assert.equal(getPaceTone("Ahead"), "success");
    assert.equal(getPaceTone("On Track"), "info");
    assert.equal(getPaceTone("At Risk"), "warning");
    assert.equal(getPaceTone("Behind"), "destructive");
    assert.equal(getAttainmentTone(105), "success");
    assert.equal(getAttainmentTone(82), "info");
    assert.equal(getAttainmentTone(60), "warning");
    assert.equal(getAttainmentTone(30), "destructive");
  });

  it("computes previous month across year boundaries", () => {
    assert.equal(getPreviousMonth("2026-01"), "2025-12");
    assert.equal(getPreviousMonth("2026-12"), "2026-11");
    assert.equal(formatMonthYearLabel("2026-12"), "December 2026");
  });
});
