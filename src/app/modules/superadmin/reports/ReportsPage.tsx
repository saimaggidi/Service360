import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { superAdminApi } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

const REPORTS = [
  { id: "organizations", title: "Total Organizations Report", desc: "All registered organizations with contact & plan details." },
  { id: "active-inactive-organizations", title: "Active / Inactive Organizations", desc: "Organization status breakdown across the platform." },
  { id: "organization-users", title: "Organization-Wise Users", desc: "Global user directory mapped to organizations & roles." },
  { id: "daily-logins", title: "Daily Login Report", desc: "Successful authentication events across tenants." },
  { id: "logouts", title: "Logout Report", desc: "Confirmed user logout events with timestamps." },
  { id: "user-sessions", title: "User Session Report", desc: "Session durations, statuses, devices, and browsers." },
  { id: "failed-logins", title: "Failed Login Report", desc: "Invalid login attempts and failure reason codes." },
  { id: "organization-activity", title: "Organization Activity Report", desc: "Organization engagement and session counts." },
  { id: "monthly-usage", title: "Monthly Usage Report", desc: "Platform-wide monthly usage summary per tenant." },
  { id: "audit-logs", title: "Super Admin Audit Report", desc: "Immutable audit log of all Super Admin actions." },
];

export function ReportsPage() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleExport = async (reportId: string) => {
    try {
      setDownloading(reportId);
      const fromTs = fromDate ? Math.floor(new Date(`${fromDate}T00:00:00Z`).getTime() / 1000) : undefined;
      const toTs = toDate ? Math.floor(new Date(`${toDate}T23:59:59Z`).getTime() / 1000) : undefined;
      await superAdminApi.downloadReport(reportId, fromTs, toTs);
      toast.success("CSV report downloaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export report");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <SuperAdminLayout title="Centralized Reports & Exports" breadcrumb="Reports">
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-700">Optional Date Range:</span>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9 w-40 text-xs" />
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9 w-40 text-xs" />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {REPORTS.map((r) => (
          <Card key={r.id} className="border-slate-200">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{r.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{r.desc}</div>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs shrink-0"
                disabled={downloading === r.id}
                onClick={() => void handleExport(r.id)}
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                {downloading === r.id ? "Exporting..." : "CSV"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </SuperAdminLayout>
  );
}
