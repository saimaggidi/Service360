import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Boxes,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Users,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTimeParts } from "@/lib/date-utils";
import {
  staffSparesService,
  type FieldStaffSpareDashboard,
} from "@/features/staff/services/staff-spares.service";

function getTodayIso(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60_000);
  return ist.toISOString().slice(0, 10);
}

export function StaffSparePartsDashboardPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [stockFilter, setStockFilter] = useState<"all" | "with_stock" | "zero_stock">("all");
  const [date, setDate] = useState<string>(() => getTodayIso());
  const [sortBy, setSortBy] = useState<"holding" | "used" | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<FieldStaffSpareDashboard>({
    date: getTodayIso(),
    summary: {
      totalFieldStaff: 0,
      activeFieldStaff: 0,
      totalHeldQty: 0,
      issuedToday: 0,
      returnedToday: 0,
      usedToday: 0,
    },
    items: [],
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await staffSparesService.getDashboard({
        search: search.trim() || undefined,
        status,
        stockFilter,
        date,
      });
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load dashboard";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [search, status, stockFilter, date]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const toggleSort = (key: "holding" | "used") => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(key);
      setSortOrder("desc");
    }
  };

  const sortedItems = useMemo(() => {
    if (!sortBy) return data.items;
    return [...data.items].sort((a, b) => {
      const av = sortBy === "holding" ? a.totalHeldQty : a.usedToday;
      const bv = sortBy === "holding" ? b.totalHeldQty : b.usedToday;
      return sortOrder === "desc" ? bv - av : av - bv;
    });
  }, [data.items, sortBy, sortOrder]);

  return (
    <AppShell
      title="Staff Spare Parts Handling"
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard
            label="Field Staff"
            value={String(data.summary.totalFieldStaff)}
            icon={Users}
            tone="primary"
          />
          <StatCard
            label="Total Holding"
            value={String(data.summary.totalHeldQty)}
            icon={Boxes}
            tone="info"
          />
          <StatCard
            label="Taken"
            value={String(data.summary.issuedToday)}
            icon={ArrowUpRight}
            tone="success"
          />
          <StatCard
            label="Used"
            value={String(data.summary.usedToday)}
            icon={Wrench}
            tone="muted"
          />
          <StatCard
            label="Returned"
            value={String(data.summary.returnedToday)}
            icon={ArrowDownLeft}
            tone="warning"
          />
        </div>

        <Card className="border-border/70">
          <CardContent className="p-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search field staff by name, code, phone..."
                className="pl-8 h-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as "all" | "active" | "inactive")}
              >
                <SelectTrigger className="h-9 w-[130px] text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={stockFilter}
                onValueChange={(v) => setStockFilter(v as "all" | "with_stock" | "zero_stock")}
              >
                <SelectTrigger className="h-9 w-[140px] text-xs">
                  <SelectValue placeholder="Stock" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Stock</SelectItem>
                  <SelectItem value="with_stock">With Stock</SelectItem>
                  <SelectItem value="zero_stock">Zero Stock</SelectItem>
                </SelectContent>
              </Select>

              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 w-[150px] text-xs"
              />
            </div>
          </CardContent>
        </Card>

        {error && (
          <div className="flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-xs text-destructive">
            <span>{error}</span>
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => void loadDashboard()}>
              Retry
            </Button>
          </div>
        )}

        <Card className="border-border/70 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Loading field staff spare parts...</span>
            </div>
          ) : data.items.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground space-y-1">
              <Package className="h-7 w-7 mx-auto opacity-40" />
              <div className="font-semibold text-foreground">No field staff found</div>
              <div>Only staff members with type &ldquo;Field Agent&rdquo; appear in this dashboard.</div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Field Staff</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-3 py-2.5 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort("holding")}
                          className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground uppercase"
                        >
                          Holding
                          {sortBy === "holding" ? (
                            sortOrder === "desc" ? (
                              <ArrowDown className="h-3 w-3 text-primary" />
                            ) : (
                              <ArrowUp className="h-3 w-3 text-primary" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort("used")}
                          className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground uppercase"
                        >
                          Used
                          {sortBy === "used" ? (
                            sortOrder === "desc" ? (
                              <ArrowDown className="h-3 w-3 text-primary" />
                            ) : (
                              <ArrowUp className="h-3 w-3 text-primary" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                      </th>
                      <th className="px-3 py-2.5 font-semibold">Last Activity</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {sortedItems.map((row) => {
                      const lastParts = row.lastMovementAt
                        ? formatDateTimeParts(row.lastMovementAt)
                        : null;
                      return (
                        <tr key={row.staffMemberId} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-foreground">{row.name}</div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {row.code} · {row.phone}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge tone={row.isActive ? "success" : "muted"}>
                              {row.isActive ? "Active" : "Inactive"}
                            </StatusBadge>
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            <div className="font-bold text-primary">{row.totalHeldQty}</div>
                            <div className="text-[10px] text-muted-foreground">{row.partCount} SKUs</div>
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-muted-foreground font-semibold">
                            {row.usedToday}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {lastParts ? (
                              <>
                                <div className="font-medium">{lastParts.date}</div>
                                {lastParts.time && (
                                  <div className="text-[10px] text-muted-foreground">{lastParts.time}</div>
                                )}
                              </>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              className="h-8 text-xs cursor-pointer gap-1.5"
                              onClick={() =>
                                void router.navigate({
                                  to: "/staff-spares/$staffMemberId",
                                  params: { staffMemberId: row.staffMemberId },
                                })
                              }
                            >
                              <Package className="h-3.5 w-3.5" />
                              Manage Parts
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y">
                {sortedItems.map((row) => (
                  <div key={row.staffMemberId} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-foreground">{row.name}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          {row.code} · {row.phone}
                        </div>
                      </div>
                      <StatusBadge tone={row.isActive ? "success" : "muted"}>
                        {row.isActive ? "Active" : "Inactive"}
                      </StatusBadge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-center text-[11px] rounded-md bg-muted/40 p-2">
                      <div>
                        <div className="text-muted-foreground">Holding</div>
                        <div className="font-bold text-primary">{row.totalHeldQty}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Used</div>
                        <div className="font-semibold">{row.usedToday}</div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="w-full h-9 text-xs gap-1.5"
                      onClick={() =>
                        void router.navigate({
                          to: "/staff-spares/$staffMemberId",
                          params: { staffMemberId: row.staffMemberId },
                        })
                      }
                    >
                      <Package className="h-3.5 w-3.5" />
                      Manage Parts
                    </Button>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
