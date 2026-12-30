import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolvePermittedDashboardView } from "./dashboard-registry.ts";

describe("resolvePermittedDashboardView", () => {
  it("grants full Executive workspace to ADMINISTRATOR", () => {
    const view = resolvePermittedDashboardView(true, new Set());
    assert.equal(view.roleLabel, "Executive");
    assert.equal(view.hasAnyWidget, true);
    assert.equal(view.showAttentionStrip, true);
    assert.equal(view.showFinancialHero, true);
    assert.equal(view.showProfitKpi, true);
    assert.deepEqual(view.visibleTabs, ["operations", "finance", "team"]);
    assert.equal(view.defaultTab, "operations");
  });

  it("tailors Finance & Accounts role without Operations/Team tabs", () => {
    const view = resolvePermittedDashboardView(
      false,
      new Set(["dashboard:view", "payments:view", "expenses:view", "billing:view"]),
    );
    assert.equal(view.roleLabel, "Finance & Accounts");
    assert.equal(view.showOverdueDues, true);
    assert.equal(view.showCollectionsKpi, true);
    assert.equal(view.showExpensesKpi, true);
    assert.equal(view.showProfitKpi, true);
    assert.equal(view.showFollowUps, false);
    assert.equal(view.showOperationsTab, false);
    assert.equal(view.showTeamTab, false);
    assert.deepEqual(view.visibleTabs, ["finance"]);
    assert.equal(view.defaultTab, "finance");
  });

  it("tailors Field Operations role without financial KPIs", () => {
    const view = resolvePermittedDashboardView(
      false,
      new Set(["dashboard:view", "services:view", "complaints:view"]),
    );
    assert.equal(view.roleLabel, "Field Operations");
    assert.equal(view.showFinancialHero, false);
    assert.equal(view.showRevenueTrend, false);
    assert.equal(view.showComplaints, true);
    assert.deepEqual(view.visibleTabs, ["operations"]);
    assert.equal(view.defaultTab, "operations");
  });

  it("tailors Sales & CRM role with pipeline, quotes, and referrals", () => {
    const view = resolvePermittedDashboardView(
      false,
      new Set(["dashboard:view", "leads:view", "quotations:view", "referrals:view"]),
    );
    assert.equal(view.roleLabel, "Sales & CRM");
    assert.equal(view.showFollowUps, true);
    assert.equal(view.showSalesPipeline, true);
    assert.equal(view.showOpenQuotations, true);
    assert.equal(view.showTopReferrals, true);
    assert.equal(view.showExpensesKpi, false);
    assert.deepEqual(view.visibleTabs, ["team"]);
    assert.equal(view.defaultTab, "team");
  });

  it("returns empty-state flags when user only has dashboard:view", () => {
    const view = resolvePermittedDashboardView(false, new Set(["dashboard:view"]));
    assert.equal(view.hasAnyWidget, false);
    assert.deepEqual(view.visibleTabs, []);
    assert.equal(view.defaultTab, null);
  });
});
