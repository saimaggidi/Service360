import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, BarChart3, TrendingUp } from "lucide-react";
import {
  formatInrCurrency,
  type SalesFunnelStage,
  type SalesTrendPoint,
} from "../utils/sales-analytics";

interface SalesFunnelAndTrendProps {
  periodLabel: string;
  trend: SalesTrendPoint[];
  funnel: SalesFunnelStage[];
}

/**
 * Combines the live Invoiced-vs-Collected trend chart with the Quote-to-Cash funnel.
 */
export function SalesFunnelAndTrend({
  periodLabel,
  trend,
  funnel,
}: SalesFunnelAndTrendProps) {
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const hasTrendValues = trend.some((pt) => pt.invoiced > 0 || pt.collected > 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <div>
            <CardTitle className="text-base font-semibold">
              Invoiced vs. Collected Trend
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Daily billed revenue compared to actual cash collected ({periodLabel})
            </p>
          </div>
          <div className="flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setChartType("area")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                chartType === "area"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                chartType === "bar"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Bar
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {!hasTrendValues ? (
            <div className="flex h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-border/70 bg-muted/20 text-center">
              <p className="text-sm font-medium text-foreground">No billed orders in {periodLabel}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Switch the period filter or create a bill/sales order to see live revenue trends.
              </p>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "area" ? (
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="salesInvoicedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="salesCollectedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={18}
                    />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => formatInrCurrency(v, true)}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        formatInrCurrency(value),
                        name === "invoiced" ? "Invoiced" : "Collected",
                      ]}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="invoiced"
                      name="invoiced"
                      stroke="var(--chart-1)"
                      fill="url(#salesInvoicedGrad)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="collected"
                      name="collected"
                      stroke="var(--chart-2)"
                      fill="url(#salesCollectedGrad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={18}
                    />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => formatInrCurrency(v, true)}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        formatInrCurrency(value),
                        name === "invoiced" ? "Invoiced" : "Collected",
                      ]}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="invoiced" name="invoiced" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="collected" name="collected" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-[var(--shadow-elegant)] lg:col-span-5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Quote-to-Cash Funnel</CardTitle>
          <p className="text-xs text-muted-foreground">
            End-to-end conversion from Leads through Cash Collection
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {funnel.map((stage) => (
            <Link
              key={stage.key}
              to={stage.href}
              className="group block rounded-lg border border-border/60 bg-muted/20 p-2.5 transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <span className={cn("h-2 w-2 rounded-full", stage.accentClass)} />
                  <span>{stage.label}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {stage.count}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground">{stage.valueLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full transition-all", stage.accentClass)}
                    style={{
                      width: `${stage.conversionPct <= 0 ? 0 : Math.max(4, stage.conversionPct)}%`,
                    }}
                  />
                </div>
                <span className="w-10 text-right font-mono text-[11px] text-muted-foreground">
                  {stage.conversionPct}%
                </span>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
