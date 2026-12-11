import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Award,
  Copy,
  IndianRupee,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { staffService } from "../services/staff.service";
import {
  formatTargetValue,
  getAttainmentTone,
  getCatalogForStaffType,
  getCurrentIstMonth,
  getPaceTone,
  getPreviousMonth,
  getRecentMonthOptions,
} from "../utils/staff-performance";
import { SetStaffTargetsModal } from "./SetStaffTargetsModal";
import type { StaffOption, StaffType } from "@/types/staff.types";
import type {
  PerformancePeriod,
  StaffProfilePerformanceDto,
} from "@/types/staff-performance.types";

interface StaffProfilePerformanceTabProps {
  staffId: string;
  staffName: string;
  staffType: StaffType;
}

export function StaffProfilePerformanceTab({
  staffId,
  staffName,
  staffType,
}: StaffProfilePerformanceTabProps) {
  const [month, setMonth] = useState<string>(getCurrentIstMonth);
  const [period, setPeriod] = useState<PerformancePeriod>("month");
  const [data, setData] = useState<StaffProfilePerformanceDto | null>(null);
  const [peers, setPeers] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [copying, setCopying] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const monthOptions = getRecentMonthOptions(12);

  const loadPerformance = useCallback(async () => {
    setLoading(true);
    try {
      const [perfRes, peerRes] = await Promise.all([
        staffService.getStaffPerformance(staffId, { month, period }),
        staffService.getOptions({ staffType }),
      ]);
      setData(perfRes);
      setPeers(peerRes);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load staff performance";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [staffId, month, period, staffType]);

  useEffect(() => {
    void loadPerformance();
  }, [loadPerformance]);

  const handleCopyPreviousMonth = async () => {
    const fromMonth = getPreviousMonth(month);
    setCopying(true);
    try {
      const res = await staffService.copyStaffTargets({
        fromMonth,
        toMonth: month,
        staffIds: [staffId],
      });
      if (res.copiedCount === 0) {
        toast.info(`No targets found in ${fromMonth} to copy.`);
      } else {
        toast.success(`Copied ${res.copiedCount} target(s) from ${fromMonth} to ${month}.`);
        await loadPerformance();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to copy targets";
      toast.error(message);
    } finally {
      setCopying(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border bg-card py-14 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading live performance & targets…</span>
      </div>
    );
  }

  const resolvedType = data?.staffType ?? staffType;
  const isField = resolvedType === "Field Agent";
  const activeMetrics = (data?.metrics ?? []).filter((m) => m.isActive || m.targetValue > 0);
  const inactiveMetrics = (data?.metrics ?? []).filter((m) => !m.isActive && m.targetValue === 0);

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-semibold">
            {resolvedType}
          </Badge>
          {data && (
            <span className="text-xs text-muted-foreground">
              {data.periodLabel} · {data.elapsedPct}% of period elapsed
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as PerformancePeriod)}>
            <SelectTrigger className="h-8 w-[135px] text-xs cursor-pointer">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Monthly</SelectItem>
              <SelectItem value="quarter">Quarterly</SelectItem>
              <SelectItem value="fy">Financial Year</SelectItem>
            </SelectContent>
          </Select>

          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="h-8 w-[155px] text-xs cursor-pointer">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {period === "month" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyPreviousMonth}
              disabled={copying}
              className="h-8 cursor-pointer gap-1.5 text-xs"
            >
              {copying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy Last Month
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadPerformance()}
            disabled={loading}
            className="h-8 cursor-pointer gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="h-8 cursor-pointer gap-1.5 text-xs font-semibold"
          >
            <Target className="h-3.5 w-3.5" />
            Set Targets
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Overall Attainment"
          value={`${data?.overallAttainmentPct ?? 0}%`}
          hint={`Pace: ${data?.overallPaceStatus ?? "No Target"}`}
          icon={Award}
          tone={getAttainmentTone(data?.overallAttainmentPct ?? 0)}
        />
        <StatCard
          label="Active KPI Targets"
          value={`${data?.activeTargetsCount ?? 0} / ${data?.catalog.length ?? 7}`}
          hint={`${resolvedType} KPIs`}
          icon={Target}
          tone="primary"
        />
        <StatCard
          label={isField ? "SLA Compliance" : "Quotations Sent"}
          value={
            isField
              ? `${data?.slaPct ?? 100}%`
              : String(
                  data?.metrics.find((m) => m.metricKey === "quotations_sent")?.achievedValue ?? 0,
                )
          }
          hint={isField ? "On-time service completion" : "Non-draft quotes in period"}
          icon={ShieldCheck}
          tone="info"
        />
        <StatCard
          label={isField ? "Service Collections" : "Sales Revenue"}
          value={`₹${(data?.totalRevenue ?? 0).toLocaleString("en-IN")}`}
          hint={data?.periodLabel ?? ""}
          icon={IndianRupee}
          tone="success"
        />
      </div>

      {/* Role-Specific Target Progress */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="text-sm font-semibold">
                {isField ? "Field Agent KPI Targets" : "Office & Sales KPI Targets"}
              </h3>
              <p className="text-xs text-muted-foreground">
                Live achievements aggregated automatically from ERP transactions for {data?.periodLabel}.
              </p>
            </div>
            {data && (
              <StatusBadge tone={getPaceTone(data.overallPaceStatus)}>
                {data.overallPaceStatus}
              </StatusBadge>
            )}
          </div>

          {activeMetrics.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
              <TrendingUp className="mb-2 h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm font-semibold">No targets configured for {data?.periodLabel}</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Set monthly {resolvedType} targets or copy last month&apos;s targets to track attainment and pace.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setModalOpen(true)}
                className="mt-4 cursor-pointer gap-1.5"
              >
                <Target className="h-3.5 w-3.5" />
                Set Monthly Targets
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {activeMetrics.map((m) => (
                <div key={m.metricKey} className="space-y-1.5 rounded-lg border border-border/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">{m.metricLabel}</span>
                      {m.weightage > 0 && (
                        <Badge variant="outline" className="text-[10px] font-medium">
                          Weight {m.weightage}%
                        </Badge>
                      )}
                      <StatusBadge tone={getPaceTone(m.paceStatus)}>{m.paceStatus}</StatusBadge>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setModalOpen(true)}
                        className="h-6 w-6 cursor-pointer rounded-md border text-muted-foreground hover:text-primary"
                        title={`Edit ${m.metricLabel}`}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      <span className="font-bold text-foreground">
                        {formatTargetValue(m.achievedValue, m.unit)}
                      </span>{" "}
                      / {formatTargetValue(m.targetValue, m.unit)}
                      <span className="ml-2 rounded-md bg-primary/10 px-1.5 py-0.5 font-bold text-primary">
                        {m.attainmentPct}%
                      </span>
                    </span>
                  </div>
                  <Progress value={Math.min(m.attainmentPct, 100)} className="h-2" />
                  <p className="text-[11px] text-muted-foreground">{m.description}</p>
                </div>
              ))}
            </div>
          )}

          {inactiveMetrics.length > 0 && (
            <div className="mt-4 rounded-lg bg-muted/25 p-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Other Tracked {resolvedType} Activity (No Target Assigned)
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {inactiveMetrics.map((m) => (
                  <div
                    key={m.metricKey}
                    className="flex items-center justify-between rounded-md border bg-background px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate text-muted-foreground">{m.metricLabel}</span>
                    <span className="ml-2 font-bold tabular-nums">
                      {formatTargetValue(m.achievedValue, m.unit)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Historical Trend & Monthly Activity Breakdown */}
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4">
            <h3 className="mb-1 text-sm font-semibold">6-Month Target vs Achieved (%)</h3>
            <p className="mb-3 text-xs text-muted-foreground">
              Weighted attainment rate over the past 6 months
            </p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.trend ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} unit="%" />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="targetPct"
                    name="Target (100%)"
                    fill="var(--color-muted-foreground)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="achievedPct"
                    name="Achieved (%)"
                    fill="var(--color-primary)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4">
            <h3 className="mb-1 text-sm font-semibold">Monthly Activity Breakdown</h3>
            <p className="mb-3 text-xs text-muted-foreground">
              Live {isField ? "service, warranty, AMC & installation" : "sales & quotation"} log
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="py-2">Month</th>
                    {isField ? (
                      <>
                        <th className="py-2 text-center">Paid</th>
                        <th className="py-2 text-center">Warranty</th>
                        <th className="py-2 text-center">AMC</th>
                        <th className="py-2 text-center">Install</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2 text-center">Orders</th>
                        <th className="py-2 text-center">Quotes</th>
                      </>
                    )}
                    <th className="py-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.monthlyBreakdown ?? []).map((row) => (
                    <tr key={row.month} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="py-2.5 font-semibold">{row.label}</td>
                      {isField ? (
                        <>
                          <td className="py-2.5 text-center tabular-nums">{row.paidServices}</td>
                          <td className="py-2.5 text-center tabular-nums text-warning">
                            {row.warrantyServices}
                          </td>
                          <td className="py-2.5 text-center tabular-nums text-primary">
                            {row.amcVisits}
                          </td>
                          <td className="py-2.5 text-center tabular-nums">{row.installations}</td>
                        </>
                      ) : (
                        <>
                          <td className="py-2.5 text-center tabular-nums">{row.salesOrders}</td>
                          <td className="py-2.5 text-center tabular-nums text-primary">
                            {row.quotations}
                          </td>
                        </>
                      )}
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        ₹{row.revenue.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <SetStaffTargetsModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        staffId={staffId}
        staffName={staffName}
        staffType={resolvedType}
        initialMonth={month}
        catalog={data?.catalog ?? getCatalogForStaffType(resolvedType)}
        existingMetrics={data?.metrics}
        peers={peers}
        onSaved={() => void loadPerformance()}
      />
    </div>
  );
}
