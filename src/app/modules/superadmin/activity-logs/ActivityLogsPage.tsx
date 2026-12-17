import { useCallback, useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function ActivityLogsPage() {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await superAdminApi.listAuditLogs({ search: search.trim() || undefined, limit: 50 });
      setItems(res.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SuperAdminLayout title="Super Admin Audit & Activity Logs" breadcrumb="Activity Logs">
      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search action, target, admin..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading audit logs...
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((a) => (
                  <tr key={a.auditId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{a.action}</td>
                    <td className="px-4 py-3">{a.superAdminUsername || a.superAdminEmail || "—"}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {a.targetType} {a.targetId ? `· ${a.targetId}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className="bg-emerald-100 text-emerald-800 border-0">{a.result}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{a.ipAddress || "—"}</td>
                    <td className="px-4 py-3 text-slate-500">{formatUnixDateTime(a.createdAt)}</td>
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
