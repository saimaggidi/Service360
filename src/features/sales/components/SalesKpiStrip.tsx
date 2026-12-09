import { StatCard } from "@/components/data-primitives";
import type { SalesAnalyticsKpisDto } from "@/types/sales.types";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  IndianRupee,
  TrendingUp,
} from "lucide-react";
import { formatInrCurrency } from "../utils/sales-analytics";

interface SalesKpiStripProps {
  periodLabel: string;
  kpis: SalesAnalyticsKpisDto;
  openReceivablesCount: number;
}

/**
 * Five-card live executive KPI strip powered by GET /api/sales-orders/analytics.
 */
export function SalesKpiStrip({
  periodLabel,
  kpis,
  openReceivablesCount,
}: SalesKpiStripProps) {
  const deltaSign = kpis.invoicedDeltaPct > 0 ? "+" : "";
  const netHint =
    kpis.returnsTotal > 0
      ? `${kpis.periodOrders} orders · Returns ${formatInrCurrency(kpis.returnsTotal, true)}`
      : `${kpis.periodOrders} orders · ${deltaSign}${kpis.invoicedDeltaPct}% vs prev ${periodLabel}`;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <StatCard
        label="Net Sales Revenue"
        value={formatInrCurrency(kpis.netRevenue, true)}
        hint={netHint}
        icon={IndianRupee}
        tone="primary"
      />
      <StatCard
        label="Cash Collected"
        value={formatInrCurrency(kpis.periodCollected, true)}
        hint={`${kpis.collectionRatePct}% recovery rate`}
        icon={CheckCircle2}
        tone="success"
      />
      <StatCard
        label="Quote Pipeline"
        value={formatInrCurrency(kpis.totalQuotedValue, true)}
        hint={`${kpis.quoteAcceptancePct}% accepted · ${kpis.totalQuotesCount} quotes`}
        icon={FileText}
        tone="info"
      />
      <StatCard
        label="Outstanding Due"
        value={formatInrCurrency(kpis.overallOutstanding, true)}
        hint={`${openReceivablesCount} top open receivables`}
        icon={AlertCircle}
        tone={kpis.overallOutstanding > 0 ? "warning" : "success"}
      />
      <StatCard
        label="Avg. Order Value"
        value={formatInrCurrency(kpis.avgOrderValue)}
        hint={`${kpis.completedOrders} settled · ${periodLabel}`}
        icon={TrendingUp}
        tone="info"
      />
    </div>
  );
}
