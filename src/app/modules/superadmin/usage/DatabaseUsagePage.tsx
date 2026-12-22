import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Database, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes, formatBytesBreakdown } from "../shared-components/format-bytes";
import { formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function DatabaseUsagePage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await superAdminApi.getStorageOverview());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load database usage");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRecalculate = async () => {
    try {
      setRecalculating(true);
      setData(await superAdminApi.recalculateUsage());
      toast.success("Usage & database storage snapshots recalculated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to recalculate");
    } finally {
      setRecalculating(false);
    }
  };

  const logicalBd = formatBytesBreakdown(data?.logicalTenantDatabaseBytes);

  return (
    <SuperAdminLayout title="Database Usage" breadcrumb="Database Usage">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Tenant-level logical PostgreSQL storage accounting (`pg_column_size`), separated from shared indexes and system overhead.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={recalculating || loading}
          onClick={() => void handleRecalculate()}
          className="h-8 text-xs gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? "animate-spin" : ""}`} />
          {recalculating ? "Recalculating..." : "Recalculate Now"}
        </Button>
      </div>

      {loading || !data ? (
        <div className="flex items-center justify-center py-14 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading database storage...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="text-[11px] font-semibold text-slate-500">Logical Tenant DB Usage</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {formatBytes(data.logicalTenantDatabaseBytes)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {logicalBd.kb} KB · {logicalBd.mb} MB · {logicalBd.gb} GB
                </div>
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="text-[11px] font-semibold text-slate-500">Physical PostgreSQL DB Size</div>
                <div className="text-2xl font-extrabold text-indigo-700 mt-1">
                  {formatBytes(data.physicalDatabaseBytes)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Includes tables, indexes &amp; WAL/system catalog</div>
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="text-[11px] font-semibold text-slate-500">Shared Indexes &amp; Overhead</div>
                <div className="text-2xl font-extrabold text-slate-700 mt-1">
                  {formatBytes(data.sharedAndIndexOverheadBytes)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Physical DB minus logical tenant rows</div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-600" />
                Database Storage by Organization
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3 text-right">Total DB</th>
                    <th className="px-4 py-3 text-right">Customers</th>
                    <th className="px-4 py-3 text-right">Invoices / Orders</th>
                    <th className="px-4 py-3 text-right">Products / Inv</th>
                    <th className="px-4 py-3 text-right">Services</th>
                    <th className="px-4 py-3 text-right">Other</th>
                    <th className="px-4 py-3">Calculated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.organizations ?? []).map((org: any) => (
                    <tr key={org.organizationId} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link
                          to="/superadmin/organizations/$orgId"
                          params={{ orgId: org.organizationId }}
                          className="font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                        >
                          {org.organizationName}
                        </Link>
                        <div className="text-[11px] text-slate-500">{org.organizationCode}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatBytes(org.databaseSizeBytes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatBytes(org.customerDbBytes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatBytes(org.invoiceDbBytes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatBytes(org.productDbBytes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatBytes(org.serviceDbBytes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatBytes(org.otherDbBytes)}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        <Badge variant="outline" className="text-[10px] font-normal">
                          {formatUnixDateTime(org.calculatedAt)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </SuperAdminLayout>
  );
}
