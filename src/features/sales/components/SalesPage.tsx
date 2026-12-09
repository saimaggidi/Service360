import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDisplayDate } from "@/lib/date-utils";
import type { SalesAnalyticsDto } from "@/types/sales.types";
import { AlertTriangle, Loader2 } from "lucide-react";
import { salesService } from "../services/sales.service";
import { SalesActionCenter } from "./SalesActionCenter";
import { SalesCommandHeader } from "./SalesCommandHeader";
import { SalesFunnelAndTrend } from "./SalesFunnelAndTrend";
import { SalesKpiStrip } from "./SalesKpiStrip";
import { SalesPerformanceGrid } from "./SalesPerformanceGrid";
import {
  formatInrCurrency,
  resolveSalesPeriodBounds,
  type SalesFunnelStage,
  type SalesPeriodPreset,
  type SalesTrendPoint,
} from "../utils/sales-analytics";

/**
 * Sales Command Center: live Quote-to-Cash intelligence powered by GET /api/sales-orders/analytics.
 */
export function SalesPage() {
  const [preset, setPreset] = useState<SalesPeriodPreset>("30d");
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<SalesAnalyticsDto | null>(null);

  const bounds = useMemo(() => resolveSalesPeriodBounds(preset), [preset]);

  const loadAnalytics = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await salesService.getAnalytics(
          { fromDate: bounds.fromSec, toDate: bounds.toSec },
          { signal },
        );
        if (!signal.aborted) {
          setAnalytics(res);
        }
      } catch (err: unknown) {
        if (!signal.aborted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load live sales analytics from the server.",
          );
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [bounds.fromSec, bounds.toSec],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadAnalytics(controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadAnalytics, refreshTick]);

  const trendPoints = useMemo<SalesTrendPoint[]>(() => {
    if (!analytics) return [];
    return analytics.trend.map((pt) => ({
      date: pt.date,
      label: formatDisplayDate(pt.date).replace(/,\s*\d{4}$/, ""),
      invoiced: pt.invoiced,
      collected: pt.collected,
      orders: pt.orders,
    }));
  }, [analytics]);

  const funnelStages = useMemo<SalesFunnelStage[]>(() => {
    if (!analytics) return [];
    const f = analytics.funnel;
    const safePct = (num: number, den: number) =>
      den > 0 ? Math.min(100, Math.round((num / den) * 100)) : 0;

    return [
      {
        key: "leads",
        label: "Active Leads",
        count: f.leadsCount,
        valueLabel: `${f.quotationSharedLeads} quoted`,
        conversionPct: 100,
        href: "/leads",
        accentClass: "bg-sky-500",
      },
      {
        key: "quotations",
        label: "Quotations Issued",
        count: f.quotationsCount,
        valueLabel: formatInrCurrency(f.quotedValue, true),
        conversionPct: f.leadsCount > 0 ? safePct(f.quotationsCount, f.leadsCount) : 100,
        href: "/quotations",
        accentClass: "bg-indigo-500",
      },
      {
        key: "accepted",
        label: "Accepted Quotes",
        count: f.acceptedQuotesCount,
        valueLabel: formatInrCurrency(f.acceptedValue, true),
        conversionPct: safePct(f.acceptedValue || f.acceptedQuotesCount, f.quotedValue || f.quotationsCount),
        href: "/quotations",
        accentClass: "bg-violet-500",
      },
      {
        key: "orders",
        label: "Billed / Orders",
        count: f.ordersCount,
        valueLabel: formatInrCurrency(f.invoicedValue, true),
        conversionPct: safePct(f.ordersCount, f.quotationsCount || f.ordersCount),
        href: "/billing",
        accentClass: "bg-amber-500",
      },
      {
        key: "collected",
        label: "Cash Collected",
        count: f.collectedOrdersCount,
        valueLabel: formatInrCurrency(f.collectedValue, true),
        conversionPct: safePct(f.collectedValue, f.invoicedValue),
        href: "/payments",
        accentClass: "bg-emerald-500",
      },
    ];
  }, [analytics]);

  return (
    <AppShell
      title="Sales Command Center"
      subtitle="Live Quote-to-Cash revenue, conversion funnel & action queue"
    >
      <div className="space-y-4">
        <SalesCommandHeader
          preset={preset}
          onPresetChange={setPreset}
          onRefresh={() => setRefreshTick((n) => n + 1)}
          isRefreshing={loading}
        />

        {loadError && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{loadError}</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRefreshTick((n) => n + 1)}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {loading && !analytics ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border/70 bg-card py-16 text-muted-foreground">
            <Loader2 className="mb-2 h-6 w-6 animate-spin text-primary" />
            <span className="text-xs">Loading live Quote-to-Cash analytics…</span>
          </div>
        ) : analytics ? (
          <>
            <SalesKpiStrip
              periodLabel={bounds.label}
              kpis={analytics.kpis}
              openReceivablesCount={analytics.actionItems.unpaidInvoices.length}
            />

            <SalesFunnelAndTrend
              periodLabel={bounds.label}
              trend={trendPoints}
              funnel={funnelStages}
            />

            <SalesActionCenter
              pendingQuotations={analytics.actionItems.pendingQuotations}
              unpaidInvoices={analytics.actionItems.unpaidInvoices}
            />

            <SalesPerformanceGrid
              periodLabel={bounds.label}
              topProducts={analytics.topProducts}
              topExecutives={analytics.topExecutives}
              topCustomers={analytics.topCustomers}
              statusBreakdown={analytics.statusBreakdown}
            />
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
