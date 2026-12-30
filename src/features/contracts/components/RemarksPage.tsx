import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { complaintService, type ComplaintItem } from "@/features/contracts/services/complaint.service";
import { hasPermission } from "@/lib/permissions";
import type {
  RemarkPeriod,
  RemarkResolutionType,
  RemarksSummary,
} from "@/types/complaint.types";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";

const RESOLUTION_LABELS: Record<RemarkResolutionType, string> = {
  general_inquiry: "General Inquiry",
  general_problem: "General Problem",
  previous_agent_work_fault: "Previous Agent Work Fault",
};

const RESOLUTION_BADGE_CLASS: Record<RemarkResolutionType, string> = {
  general_inquiry: "border-sky-200 bg-sky-50 text-sky-700",
  general_problem: "border-amber-200 bg-amber-50 text-amber-700",
  previous_agent_work_fault: "border-rose-200 bg-rose-50 text-rose-700",
};

export function RemarkResolutionBadge({
  type,
}: {
  type?: RemarkResolutionType | null;
}) {
  if (!type) {
    return <span className="text-xs text-muted-foreground">Pending</span>;
  }
  return (
    <Badge variant="outline" className={RESOLUTION_BADGE_CLASS[type]}>
      {RESOLUTION_LABELS[type]}
    </Badge>
  );
}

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

const RECYCLE_DAY_PRESETS = [3, 5, 7, 10, 15, 30, 60, 90] as const;

export function RemarksPage() {
  const [period, setPeriod] = useState<RemarkPeriod>("all");
  const [resolutionFilter, setResolutionFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [items, setItems] = useState<ComplaintItem[]>([]);
  const [summary, setSummary] = useState<RemarksSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);

  const [recycleDays, setRecycleDays] = useState<number>(10);
  const [savingRecycleDays, setSavingRecycleDays] = useState(false);
  const [isCustomDaysOpen, setIsCustomDaysOpen] = useState(false);
  const [customDaysInput, setCustomDaysInput] = useState("10");

  const [closingItem, setClosingItem] = useState<ComplaintItem | null>(null);
  const [resolutionType, setResolutionType] = useState<RemarkResolutionType>("general_problem");
  const [remarkNotes, setRemarkNotes] = useState("");
  const [submittingClose, setSubmittingClose] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadRemarks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await complaintService.listRemarks({
        period,
        resolutionType: resolutionFilter !== "all" ? resolutionFilter : undefined,
        search: debouncedSearch || undefined,
        limit: 100,
      });
      setItems(res.items);
      setSummary(res.summary);
      if (typeof res.remarkRecycleDays === "number" && res.remarkRecycleDays >= 1) {
        setRecycleDays(res.remarkRecycleDays);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load 10-day remarks");
    } finally {
      setLoading(false);
    }
  }, [period, resolutionFilter, debouncedSearch]);

  useEffect(() => {
    void loadRemarks();
  }, [loadRemarks]);

  const handleOpenCloseModal = (item: ComplaintItem) => {
    setClosingItem(item);
    setResolutionType(item.remarkResolutionType || "general_problem");
    setRemarkNotes(item.remarkNotes || "");
  };

  const handleConfirmCloseRemark = async () => {
    if (!closingItem) return;
    const id = closingItem.complaintId || closingItem.id;
    setSubmittingClose(true);
    try {
      await complaintService.closeRemark(id, {
        remarkResolutionType: resolutionType,
        remarkNotes: remarkNotes.trim() || null,
      });
      toast.success(`Remark ${closingItem.complaintNumber || closingItem.id} closed as ${RESOLUTION_LABELS[resolutionType]}`);
      setClosingItem(null);
      setRemarkNotes("");
      await loadRemarks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to close remark");
    } finally {
      setSubmittingClose(false);
    }
  };

  const handleSaveRecycleDays = async (days: number) => {
    const parsed = Math.trunc(Number(days));
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 365) {
      toast.error("Please enter a valid number of days between 1 and 365.");
      return;
    }
    setSavingRecycleDays(true);
    try {
      const updated = await complaintService.updateRemarkSettings(parsed);
      setRecycleDays(updated.remarkRecycleDays);
      setIsCustomDaysOpen(false);
      toast.success(`Recycle remark window updated to ${updated.remarkRecycleDays} days (applies to new complaints)`);
      await loadRemarks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update recycle window");
    } finally {
      setSavingRecycleDays(false);
    }
  };

  const handleRecycleSelectChange = (val: string) => {
    if (val === "custom") {
      setCustomDaysInput(String(recycleDays));
      setIsCustomDaysOpen(true);
      return;
    }
    const parsed = Number(val);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 365) {
      void handleSaveRecycleDays(parsed);
    }
  };

  const isPresetRecycleDay = (RECYCLE_DAY_PRESETS as readonly number[]).includes(recycleDays);

  const generalCount = summary.generalInquiry + summary.generalProblem;

  return (
    <AppShell title="Remarks">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              {recycleDays}-Day Recall Remarks
            </h1>
            <p className="text-sm text-muted-foreground">
              Complaints raised within {recycleDays} calendar days of a completed service, tracking previous and current technicians.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(hasPermission("remarks:edit") || hasPermission("complaints:edit")) && (
              <div className="flex items-center gap-2 rounded-md border bg-background px-2.5 h-8">
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Recycle window
                </span>
                <Select
                  value={isPresetRecycleDay ? String(recycleDays) : "custom"}
                  onValueChange={handleRecycleSelectChange}
                  disabled={savingRecycleDays}
                >
                  <SelectTrigger className="h-6 border-0 bg-transparent px-1 text-xs font-semibold shadow-none focus:ring-0 w-[108px]">
                    <SelectValue placeholder={`${recycleDays} Days`}>
                      {recycleDays} {recycleDays === 1 ? "Day" : "Days"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="end">
                    {RECYCLE_DAY_PRESETS.map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        {d} Days
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Days…</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadRemarks()}
              disabled={loading || savingRecycleDays}
              className="gap-1.5 h-8"
            >
              <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Total Remarks"
            value={String(summary.total)}
            icon={RotateCcw}
          />
          <StatCard
            label="Open"
            value={String(summary.openCount)}
            icon={Clock}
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
                {(["day", "week", "month", "all"] as RemarkPeriod[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize transition-colors cursor-pointer ${
                      period === p
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p === "day"
                      ? `Today (${summary.dayCount})`
                      : p === "week"
                      ? `Week (${summary.weekCount})`
                      : p === "month"
                      ? `Month (${summary.monthCount})`
                      : `All (${summary.total})`}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-64">
                  <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search CMP ID, customer, agent..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>
                <Select value={resolutionFilter} onValueChange={setResolutionFilter}>
                  <SelectTrigger className="h-8 w-48 text-xs">
                    <SelectValue placeholder="All reasons" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Closure Reasons</SelectItem>
                    <SelectItem value="previous_agent_work_fault">Previous Agent Work Fault</SelectItem>
                    <SelectItem value="general_problem">General Problem</SelectItem>
                    <SelectItem value="general_inquiry">General Inquiry</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Last Service Provider</TableHead>
                    <TableHead>Present Service Provider</TableHead>
                    <TableHead>Days Gap</TableHead>
                    <TableHead>Closure Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-28 text-center text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                        Loading remarks...
                      </TableCell>
                    </TableRow>
                  ) : items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-28 text-center text-sm text-muted-foreground">
                        No 10-day recall remarks found for the selected filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => {
                      const isClosed = Boolean(item.remarkResolutionType);
                      return (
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
                            {item.previousAgentName || "—"}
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
                            {item.remarkNotes && (
                              <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                                {item.remarkNotes}
                              </div>
                            )}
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
                          <TableCell className="text-right">
                            {(hasPermission("remarks:edit") || hasPermission("complaints:edit")) ? (
                              <Button
                                size="sm"
                                variant={isClosed ? "outline" : "default"}
                                className="h-7 text-xs"
                                onClick={() => handleOpenCloseModal(item)}
                              >
                                {isClosed ? "Update" : "Close Remark"}
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isCustomDaysOpen} onOpenChange={(open) => !open && setIsCustomDaysOpen(false)}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Custom Recycle Window</DialogTitle>
            <DialogDescription>
              Set how many calendar days after a completed service new complaints are flagged as remarks (1–365).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="custom-recycle-days">Days after service completion</Label>
            <Input
              id="custom-recycle-days"
              type="number"
              min={1}
              max={365}
              value={customDaysInput}
              onChange={(e) => setCustomDaysInput(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCustomDaysOpen(false)}
              disabled={savingRecycleDays}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleSaveRecycleDays(Number(customDaysInput))}
              disabled={savingRecycleDays}
            >
              {savingRecycleDays && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(closingItem)} onOpenChange={(open) => !open && setClosingItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Close Remark</DialogTitle>
            <DialogDescription>
              {closingItem
                ? `${closingItem.complaintNumber || closingItem.id} — ${closingItem.customer} (Prev: ${closingItem.previousAgentName || "Unknown"})`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="remark-resolution-type">Closure Reason</Label>
              <Select
                value={resolutionType}
                onValueChange={(v) => setResolutionType(v as RemarkResolutionType)}
              >
                <SelectTrigger id="remark-resolution-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general_inquiry">General Inquiry</SelectItem>
                  <SelectItem value="general_problem">General Problem</SelectItem>
                  <SelectItem value="previous_agent_work_fault">Previous Agent Work Fault</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="remark-notes">Notes (optional)</Label>
              <Textarea
                id="remark-notes"
                rows={3}
                value={remarkNotes}
                onChange={(e) => setRemarkNotes(e.target.value)}
                placeholder="Add closure findings or technician accountability notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setClosingItem(null)}
              disabled={submittingClose}
            >
              Cancel
            </Button>
            <Button onClick={() => void handleConfirmCloseRemark()} disabled={submittingClose}>
              {submittingClose && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Confirm Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
