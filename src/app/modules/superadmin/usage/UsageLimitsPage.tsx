import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Gauge, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatBytes, getWarningBadgeMeta } from "../shared-components/format-bytes";
import { superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

function LimitCell({
  usedLabel,
  limitLabel,
  pct,
}: {
  usedLabel: string;
  limitLabel: string | null;
  pct: number | null;
}) {
  return (
    <div className="space-y-1 min-w-[120px]">
      <div className="text-[11px] font-medium text-slate-800 tabular-nums">
        {usedLabel} {limitLabel ? `/ ${limitLabel}` : ""}
        {pct !== null && <span className="ml-1 font-bold text-slate-600">({pct}%)</span>}
      </div>
      {pct !== null && (
        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full ${
              pct >= 100
                ? "bg-rose-600"
                : pct >= 90
                  ? "bg-orange-500"
                  : pct >= 80
                    ? "bg-amber-500"
                    : pct >= 70
                      ? "bg-yellow-500"
                      : "bg-emerald-500"
            }`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function UsageLimitsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [maxUsers, setMaxUsers] = useState("");
  const [maxCustomers, setMaxCustomers] = useState("");
  const [maxInvoices, setMaxInvoices] = useState("");
  const [maxDbMb, setMaxDbMb] = useState("");
  const [maxFileMb, setMaxFileMb] = useState("");
  const [enforceLimits, setEnforceLimits] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setItems(await superAdminApi.listUsageLimits());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load usage limits");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openEdit = (row: any) => {
    setEditing(row);
    setMaxUsers(row.metrics.users.limit ? String(row.metrics.users.limit) : "");
    setMaxCustomers(row.metrics.customers.limit ? String(row.metrics.customers.limit) : "");
    setMaxInvoices(row.metrics.invoices.limit ? String(row.metrics.invoices.limit) : "");
    setMaxDbMb(
      row.metrics.database.limit ? String(Math.round(row.metrics.database.limit / (1024 * 1024))) : "",
    );
    setMaxFileMb(
      row.metrics.fileStorage.limit
        ? String(Math.round(row.metrics.fileStorage.limit / (1024 * 1024)))
        : "",
    );
    setEnforceLimits(Boolean(row.enforceLimits));
  };

  const handleSave = async () => {
    if (!editing) return;
    const parseInt32 = (raw: string, label: string): number | null => {
      if (!raw.trim()) return null;
      const num = Number(raw);
      if (!Number.isInteger(num) || num < 1 || num > 2_147_483_647) {
        throw new Error(`${label} must be a whole number between 1 and 2,147,483,647`);
      }
      return num;
    };
    const parseBytesFromMb = (raw: string, label: string): number | null => {
      if (!raw.trim()) return null;
      const mb = Number(raw);
      if (!Number.isFinite(mb) || mb < 1) {
        throw new Error(`${label} must be at least 1 MB`);
      }
      const bytes = Math.round(mb * 1024 * 1024);
      if (!Number.isSafeInteger(bytes) || bytes > Number.MAX_SAFE_INTEGER) {
        throw new Error(`${label} exceeds maximum supported storage limit`);
      }
      return bytes;
    };

    try {
      setSaving(true);
      await superAdminApi.updateOrganizationUsageLimits(editing.organizationId, {
        maxUsers: parseInt32(maxUsers, "Max Users"),
        maxCustomers: parseInt32(maxCustomers, "Max Customers"),
        maxInvoices: parseInt32(maxInvoices, "Max Invoices"),
        maxDatabaseBytes: parseBytesFromMb(maxDbMb, "Max DB Storage"),
        maxFileStorageBytes: parseBytesFromMb(maxFileMb, "Max File Storage"),
        enforceLimits,
      });
      toast.success(`Usage limits updated for ${editing.organizationName}`);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update usage limits");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminLayout title="Usage Limits & Thresholds" breadcrumb="Usage Limits">
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Gauge className="h-4 w-4 text-indigo-600" />
            Organization Quotas &amp; Warning Thresholds (70% · 80% · 90% · 100%)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading usage limits...
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Users</th>
                  <th className="px-4 py-3">Customers</th>
                  <th className="px-4 py-3">Invoices</th>
                  <th className="px-4 py-3">DB Storage</th>
                  <th className="px-4 py-3">File Storage</th>
                  <th className="px-4 py-3">Alert</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((row) => {
                  const badge = getWarningBadgeMeta(row.highestWarning);
                  return (
                    <tr key={row.organizationId} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link
                          to="/superadmin/organizations/$orgId"
                          params={{ orgId: row.organizationId }}
                          className="font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                        >
                          {row.organizationName}
                        </Link>
                        <div className="text-[11px] text-slate-500">{row.planName}</div>
                      </td>
                      <td className="px-4 py-3">
                        <LimitCell
                          usedLabel={String(row.metrics.users.used)}
                          limitLabel={row.metrics.users.limit ? String(row.metrics.users.limit) : null}
                          pct={row.metrics.users.percentage}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <LimitCell
                          usedLabel={String(row.metrics.customers.used)}
                          limitLabel={
                            row.metrics.customers.limit ? String(row.metrics.customers.limit) : null
                          }
                          pct={row.metrics.customers.percentage}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <LimitCell
                          usedLabel={String(row.metrics.invoices.used)}
                          limitLabel={
                            row.metrics.invoices.limit ? String(row.metrics.invoices.limit) : null
                          }
                          pct={row.metrics.invoices.percentage}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <LimitCell
                          usedLabel={formatBytes(row.metrics.database.used)}
                          limitLabel={
                            row.metrics.database.limit ? formatBytes(row.metrics.database.limit) : null
                          }
                          pct={row.metrics.database.percentage}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <LimitCell
                          usedLabel={formatBytes(row.metrics.fileStorage.used)}
                          limitLabel={
                            row.metrics.fileStorage.limit
                              ? formatBytes(row.metrics.fileStorage.limit)
                              : null
                          }
                          pct={row.metrics.fileStorage.percentage}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`text-[10px] ${badge.className}`}>
                          {badge.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(row)}
                          className="h-7 text-[11px] gap-1"
                        >
                          <Pencil className="h-3 w-3" /> Configure
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Configure Limits — {editing?.organizationName}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Max Users</Label>
              <Input
                type="number"
                min="1"
                max={2147483647}
                step="1"
                placeholder="Unlimited"
                value={maxUsers}
                onChange={(e) => setMaxUsers(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Max Customers</Label>
              <Input
                type="number"
                min="1"
                max={2147483647}
                step="1"
                placeholder="Unlimited"
                value={maxCustomers}
                onChange={(e) => setMaxCustomers(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Max Invoices</Label>
              <Input
                type="number"
                min="1"
                max={2147483647}
                step="1"
                placeholder="Unlimited"
                value={maxInvoices}
                onChange={(e) => setMaxInvoices(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Max DB Storage (MB)</Label>
              <Input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={maxDbMb}
                onChange={(e) => setMaxDbMb(e.target.value)}
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Max File Storage (MB)</Label>
              <Input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={maxFileMb}
                onChange={(e) => setMaxFileMb(e.target.value)}
              />
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <div>
                <div className="font-semibold text-slate-900">Enforce Limits</div>
                <div className="text-[11px] text-slate-500">
                  Leave off for monitoring-only warnings (recommended)
                </div>
              </div>
              <Switch checked={enforceLimits} onCheckedChange={setEnforceLimits} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" disabled={saving} onClick={() => void handleSave()}>
              {saving ? "Saving..." : "Save Limits"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
