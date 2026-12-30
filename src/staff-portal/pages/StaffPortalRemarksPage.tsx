import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { RemarkResolutionBadge } from "@/features/contracts/components/RemarksPage";
import type { ComplaintItem } from "@/features/contracts/services/complaint.service";
import { cn } from "@/lib/utils";
import type { RemarkPeriod, RemarksSummary } from "@/types/complaint.types";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

const EMPTY_SUMMARY: RemarksSummary = {
  total: 0,
  openCount: 0,
  workFaults: 0,
  generalInquiry: 0,
  generalProblem: 0,
  dayCount: 0,
  weekCount: 0,
  monthCount: 0,
};

export function StaffPortalRemarksPage() {
  const [period, setPeriod] = useState<RemarkPeriod>("all");
  const [items, setItems] = useState<ComplaintItem[]>([]);
  const [summary, setSummary] = useState<RemarksSummary>(EMPTY_SUMMARY);
  const [recycleDays, setRecycleDays] = useState<number>(10);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await staffPortalService.getRemarks(period);
      setItems(res.items);
      setSummary(res.summary);
      if (typeof res.remarkRecycleDays === "number" && res.remarkRecycleDays >= 1) {
        setRecycleDays(res.remarkRecycleDays);
      }
    } catch (err) {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
      toast.error(err instanceof Error ? err.message : "Failed to load remarks");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  const generalCount = summary.generalInquiry + summary.generalProblem;

  return (
    <StaffPortalLayout
      title="Remarks"
      subtitle={`Complaints raised within ${recycleDays} days of your completed service`}
    >
      <div className="grid grid-cols-3 gap-2">
        <Card className="border-slate-200">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <CalendarDays className="h-3 w-3 text-[#1e3a5f]" />
              Today
            </div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">{summary.dayCount}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <CalendarDays className="h-3 w-3 text-sky-600" />
              Week
            </div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">{summary.weekCount}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <RotateCcw className="h-3 w-3 text-indigo-600" />
              Month
            </div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">{summary.monthCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Card className="border-rose-100 bg-rose-50/40">
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-700">
                Work Faults
              </div>
              <div className="text-lg font-extrabold text-rose-800">{summary.workFaults}</div>
            </div>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </CardContent>
        </Card>
        <Card className="border-emerald-100 bg-emerald-50/40">
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                General
              </div>
              <div className="text-lg font-extrabold text-emerald-800">{generalCount}</div>
            </div>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-white p-1">
        {(["day", "week", "month", "all"] as RemarkPeriod[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={cn(
              "rounded-lg py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer",
              period === p
                ? "bg-[#1e3a5f] text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100",
            )}
          >
            {p === "day" ? "Today" : p === "week" ? "Week" : p === "month" ? "Month" : "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e3a5f]" />
        </div>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-slate-300">
          <CardContent className="p-6 text-center text-xs text-slate-500">
            No recall remarks recorded for this period.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card key={item.complaintId || item.id} className="border-slate-200 bg-white">
              <CardContent className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {item.complaintNumber || item.id}
                      </span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {typeof item.daysSinceLastService === "number"
                          ? `${item.daysSinceLastService}d gap`
                          : "Recall"}
                      </Badge>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                      {item.customer}
                    </div>
                    <div className="text-xs text-slate-500 line-clamp-2">{item.subject}</div>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 text-[10px]",
                      item.status === "Resolved"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : item.status === "Cancelled"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-amber-200 bg-amber-50 text-amber-700",
                    )}
                  >
                    {item.status}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-500">
                    Raised: <span className="font-medium text-slate-700">{item.raised || "—"}</span>
                  </span>
                  <RemarkResolutionBadge type={item.remarkResolutionType} />
                </div>

                {item.remarkNotes && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 rounded-md px-2.5 py-1.5">
                    {item.remarkNotes}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </StaffPortalLayout>
  );
}
