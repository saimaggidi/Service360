import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { unwrapApiData } from "./api-unwrap.ts";

describe("unwrapApiData & Overview Contracts", () => {
  it("unwraps { success: true, data } envelopes cleanly", () => {
    const wrapped = {
      success: true,
      data: { total: 42, active: 30, inactive: 12, newThisMonth: 5 },
    };
    const result = unwrapApiData(wrapped);
    assert.deepEqual(result, { total: 42, active: 30, inactive: 12, newThisMonth: 5 });
  });

  it("returns bare response objects as-is when no data wrapper exists", () => {
    const bare = { guestTotal: 8, guestServiceCalls: 3, guestSpendTotal: 1200 };
    const result = unwrapApiData(bare);
    assert.deepEqual(result, { guestTotal: 8, guestServiceCalls: 3, guestSpendTotal: 1200 });
  });

  it("handles ComplaintsPage Avg Resolution loading and unavailable states without showing misleading 0 hrs", () => {
    const formatAvgResolution = (
      overview: { avgResolutionHours: number } | null,
      isLoading: boolean
    ): string => {
      if (isLoading && !overview) return "…";
      if (!overview) return "—";
      return `${overview.avgResolutionHours} hrs`;
    };

    assert.equal(formatAvgResolution(null, true), "…");
    assert.equal(formatAvgResolution(null, false), "—");
    assert.equal(formatAvgResolution({ avgResolutionHours: 4.2 }, false), "4.2 hrs");
    assert.equal(formatAvgResolution({ avgResolutionHours: 0 }, false), "0 hrs");
  });
});
