import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Award,
  Clock,
  Download,
  Loader2,
  RefreshCw,
  Search,
  Target,
  TrendingUp,
  Users,
  Wrench,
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
import { AppShell } from "@/components/app-shell";
import {
  DataTable,
  StatCard,
  StatusBadge,
  type Column,
} from "@/components/data-primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { staffService } from "../services/staff.service";
import {
  formatTargetValue,
  getAttainmentTone,
  getCatalogForStaffType,
  getCurrentIstMonth,
  getPaceTone,
  getRecentMonthOptions,
} from "../utils/staff-performance";
import { SetStaffTargetsModal } from "./SetStaffTargetsModal";
import type { StaffOption, StaffType } from "@/types/staff.types";
import type {
  PerformancePeriod,
  TeamPerformanceMemberDto,
  TeamPerformanceResponseDto,
} from "@/types/staff-performance.types";

type StaffTypeFilter = "all" | StaffType;

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function StaffPerformancePage() {
  const router = useRouter();
  const [month, setMonth] = useState<string>(getCurrentIstMonth);
  const [period, setPeriod] = useState<PerformancePeriod>("month");
  const [staffTypeFilter, setStaffTypeFilter] = useState<StaffTypeFilter>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [data, setData] = useState<TeamPerformanceResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [modalStaff, setModalStaff] = useState<TeamPerformanceMemberDto | null>(null);
  const [bulkType, setBulkType] = useState<StaffType>("Field Agent");

  const monthOptions = getRecentMonthOptions(12);

  const loadPerformance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await staffService.getTeamPerformance({
        month,
        period,
        staffType: staffTypeFilter === "all" ? undefined : staffTypeFilter,
        search: debouncedSearch.trim() || undefined,
      });
      setData(res);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load team performance";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [month, period, staffTypeFilter, debouncedSearch]);

  useEffect(() => {
    void loadPerformance();
  }, [loadPerformance]);

  const members = useMemo(() => data?.members ?? [], [data]);

  const peerOptions = useMemo<StaffOption[]>(
    () =>
      members.map((m) => ({
        id: m.staffMemberId,
        code: m.code,
        name: m.name,
        phone: m.phone,
        staffType: m.staffType,
        role: m.roleName ? { id: "", name: m.roleName } : null,
      })),
    [members],
  );

  const tableRows = useMemo(
    () => members.map((m) => ({ ...m, id: m.staffMemberId })),
    [members],
  );

  const openSingleTargetModal = (member: TeamPerformanceMemberDto) => {
    setModalStaff(member);
    setBulkType(member.staffType);
    setTargetModalOpen(true);
  };

  const openBulkTargetModal = (type: StaffType) => {
    setModalStaff(null);
    setBulkType(type);
    setTargetModalOpen(true);
  };

  const handleExportCsv = () => {
    if (members.length === 0) {
      toast.info("No performance rows to export.");
      return;
    }
    const headers = [
      "Code",
      "Name",
      "Staff Type",
      "Role",
      "Primary KPI",
      "Target",
      "Achieved",
      "Attainment %",
      "Pace",
      "SLA %",
      "Revenue (INR)",
    ];
    const escapeCell = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const lines = [
      headers.map(escapeCell).join(","),
      ...members.map((m) =>
        [
          m.code,
          m.name,
          m.staffType,
          m.roleName,
          m.primaryMetricLabel,
          m.primaryTarget,
          m.primaryAchieved,
          m.overallAttainmentPct,
          m.paceStatus,
          m.slaPct,
          m.revenue,
        ]
          .map(escapeCell)
          .join(","),
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `staff-performance-${month}-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported staff performance CSV.");
  };

  const columns: Column<TeamPerformanceMemberDto>[] = [
    {
      key: "name",
      header: "Staff Member",
      sortable: true,
      cell: (m) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
              {initials(m.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-medium">{m.name}</div>
            <div className="text-xs text-muted-foreground">
              {m.code} · {m.roleName}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "staffType",
      header: "Type",
      cell: (m) => (
        <Badge variant="outline" className="whitespace-nowrap text-[11px] font-medium">
          {m.staffType}
        </Badge>
      ),
    },
    {
      key: "primaryMetric",
      header: "Primary Target",
      cell: (m) => (
        <div className="text-xs">
          <div className="font-medium text-foreground">{m.primaryMetricLabel}</div>
          <div className="text-muted-foreground tabular-nums">
            Target: {formatTargetValue(m.primaryTarget, m.primaryUnit)}
          </div>
        </div>
      ),
    },
    {
      key: "overallAttainmentPct",
      header: "Attainment",
      sortable: true,
      cell: (m) => (
        <div className="min-w-[155px]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold tabular-nums">
              {formatTargetValue(m.primaryAchieved, m.primaryUnit)}
            </span>
            <span className="font-bold text-primary tabular-nums">
              {m.overallAttainmentPct}%
            </span>
          </div>
          <Progress value={Math.min(m.overallAttainmentPct, 100)} className="mt-1.5 h-1.5" />
        </div>
      ),
    },
    {
      key: "paceStatus",
      header: "Pace",
      cell: (m) => <StatusBadge tone={getPaceTone(m.paceStatus)}>{m.paceStatus}</StatusBadge>,
    },
    {
      key: "slaPct",
      header: "SLA",
      align: "right",
      cell: (m) => (
        <StatusBadge tone={getAttainmentTone(m.slaPct)}>{m.slaPct}%</StatusBadge>
      ),
    },
    {
      key: "revenue",
      header: "Revenue / Coll.",
      align: "right",
      sortable: true,
      cell: (m) =>
        m.revenue > 0 ? (
          <span className="font-semibold tabular-nums">
            ₹{m.revenue.toLocaleString("en-IN")}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (m) => (
        <div className="flex justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              openSingleTargetModal(m);
            }}
            className="h-7 cursor-pointer text-xs"
          >
            Set Target
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              void router.navigate({
                to: "/staff-list/$staffId",
                params: { staffId: m.staffMemberId },
              });
            }}
            className="h-7 cursor-pointer text-xs"
          >
            Profile
          </Button>
        </div>
      ),
    },
  ];

  const activeCatalog = useMemo(() => {
    const targetType = modalStaff?.staffType ?? bulkType;
    if (!data) return getCatalogForStaffType(targetType);
    return targetType === "Office / Sales Staff"
      ? data.catalogs.officeSales
      : data.catalogs.fieldAgent;
  }, [data, modalStaff, bulkType]);

  return (
    <AppShell
      title="Staff Performance & Targets"
      subtitle="Role-specific targets & live achievements for Field Agents and Office / Sales Staff"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as PerformancePeriod)}>
            <SelectTrigger className="h-9 w-[135px] cursor-pointer text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Monthly</SelectItem>
              <SelectItem value="quarter">Quarterly</SelectItem>
              <SelectItem value="fy">Financial Year</SelectItem>
            </SelectContent>
          </Select>

          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="h-9 w-[155px] cursor-pointer text-xs">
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openBulkTargetModal("Field Agent")}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <Target className="h-3.5 w-3.5 text-primary" />
            Set Field Targets
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openBulkTargetModal("Office / Sales Staff")}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <Target className="h-3.5 w-3.5 text-primary" />
            Set Sales Targets
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* KPI Overview Strip */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Team Target Attainment"
            value={`${data?.kpis.overallAttainmentPct ?? 0}%`}
            hint={`${data?.periodLabel ?? ""} · ${data?.elapsedPct ?? 0}% elapsed`}
            icon={Target}
            tone={getAttainmentTone(data?.kpis.overallAttainmentPct ?? 0)}
          />
          <StatCard
            label="Field Operations Output"
            value={`${data?.kpis.fieldCallsCompleted ?? 0} calls`}
            hint={`${data?.kpis.fieldInstallations ?? 0} installs · Avg SLA ${data?.kpis.avgSlaPct ?? 100}%`}
            icon={Wrench}
            tone="primary"
          />
          <StatCard
            label="Sales & Desk Revenue"
            value={`₹${(data?.kpis.salesRevenue ?? 0).toLocaleString("en-IN")}`}
            hint={`${data?.kpis.quotationsSent ?? 0} quotes · ${data?.kpis.officeSalesCount ?? 0} sales staff`}
            icon={TrendingUp}
            tone="success"
          />
          <StatCard
            label="Top Performer"
            value={data?.kpis.topPerformerName ?? "—"}
            hint={
              data?.kpis.topPerformerName
                ? `${data.kpis.topPerformerPct}% target attainment`
                : "No targets assigned yet"
            }
            icon={Award}
            tone="warning"
          />
        </div>

        {/* Filter & Search Bar */}
        <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-xs shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, role…"
                className="h-10 rounded-full border-border/70 pl-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 justify-end">
              {(
                [
                  { key: "all", label: "All Staff" },
                  { key: "Field Agent", label: `Field Agents (${data?.kpis.fieldAgentCount ?? 0})` },
                  {
                    key: "Office / Sales Staff",
                    label: `Office / Sales Staff (${data?.kpis.officeSalesCount ?? 0})`,
                  },
                ] as Array<{ key: StaffTypeFilter; label: string }>
              ).map((opt) => (
                <Button
                  key={opt.key}
                  type="button"
                  size="sm"
                  variant={staffTypeFilter === opt.key ? "default" : "outline"}
                  onClick={() => setStaffTypeFilter(opt.key)}
                  className="h-8 cursor-pointer text-xs"
                >
                  {opt.label}
                </Button>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void loadPerformance()}
                disabled={loading}
                className="h-8 w-8 cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </div>

        {loading && !data ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border bg-card py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading live staff performance…</span>
          </div>
        ) : (
          <Tabs defaultValue="leaders" className="mt-2">
            <TabsList>
              <TabsTrigger value="leaders" className="cursor-pointer">
                Leaderboard & Scorecards
              </TabsTrigger>
              <TabsTrigger value="matrix" className="cursor-pointer">
                Target vs Achieved Matrix
              </TabsTrigger>
              <TabsTrigger value="trends" className="cursor-pointer">
                Monthly & Quarterly Trends
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Leaderboard */}
            <TabsContent value="leaders" className="mt-4">
              {members.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-sm text-muted-foreground">
                    No active staff members match the current filter.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {members.map((m, i) => {
                    const isField = m.staffType === "Field Agent";
                    return (
                      <Card
                        key={m.staffMemberId}
                        className="cursor-pointer border-border/70 shadow-[var(--shadow-elegant)] transition-all hover:border-primary/50 hover:shadow-md"
                        onClick={() =>
                          void router.navigate({
                            to: "/staff-list/$staffId",
                            params: { staffId: m.staffMemberId },
                          })
                        }
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="relative">
                              <Avatar className="h-11 w-11">
                                <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                                  {initials(m.name)}
                                </AvatarFallback>
                              </Avatar>
                              {i < 3 && m.overallAttainmentPct > 0 && (
                                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                                  {i + 1}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <div className="truncate font-semibold">{m.name}</div>
                                <StatusBadge tone={getPaceTone(m.paceStatus)}>
                                  {m.overallAttainmentPct}% · {m.paceStatus}
                                </StatusBadge>
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <span>{m.code}</span>
                                <span>·</span>
                                <span className="truncate">{m.roleName}</span>
                              </div>
                              <Badge variant="secondary" className="mt-1.5 text-[10px] font-medium">
                                {m.staffType}
                              </Badge>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-md border bg-muted/30 p-2">
                              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                Target
                              </div>
                              <div className="mt-0.5 truncate text-xs font-semibold tabular-nums">
                                {m.primaryTarget > 0
                                  ? formatTargetValue(m.primaryTarget, m.primaryUnit)
                                  : "Not set"}
                              </div>
                            </div>
                            <div className="rounded-md border bg-muted/30 p-2">
                              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                Achieved
                              </div>
                              <div className="mt-0.5 truncate text-xs font-semibold tabular-nums">
                                {formatTargetValue(m.primaryAchieved, m.primaryUnit)}
                              </div>
                            </div>
                            <div className="rounded-md border bg-muted/30 p-2">
                              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                {isField ? "SLA" : m.secondaryMetricLabel}
                              </div>
                              <div className="mt-0.5 truncate text-xs font-semibold tabular-nums">
                                {isField ? `${m.slaPct}%` : m.secondaryValue}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="flex-1 cursor-pointer text-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                void router.navigate({
                                  to: "/staff-list/$staffId",
                                  params: { staffId: m.staffMemberId },
                                });
                              }}
                            >
                              <Users className="mr-1.5 h-3.5 w-3.5" />
                              View Profile
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="flex-1 cursor-pointer text-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                openSingleTargetModal(m);
                              }}
                            >
                              <Target className="mr-1.5 h-3.5 w-3.5" />
                              Set Target
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* Tab 2: Target vs Achieved Matrix */}
            <TabsContent value="matrix" className="mt-4">
              <DataTable
                columns={columns}
                rows={tableRows}
                empty="No staff performance records found"
                hideCheckbox={true}
              />
            </TabsContent>

            {/* Tab 3: Monthly & Quarterly Trends */}
            <TabsContent value="trends" className="mt-4 space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="border-b bg-muted/20 pb-3">
                  <CardTitle className="text-base font-bold">
                    6-Month Team Attainment & SLA Trend
                  </CardTitle>
                  <CardDescription>
                    Live monthly target attainment rate vs SLA compliance across selected staff
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data?.trend ?? []}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="hsl(var(--border))"
                          vertical={false}
                        />
                        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} fontSize={12} unit="%" />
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
                          name="Team Attainment (%)"
                          fill="var(--color-primary)"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="slaPct"
                          name="SLA Compliance (%)"
                          fill="#10b981"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="border-b bg-muted/20 pb-3">
                  <CardTitle className="text-base font-bold">
                    Month-Wise Attainment & SLA Log
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <th className="px-4 py-3">Month</th>
                          <th className="px-4 py-3 text-right">Primary Target</th>
                          <th className="px-4 py-3 text-right">Primary Achieved</th>
                          <th className="px-4 py-3 text-center">Attainment Rate</th>
                          <th className="px-4 py-3 text-center">SLA Compliance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...(data?.trend ?? [])].reverse().map((row) => (
                          <tr key={row.month} className="border-b last:border-0 hover:bg-muted/15">
                            <td className="px-4 py-3 font-semibold">{row.label}</td>
                            <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                              {row.primaryTarget.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-bold">
                              {row.primaryAchieved.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3">
                              <div className="mx-auto max-w-[180px]">
                                <div className="mb-1 flex justify-between text-xs font-semibold">
                                  <span>{row.achievedPct}%</span>
                                </div>
                                <Progress value={Math.min(row.achievedPct, 100)} className="h-1.5" />
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <StatusBadge tone={getAttainmentTone(row.slaPct)}>
                                {row.slaPct}%
                              </StatusBadge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>

      <SetStaffTargetsModal
        open={targetModalOpen}
        onOpenChange={setTargetModalOpen}
        staffId={modalStaff?.staffMemberId}
        staffName={modalStaff?.name}
        staffType={modalStaff?.staffType ?? bulkType}
        initialMonth={month}
        catalog={activeCatalog}
        existingMetrics={modalStaff?.metrics}
        peers={peerOptions}
        onSaved={() => void loadPerformance()}
      />
    </AppShell>
  );
}
