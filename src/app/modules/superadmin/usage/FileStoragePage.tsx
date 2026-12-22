import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { HardDrive, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes, formatBytesBreakdown } from "../shared-components/format-bytes";
import { superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

const CATEGORY_LABELS: Record<string, string> = {
  organization_logo: "Organization Logos",
  user_profile: "User Profile Images",
  product_image: "Product Images",
  customer_attachment: "Customer Attachments",
  invoice_pdf: "Invoice PDFs",
  quotation_pdf: "Quotation PDFs",
  other_document: "Other Uploaded Documents",
};

export function FileStoragePage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await superAdminApi.getStorageOverview());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load file storage");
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
      toast.success("File storage snapshots recalculated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to recalculate");
    } finally {
      setRecalculating(false);
    }
  };

  const fileBd = formatBytesBreakdown(data?.totalFileStorageBytes);

  return (
    <SuperAdminLayout title="File Storage" breadcrumb="File Storage">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Tracks uploaded media, logos, product images, PDFs, and documents per organization without double-counting cached files.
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
          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading file storage...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="text-[11px] font-semibold text-slate-500">Total File Storage</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {formatBytes(data.totalFileStorageBytes)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {fileBd.kb} KB · {fileBd.mb} MB · {fileBd.gb} GB
                </div>
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="text-[11px] font-semibold text-slate-500">Total Uploaded Files</div>
                <div className="text-2xl font-extrabold text-indigo-700 mt-1 tabular-nums">
                  {Number(data.totalFiles ?? 0).toLocaleString("en-IN")}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Unique non-deleted assets</div>
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="text-[11px] font-semibold text-slate-500">Combined Platform Storage</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {formatBytes(data.totalStorageBytes)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Logical DB + File Storage</div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-indigo-600" />
                Storage by Category
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(data.fileCategories ?? []).length === 0 ? (
                <div className="col-span-full py-6 text-center text-xs text-slate-500">
                  No uploaded files recorded yet.
                </div>
              ) : (
                (data.fileCategories ?? []).map((cat: any) => (
                  <div key={cat.category} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <div className="text-[11px] font-semibold text-slate-600">
                      {CATEGORY_LABELS[cat.category] || cat.category}
                    </div>
                    <div className="text-lg font-bold text-slate-900 mt-1">
                      {formatBytes(cat.storageSizeBytes)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{cat.fileCount} file(s)</div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold">File Storage by Organization</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-left text-[11px] uppercase text-slate-500">
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3 text-right">Files</th>
                    <th className="px-4 py-3 text-right">File Storage</th>
                    <th className="px-4 py-3 text-right">DB Storage</th>
                    <th className="px-4 py-3 text-right">Combined</th>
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
                      <td className="px-4 py-3 text-right tabular-nums">{org.fileCount}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatBytes(org.fileStorageBytes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatBytes(org.databaseSizeBytes)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-indigo-700">
                        {formatBytes(org.databaseSizeBytes + org.fileStorageBytes)}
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
