import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_WORK_QUEUE_FILTERS,
  WORK_QUEUE_TABS,
  buildActiveFilterChips,
  canSettleOrReopenRole,
  getAllowedViewsForTab,
  sanitizeFiltersForTab,
} from "./work-queue.ts";

describe("service calls work-queue helpers", () => {
  it("exposes all 6 work-queue tabs and enforces view availability per tab", () => {
    assert.deepEqual(
      WORK_QUEUE_TABS.map((t) => t.key),
      [
        "all",
        "assigned",
        "pending_list",
        "pending_payment",
        "work_complete",
        "cancelled",
      ],
    );
    assert.deepEqual(getAllowedViewsForTab("all"), ["list", "cards", "tech"]);
    assert.deepEqual(getAllowedViewsForTab("pending_payment"), ["list", "cards", "tech"]);
    assert.deepEqual(getAllowedViewsForTab("work_complete"), ["list", "cards", "tech"]);
    assert.deepEqual(getAllowedViewsForTab("cancelled"), ["list", "cards", "tech"]);
    assert.deepEqual(getAllowedViewsForTab("assigned"), ["list", "cards", "tech"]);
  });

  it("keeps common filters and resets inapplicable tab-specific filters on tab switch", () => {
    const dirty = {
      ...DEFAULT_WORK_QUEUE_FILTERS,
      search: "Ravi",
      priority: ["High"],
      paymentSubStatus: "with_technician" as const,
      settlementDelayOverLimit: true,
      dueWindow: "due_today" as const,
    };

    const forAssigned = sanitizeFiltersForTab(dirty, "assigned");
    assert.equal(forAssigned.search, "Ravi");
    assert.deepEqual(forAssigned.priority, ["High"]);
    assert.equal(forAssigned.dueWindow, "due_today");
    assert.equal(forAssigned.paymentSubStatus, "all");
    assert.equal(forAssigned.settlementDelayOverLimit, false);

    const chips = buildActiveFilterChips(forAssigned);
    assert.equal(chips.length, 3);
  });

  it("restricts settle and reopen permissions to accounts/admin/manager roles", () => {
    assert.equal(canSettleOrReopenRole("Admin"), true);
    assert.equal(canSettleOrReopenRole("Accounts Executive"), true);
    assert.equal(canSettleOrReopenRole("Field Agent"), false);
  });
});
