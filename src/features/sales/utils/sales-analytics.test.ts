import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSalesTrendSeries,
  computeSalesCommandSummary,
  formatInrCurrency,
  resolveSalesPeriodBounds,
} from "./sales-analytics.ts";
import type { SalesOrderListDto } from "@/types/sales.types";
import type { QuotationListDto } from "@/types/quotation.types";

describe("sales-analytics helpers", () => {
  it("formats INR values in full and compact forms", () => {
    assert.equal(formatInrCurrency(42500), "₹42,500");
    assert.equal(formatInrCurrency(1_25_000, true), "₹1.25 L");
    assert.equal(formatInrCurrency(2_50_00_000, true), "₹2.50 Cr");
  });

  it("computes daily trend buckets and command metrics without mocks", () => {
    const refNow = new Date("2026-12-09T12:00:00");
    const bounds = resolveSalesPeriodBounds("7d", refNow);
    const daySec = Math.floor(new Date("2026-12-09T10:00:00").getTime() / 1000);

    const orders: SalesOrderListDto[] = [
      {
        id: "so-1",
        code: "INV-001",
        customerId: "c-1",
        customerName: "Ramesh Kumar",
        customerPhone: "9848012345",
        orderDate: daySec,
        taxableAmount: 10000,
        taxAmount: 1800,
        otherCharges: 0,
        grandTotal: 11800,
        amountPaid: 6800,
        balanceDue: 5000,
        status: "Completed",
        completedAt: null,
        itemsCount: 2,
        createdAt: daySec,
      },
      {
        id: "so-2",
        code: "INV-002",
        customerId: "c-2",
        customerName: "Anitha Rao",
        customerPhone: "9848099999",
        orderDate: daySec,
        taxableAmount: 20000,
        taxAmount: 3600,
        otherCharges: 0,
        grandTotal: 23600,
        amountPaid: 23600,
        balanceDue: 0,
        status: "Completed",
        completedAt: daySec,
        itemsCount: 1,
        createdAt: daySec,
      },
    ];

    const quotations: QuotationListDto[] = [
      {
        id: "q-1",
        code: "QT-001",
        customerId: "c-3",
        customerName: "Suresh Reddy",
        customerPhone: "9701234567",
        leadSource: { id: "ls-1", name: "Website" },
        quoteDate: daySec,
        validUntil: daySec + 86400 * 7,
        netTaxableAmount: 15000,
        grandTotal: 17700,
        status: { id: "qs-1", name: "Sent" },
        itemsCount: 1,
        createdAt: daySec,
      },
    ];

    const trend = buildSalesTrendSeries(orders, bounds.fromSec, bounds.toSec);
    assert.equal(trend.length, 7);
    assert.equal(trend[trend.length - 1]?.invoiced, 35400);
    assert.equal(trend[trend.length - 1]?.collected, 30400);

    const summary = computeSalesCommandSummary({
      bounds,
      orders,
      quotations,
      salesOverview: {
        totalOrders: 2,
        totalInvoiced: 35400,
        totalCollected: 30400,
        totalOutstanding: 5000,
        completedOrders: 1,
      },
      quotationOverview: {
        totalCount: 1,
        totalQuotedValue: 17700,
        acceptedValue: 0,
        newThisMonth: 1,
      },
      leadOverview: {
        totalLeads: 10,
        quotationShared: 3,
        missedFollowUps: 1,
      },
    });

    assert.equal(summary.periodInvoiced, 35400);
    assert.equal(summary.periodCollected, 30400);
    assert.equal(summary.periodOutstanding, 5000);
    assert.equal(summary.collectionRatePct, 86);
    assert.equal(summary.unpaidInvoices.length, 1);
    assert.equal(summary.pendingQuotations.length, 1);
    assert.equal(summary.topCustomers[0]?.customerName, "Anitha Rao");
  });
});
