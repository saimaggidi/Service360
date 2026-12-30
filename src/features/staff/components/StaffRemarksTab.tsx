import { useCallback, useEffect, useState } from "react";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RemarkResolutionBadge } from "@/features/contracts/components/RemarksPage";
import { complaintService, type ComplaintItem } from "@/features/contracts/services/complaint.service";
import type { RemarkPeriod, RemarksSummary } from "@/types/complaint.types";
import { AlertTriangle, CalendarDays, CheckCircle2, Loader2, RotateCcw } from "lucide-react";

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

export function StaffRemarksTab({ staffId }: { staffId: string }) {
  const [period, setPeriod] = useState<RemarkPeriod>("all");
  const [items, setItems] = useState<ComplaintItem[]>([]);
  const [summary, setSummary] = useState<RemarksSummary>(EMPTY_SUMMARY);
  const [recycleDays, setRecycleDays] = useState<number>(10);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!staffId) return;
    setLoading(true);
    try {
      const res = await complaintService.getStaffRemarks(staffId, period, 1, 100);
      setItems(res.items);
      setSummary(res.summary);
      if (typeof res.remarkRecycleDays === "number" && res.remarkRecycleDays >= 1) {
        setRecycleDays(res.remarkRecycleDays);
      }
    } catch {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
    } finally {
      setLoading(false);
    }
  }, [staffId, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const generalCount = summary.generalInquiry + summary.generalProblem;

  return (
    <div className="space-y-4 mt-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Today"
          value={String(summary.dayCount)}
          icon={CalendarDays}
        />
        <StatCard
          label="This Week"
          value={String(summary.weekCount)}
          icon={CalendarDays}
        />
        <StatCard
          label="This Month"
          value={String(summary.monthCount)}
          icon={RotateCcw}
        />
        <StatCard
          label="Work Faults"
          value={String(summary.workFaults)}
          icon={AlertTriangle}
        />
        <StatCard
          label="General"
          value={String(generalCount)}
          icon={CheckCircle2}
        />
      </div>

      <Card className="border-border/70">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">{recycleDays}-Day Recall Remarks</h3>
              <p className="text-xs text-muted-foreground">
                Complaints raised within {recycleDays} calendar days of this technician&apos;s completed service.
              </p>
            </div>
            <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
              {(["day", "week", "month", "all"] as RemarkPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-xs font-medium rounded-sm capitalize transition-colors cursor-pointer ${
                    period === p
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p === "day" ? "Day" : p === "week" ? "Week" : p === "month" ? "Month" : "All"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Present Provider</TableHead>
                  <TableHead>Days Gap</TableHead>
                  <TableHead>Closure Reason</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                      Loading staff remarks...
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-sm text-muted-foreground">
                      No remarks recorded for this staff member in the selected period.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => (
                    <TableRow key={item.complaintId || item.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        <div>{item.complaintNumber || item.id}</div>
                        <div className="font-sans font-normal text-[11px] text-muted-foreground">
                          {item.raised || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{item.customer}</div>
                        <div className="text-[11px] text-muted-foreground line-clamp-1">
                          {item.subject}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {item.assignee || "Unassigned"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px] font-mono">
                          {typeof item.daysSinceLastService === "number"
                            ? `${item.daysSinceLastService}d`
                            : "≤10d"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <RemarkResolutionBadge type={item.remarkResolutionType} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={
                            item.status === "Resolved"
                              ? "success"
                              : item.status === "Cancelled"
                              ? "destructive"
                              : item.status === "In Progress"
                              ? "info"
                              : "warning"
                          }
                        >
                          {item.status}
                        </StatusBadge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
