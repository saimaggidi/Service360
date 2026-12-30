import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Loader2,
  Plus,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getActiveUser,
  hasPermission,
  isAdministrator,
} from "@/lib/permissions";
import type { DashboardPeriod } from "@/types/dashboard.types";
import { useDashboard } from "../hooks/useDashboard";
import {
  resolvePermittedDashboardView,
  type DashboardWorkspaceTab,
} from "../utils/dashboard-registry";
import {
  AttentionStrip,
  FinanceContractsTabPanel,
  FinancialHeroRow,
  OperationsTabPanel,
  RevenueAndFunnelRow,
  TeamReferralsTabPanel,
} from "./DashboardWidgets";

const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: "today", label: "Today" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_fy", label: "This FY" },
  { value: "all", label: "All Time" },
];

type WorkspaceTab = "operations" | "finance" | "team";

function getTimeGreeting(): string {
  const istHour = new Date(Date.now() + 19800 * 1000).getUTCHours();
  if (istHour < 12) return "Good morning";
  if (istHour < 17) return "Good afternoon";
  return "Good evening";
}

function getInitialWorkspaceTab(): WorkspaceTab {
  if (typeof window === "undefined") return "operations";
  const saved = localStorage.getItem("service360_dashboard_tab");
  if (saved === "operations" || saved === "finance" || saved === "team") {
    return saved;
  }
  return "operations";
}

export function DashboardPage() {
  const {
    period,
    setPeriod,
    revenueWindow,
    setRevenueWindow,
    data,
    loading,
    error,
    refresh,
  } = useDashboard();

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(
    getInitialWorkspaceTab,
  );

  const activeUser = getActiveUser();
  const firstName = activeUser?.name?.split(" ")[0] || "Team";
  const adminMode = isAdministrator();

  const view = useMemo(
    () =>
      resolvePermittedDashboardView(
        adminMode,
        new Set(activeUser?.permissions ?? []),
      ),
    [adminMode, activeUser?.permissions],
  );

  const effectiveTab: DashboardWorkspaceTab | null =
    view.visibleTabs.includes(workspaceTab)
      ? workspaceTab
      : view.defaultTab;

  const handleTabChange = (next: string) => {
    const val = next as WorkspaceTab;
    setWorkspaceTab(val);
    try {
      localStorage.setItem("service360_dashboard_tab", val);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        {/* ZONE 1: Calm Executive Greeting + Period Selector + Quick Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                {getTimeGreeting()}, {firstName}
              </h2>
              <Badge
                variant="outline"
                className="text-[10px] font-medium bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
              >
                {view.roleLabel}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Here is your business health &amp; action queue for{" "}
              <span className="font-medium text-foreground">
                {data?.periodLabel || "this period"}
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Select
              value={period}
              onValueChange={(v) => setPeriod(v as DashboardPeriod)}
            >
              <SelectTrigger className="h-8 w-[126px] text-xs bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIOD_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasPermission("leads:create") && (
              <Link to="/leads">
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1 cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Lead
                </Button>
              </Link>
            )}
            {hasPermission("billing:create") && (
              <Link to="/billing/new">
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1 cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Invoice
                </Button>
              </Link>
            )}
            {hasPermission("services:create") && (
              <Link to="/services/new">
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1 cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Service Call
                </Button>
              </Link>
            )}
            {hasPermission("quotations:create") && (
              <Link to="/quotations/new">
                <Button size="sm" className="h-8 text-xs gap-1 cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Quotation
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Loading / Error states */}
        {loading && !data ? (
          <Card className="border-border/70">
            <CardContent className="py-20 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading executive dashboard...
            </CardContent>
          </Card>
        ) : error && !data ? (
          <Card className="border-destructive/30">
            <CardContent className="py-12 text-center space-y-3">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" size="sm" onClick={refresh}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : data ? (
          !view.hasAnyWidget ? (
            <Card className="border-border/70">
              <CardContent className="py-16 text-center space-y-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Welcome to Vyavastha ERP
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Your account has Dashboard access enabled, but no module widgets are assigned to your role yet. Ask an Administrator to enable module permissions in Users &amp; Roles.
                </p>
              </CardContent>
            </Card>
          ) : (
          <>
            {/* ZONE 2: Needs Attention Action Strip (TOP priority) */}
            {view.showAttentionStrip && <AttentionStrip data={data} view={view} />}

            {/* ZONE 3: Permission-Scoped Financial Hero KPIs */}
            {view.showFinancialHero && <FinancialHeroRow data={data} view={view} />}

            {/* ZONE 4: Revenue Trend + Lead/Sales Pipeline */}
            {view.showIntelligenceRow && (
              <RevenueAndFunnelRow
                data={data}
                revenueWindow={revenueWindow}
                onRevenueWindowChange={setRevenueWindow}
                view={view}
              />
            )}

            {/* ZONE 5: Permission-Scoped Workspace Tabs */}
            {effectiveTab && view.visibleTabs.length > 0 && (
            <Tabs
              value={effectiveTab}
              onValueChange={handleTabChange}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TabsList className="bg-muted/50 p-1">
                  {view.showOperationsTab && (
                  <TabsTrigger
                    value="operations"
                    className="gap-1.5 text-xs data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-200 dark:data-[state=active]:bg-blue-500/15 dark:data-[state=active]:text-blue-300"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Operations
                  </TabsTrigger>
                  )}
                  {view.showFinanceTab && (
                  <TabsTrigger
                    value="finance"
                    className="gap-1.5 text-xs data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-200 dark:data-[state=active]:bg-blue-500/15 dark:data-[state=active]:text-blue-300"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Finance &amp; Contracts
                  </TabsTrigger>
                  )}
                  {view.showTeamTab && (
                  <TabsTrigger
                    value="team"
                    className="gap-1.5 text-xs data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-200 dark:data-[state=active]:bg-blue-500/15 dark:data-[state=active]:text-blue-300"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Team &amp; Referrals
                  </TabsTrigger>
                  )}
                </TabsList>
                {hasPermission("summary:view") && (
                  <Link
                    to="/summary"
                    className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    Full Business Summary
                  </Link>
                )}
              </div>

              {view.showOperationsTab && (
              <TabsContent value="operations" className="mt-0">
                <OperationsTabPanel data={data} />
              </TabsContent>
              )}

              {view.showFinanceTab && (
              <TabsContent value="finance" className="mt-0">
                <FinanceContractsTabPanel data={data} />
              </TabsContent>
              )}

              {view.showTeamTab && (
              <TabsContent value="team" className="mt-0">
                <TeamReferralsTabPanel data={data} />
              </TabsContent>
              )}
            </Tabs>
            )}
          </>
          )
        ) : null}
      </div>
    </AppShell>
  );
}
