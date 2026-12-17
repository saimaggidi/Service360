import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDuration, formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function UsageAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await superAdminApi.getUsageAnalytics(days));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load usage analytics");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = data?.moduleTotals ?? {};

  return (
    <SuperAdminLayout title="Organization Usage Analytics" breadcrumb="Usage Analytics">
      <div className="flex items-center justify-between bg-white border rounded-xl p-3">
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "default" : "outline"}
              className="h-8 text-xs"
              onClick={() => setDays(d)}
            >
              Last {d} Days
            </Button>
          ))}
        </div>
        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Total Purchases</div><div className="text-2xl font-bold mt-1">{totals.purchases ?? 0}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Total Sales</div><div className="text-2xl font-bold mt-1">{totals.sales ?? 0}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Total Services</div><div className="text-2xl font-bold mt-1">{totals.services ?? 0}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-[11px] text-slate-500">Total Invoices</div><div className="text-2xl font-bold mt-1">{totals.invoices ?? 0}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm font-bold">Organization-Wise Engagement &amp; Module Usage</CardTitle></CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading usage metrics...
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3 text-right">Users</th>
                  <th className="px-4 py-3 text-right">DAU</th>
                  <th className="px-4 py-3 text-right">MAU</th>
                  <th className="px-4 py-3 text-right">Logins</th>
                  <th className="px-4 py-3 text-right">Avg Session</th>
                  <th className="px-4 py-3 text-right">Purchases</th>
                  <th className="px-4 py-3 text-right">Sales</th>
                  <th className="px-4 py-3 text-right">Services</th>
                  <th className="px-4 py-3">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.organizations ?? []).map((o: any) => (
                  <tr key={o.organizationId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{o.organizationName}</td>
                    <td className="px-4 py-3 text-right">{o.totalUsers}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">{o.dau}</td>
                    <td className="px-4 py-3 text-right font-semibold text-indigo-700">{o.mau}</td>
                    <td className="px-4 py-3 text-right">{o.loginFrequency}</td>
                    <td className="px-4 py-3 text-right">{formatDuration(o.avgSessionDurationSeconds)}</td>
                    <td className="px-4 py-3 text-right">{o.purchaseCount}</td>
                    <td className="px-4 py-3 text-right">{o.salesCount}</td>
                    <td className="px-4 py-3 text-right">{o.serviceCount}</td>
                    <td className="px-4 py-3 text-slate-500">{formatUnixDateTime(o.lastActiveAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </SuperAdminLayout>
  );
}
