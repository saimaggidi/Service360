import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatInrCurrency,
  resolveSalesPeriodBounds,
} from "./sales-analytics.ts";

describe("sales-analytics helpers", () => {
  it("formats INR values in full and compact forms", () => {
    assert.equal(formatInrCurrency(42500), "₹42,500");
    assert.equal(formatInrCurrency(1_25_000, true), "₹1.25 L");
    assert.equal(formatInrCurrency(2_50_00_000, true), "₹2.50 Cr");
    assert.equal(formatInrCurrency(Number.NaN), "₹0");
  });

  it("anchors period bounds to Asia/Kolkata (+05:30) across UTC/DST timestamps", () => {
    // 2026-12-08T20:00:00Z is 2026-12-09T01:30:00+05:30 in IST
    const refNow = new Date("2026-12-08T20:00:00Z");

    const today = resolveSalesPeriodBounds("today", refNow);
    assert.equal(today.daysCount, 1);
    assert.equal(
      today.fromSec,
      Math.floor(new Date("2026-12-09T00:00:00+05:30").getTime() / 1000),
    );
    assert.equal(
      today.toSec,
      Math.floor(new Date("2026-12-09T23:59:59+05:30").getTime() / 1000),
    );

    const sevenDays = resolveSalesPeriodBounds("7d", refNow);
    assert.equal(sevenDays.daysCount, 7);
    assert.equal(
      sevenDays.fromSec,
      Math.floor(new Date("2026-12-03T00:00:00+05:30").getTime() / 1000),
    );

    const month = resolveSalesPeriodBounds("month", refNow);
    assert.equal(month.daysCount, 9);
    assert.equal(
      month.fromSec,
      Math.floor(new Date("2026-12-01T00:00:00+05:30").getTime() / 1000),
    );
  });
});
