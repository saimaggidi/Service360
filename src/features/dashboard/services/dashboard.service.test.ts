import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { unwrapApiData } from "../../../services/api/api-unwrap.ts";
import type { ExecutiveDashboardDto } from "../../../types/dashboard.types.ts";

describe("dashboard API contract helpers", () => {
  it("unwraps ExecutiveDashboardDto from { success: true, data } envelopes", () => {
    const payload: ExecutiveDashboardDto = {
      period: "this_month",
      periodLabel: "This Month",
      revenueWindow: "12m",
      fromDate: 1796083200,
      toDate: 1798761599,
      kpis: {
        revenue: { value: 250000, deltaPct: 12.5 },
        salesOrders: { value: 18, deltaPct: 5 },
        servicesDone: { value: 42, deltaPct: 8 },
        pendingCalls: { value: 6, deltaPct: -10 },
        amcRenewalsDue: { value: 4, deltaPct: null },
        warrantyExpiring: { value: 3, deltaPct: null },
        completedCalls: { value: 42, deltaPct: 8 },
        inventoryValue: { value: 900000, deltaPct: null },
        lowStockItems: { value: 2, deltaPct: null },
        collections: { value: 210000, deltaPct: 10 },
        expenses: { value: 65000, deltaPct: -4 },
        netProfit: { value: 185000, deltaPct: 18 },
      },
      revenueSeries: [],
      salesPipeline: { stages: [], totalWeightedValue: 0 },
      serviceTrends: [],
      categoryMix: [],
      topStaff: [],
      todaysServiceCalls: [],
      actionAlerts: {
        overdueDuesCount: 1,
        overdueDuesAmount: 15000,
        amcExpiring30d: 4,
        lowStockCount: 2,
        pendingFollowUpsToday: 3,
      },
    };

    const unwrapped = unwrapApiData<ExecutiveDashboardDto>({
      data: payload,
    });
    assert.equal(unwrapped.periodLabel, "This Month");
    assert.equal(unwrapped.kpis.revenue.value, 250000);
    assert.equal(unwrapped.actionAlerts.overdueDuesAmount, 15000);
  });
});
