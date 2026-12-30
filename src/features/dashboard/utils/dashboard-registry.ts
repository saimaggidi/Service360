import type { PermissionKey } from "@/lib/permissions";

export type DashboardWorkspaceTab = "operations" | "finance" | "team";

export interface PermittedDashboardView {
  roleLabel: string;
  // Attention strip cards
  showOverdueDues: boolean;
  showFollowUps: boolean;
  showComplaints: boolean;
  showStockOrAmc: boolean;
  showStockAlert: boolean;
  showAmcAlert: boolean;
  showAttentionStrip: boolean;
  // Financial hero KPI cards
  showRevenueKpi: boolean;
  showCollectionsKpi: boolean;
  showExpensesKpi: boolean;
  showProfitKpi: boolean;
  showFinancialHero: boolean;
  // Zone 4 intelligence row
  showRevenueTrend: boolean;
  showSalesPipeline: boolean;
  showOpenQuotations: boolean;
  showIntelligenceRow: boolean;
  // Zone 5 tabs
  showOperationsTab: boolean;
  showFinanceTab: boolean;
  showTeamTab: boolean;
  showStaffLeaderboard: boolean;
  showTopReferrals: boolean;
  showCategoryMix: boolean;
  showStaffCashInHand: boolean;
  showAmcRenewals: boolean;
  showWarrantyExpiring: boolean;
  showInventoryCard: boolean;
  showInventoryValuation: boolean;
  visibleTabs: DashboardWorkspaceTab[];
  defaultTab: DashboardWorkspaceTab | null;
  hasAnyWidget: boolean;
}

/**
 * Pure permission-driven resolver that turns a user's active RBAC permission
 * list into the exact dashboard widgets, alerts, KPIs, and tabs they may see.
 */
export function resolvePermittedDashboardView(
  isAdmin: boolean,
  permissions: ReadonlySet<PermissionKey | string>,
): PermittedDashboardView {
  const can = (p: PermissionKey): boolean => isAdmin || permissions.has(p);
  const canAny = (...ps: PermissionKey[]): boolean =>
    isAdmin || ps.some((p) => permissions.has(p));

  const showOverdueDues = can("payments:view");
  const showFollowUps = can("leads:view");
  const showComplaints = canAny("complaints:view", "remarks:view");
  const showStockAlert = can("inventory:view");
  const showAmcAlert = can("amc:view");
  const showStockOrAmc = showStockAlert || showAmcAlert;
  const showAttentionStrip =
    showOverdueDues || showFollowUps || showComplaints || showStockOrAmc;

  const showRevenueKpi = canAny("sales:view", "billing:view", "summary:view");
  const showCollectionsKpi = canAny("payments:view", "summary:view");
  const showExpensesKpi = canAny("expenses:view", "summary:view");
  const showProfitKpi =
    showRevenueKpi && showCollectionsKpi && showExpensesKpi;
  const showFinancialHero =
    showRevenueKpi || showCollectionsKpi || showExpensesKpi || showProfitKpi;

  const showRevenueTrend =
    showRevenueKpi || showCollectionsKpi || showExpensesKpi;
  const showOpenQuotations = can("quotations:view");
  const showSalesPipeline = can("leads:view") || showOpenQuotations;
  const showIntelligenceRow = showRevenueTrend || showSalesPipeline;

  const showServices = can("services:view");
  const showInventoryCard =
    showStockAlert || showComplaints;
  const showInventoryValuation =
    showStockAlert && can("inventory:view_cost");
  const showOperationsTab = showServices || showInventoryCard;

  const showCategoryMix = showRevenueKpi;
  const showStaffCashInHand = can("payments:view");
  const showAmcRenewals = showAmcAlert;
  const showWarrantyExpiring = can("warranty:view");
  const showFinanceTab =
    showCategoryMix ||
    showStaffCashInHand ||
    showAmcRenewals ||
    showWarrantyExpiring;

  const showStaffLeaderboard = can("staff:view");
  const showTopReferrals = can("referrals:view");
  const showTeamTab = showStaffLeaderboard || showTopReferrals;

  const visibleTabs: DashboardWorkspaceTab[] = [];
  if (showOperationsTab) visibleTabs.push("operations");
  if (showFinanceTab) visibleTabs.push("finance");
  if (showTeamTab) visibleTabs.push("team");

  const hasAnyWidget =
    showAttentionStrip ||
    showFinancialHero ||
    showIntelligenceRow ||
    visibleTabs.length > 0;

  let roleLabel = "Custom Workspace";
  let defaultTab: DashboardWorkspaceTab | null = visibleTabs[0] ?? null;

  if (isAdmin) {
    roleLabel = "Executive";
    defaultTab = "operations";
  } else if (
    showCollectionsKpi &&
    showExpensesKpi &&
    !showServices &&
    !showFollowUps
  ) {
    roleLabel = "Finance & Accounts";
    defaultTab = showFinanceTab ? "finance" : visibleTabs[0] ?? null;
  } else if (
    (showFollowUps || showOpenQuotations || showTopReferrals) &&
    !showServices &&
    !showExpensesKpi
  ) {
    roleLabel = "Sales & CRM";
    defaultTab = showTeamTab ? "team" : visibleTabs[0] ?? null;
  } else if (showServices && !showExpensesKpi) {
    roleLabel = can("services:assign")
      ? "Operations & Dispatch"
      : "Field Operations";
    defaultTab = showOperationsTab ? "operations" : visibleTabs[0] ?? null;
  }

  return {
    roleLabel,
    showOverdueDues,
    showFollowUps,
    showComplaints,
    showStockOrAmc,
    showStockAlert,
    showAmcAlert,
    showAttentionStrip,
    showRevenueKpi,
    showCollectionsKpi,
    showExpensesKpi,
    showProfitKpi,
    showFinancialHero,
    showRevenueTrend,
    showSalesPipeline,
    showOpenQuotations,
    showIntelligenceRow,
    showOperationsTab,
    showFinanceTab,
    showTeamTab,
    showStaffLeaderboard,
    showTopReferrals,
    showCategoryMix,
    showStaffCashInHand,
    showAmcRenewals,
    showWarrantyExpiring,
    showInventoryCard,
    showInventoryValuation,
    visibleTabs,
    defaultTab,
    hasAnyWidget,
  };
}
