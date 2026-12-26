import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatDateTimeParts,
  formatDisplayDateTime,
  isDateOnlyValue,
} from "./date-utils.ts";

describe("date-utils", () => {
  it("detects date-only and UTC-midnight ISO strings", () => {
    assert.equal(isDateOnlyValue("2026-12-26"), true);
    assert.equal(isDateOnlyValue("2026-12-26T00:00:00.000Z"), true);
    assert.equal(isDateOnlyValue("2026-12-26T00:00:00Z"), true);
    assert.equal(isDateOnlyValue("2026-12-26T05:56:00.000Z"), false);
    assert.equal(isDateOnlyValue(1798264560), false);
    assert.equal(isDateOnlyValue(null), false);
  });

  it("formats date-only values without artificial 05:30 am time", () => {
    const d1 = formatDisplayDateTime("2026-12-26");
    const d2 = formatDisplayDateTime("2026-12-26T00:00:00.000Z");
    assert.match(d1, /26 Dec 2026/);
    assert.doesNotMatch(d1, /05:30/i);
    assert.match(d2, /26 Dec 2026/);
    assert.doesNotMatch(d2, /05:30/i);

    const p1 = formatDateTimeParts("2026-12-26");
    assert.match(p1.date, /26 Dec 2026/);
    assert.equal(p1.time, null);
  });

  it("preserves real clock time for unix epoch timestamps", () => {
    const parts = formatDateTimeParts(1798264560);
    assert.match(parts.date, /2026/);
    assert.ok(parts.time && parts.time.length > 0);
  });
});
