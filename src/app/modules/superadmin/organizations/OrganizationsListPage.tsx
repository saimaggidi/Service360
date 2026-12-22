import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Building2, Eye, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatBytes } from "../shared-components/format-bytes";
import { formatUnixDateTime, superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function OrganizationsListPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const [pendingAction, setPendingAction] = useState<{
    org: any;
    targetStatus: "active" | "inactive" | "suspended";
  } | null>(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await superAdminApi.listOrganizations({ search, status, page, limit: 25 });
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load organizations");
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmStatusChange = async () => {
    if (!pendingAction) return;
    try {
      setSaving(true);
      await superAdminApi.updateOrganizationStatus(
        pendingAction.org.organizationId,
        pendingAction.targetStatus,
        reason.trim() || undefined,
      );
      toast.success(`Organization updated to ${pendingAction.targetStatus}`);
      setPendingAction(null);
      setReason("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update organization status");
    } finally {
      setSaving(false);
    }
  };

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, totalPages: 1, total: 0 };

  return (
    <SuperAdminLayout title="Organizations" breadcrumb="Organizations">
      <Card className="border-slate-200">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search name, code, email, mobile..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-40 text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="recent">Recently Registered (30d)</SelectItem>
                <SelectItem value="high_storage">High Storage Consumption</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading organizations...
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Building2 className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              No organizations found.
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Owner / Contact</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Users</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3 text-right">DB Usage</th>
                  <th className="px-4 py-3 text-right">File Storage</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((org: any) => (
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
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{org.ownerName}</div>
                      <div className="text-[11px] text-slate-500">
                        {org.email || "—"} {org.mobileNumber ? `· ${org.mobileNumber}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatUnixDateTime(org.registrationDate)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className="font-bold text-slate-900">{org.activeUsers}</span>
                      <span className="text-slate-400"> / {org.totalUsers}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {(org.usageSummary?.totalRecords ?? 0).toLocaleString("en-IN")}
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            (org.usageSummary?.totalRecords ?? 0) > 0
                              ? "text-[10px] border-indigo-200 bg-indigo-50 text-indigo-700"
                              : "text-[10px] border-slate-200 bg-slate-50 text-slate-500"
                          }
                        >
                          {(org.usageSummary?.totalRecords ?? 0) > 0 ? "Active" : "No usage"}
                        </Badge>
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                        Cust {org.usageSummary?.customers ?? 0} · Inv {org.usageSummary?.invoices ?? 0} · Svc{" "}
                        {org.usageSummary?.services ?? 0} · Sales {org.usageSummary?.sales ?? 0} · PO{" "}
                        {org.usageSummary?.purchases ?? 0}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">
                      {formatBytes(org.databaseSizeBytes)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">
                      {formatBytes(org.fileStorageBytes)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatUnixDateTime(org.lastLoginAt)}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-[10px]">{org.planName}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          org.status === "active"
                            ? "bg-emerald-100 text-emerald-800 border-0"
                            : org.status === "suspended"
                              ? "bg-rose-100 text-rose-800 border-0"
                              : "bg-slate-100 text-slate-700 border-0"
                        }
                      >
                        {org.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="outline" size="sm" className="h-7 text-[11px]" asChild>
                          <Link to="/superadmin/organizations/$orgId" params={{ orgId: org.organizationId }}>
                            <Eye className="h-3 w-3 mr-1" /> View
                          </Link>
                        </Button>
                        {org.status === "active" ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] text-amber-700 border-amber-200"
                              onClick={() => setPendingAction({ org, targetStatus: "inactive" })}
                            >
                              Deactivate
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] text-rose-700 border-rose-200"
                              onClick={() => setPendingAction({ org, targetStatus: "suspended" })}
                            >
                              Suspend
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-[11px] text-emerald-700 border-emerald-200"
                            onClick={() => setPendingAction({ org, targetStatus: "active" })}
                          >
                            {org.status === "suspended" ? "Reactivate" : "Activate"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} organizations)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <Dialog open={Boolean(pendingAction)} onOpenChange={(o) => !o && setPendingAction(null)}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-bold capitalize">
              Confirm {pendingAction?.targetStatus} Organization
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-xs text-slate-600">
            <p>
              Are you sure you want to change{" "}
              <span className="font-bold text-slate-900">{pendingAction?.org?.organizationName}</span>{" "}
              to <span className="font-bold">{pendingAction?.targetStatus}</span>? This will be recorded in the Super Admin audit log.
            </p>
            <Textarea
              placeholder="Optional reason / audit note..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
            <Button size="sm" disabled={saving} onClick={confirmStatusChange}>
              {saving ? "Saving..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
