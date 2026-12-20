import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, IndianRupee, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { DataTable, StatCard, StatusBadge, type Column } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  staffService,
  type StaffCashSubmissionItem,
  type StaffCashSubmissionsResponse,
} from "@/features/staff/services/staff.service";
import {
  computeStaffFifoAllocations,
  type StaffFifoAllocationPreviewItem,
} from "../utils/staff-payment-submission";

export { computeStaffFifoAllocations, type StaffFifoAllocationPreviewItem };

interface StaffPaymentSubmissionTabProps {
  staffId: string;
  money: (n?: number) => string;
}

export function StaffPaymentSubmissionTab({ staffId, money }: StaffPaymentSubmissionTabProps) {
  const [cashSubmissions, setCashSubmissions] = useState<StaffCashSubmissionsResponse | null>(null);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [isSettlingPayout, setIsSettlingPayout] = useState(false);
  const [useSettleCash, setUseSettleCash] = useState(true);
  const [useSettleUpi, setUseSettleUpi] = useState(false);
  const [submitCash, setSubmitCash] = useState(0);
  const [submitUpi, setSubmitUpi] = useState(0);
  const [submitReason, setSubmitReason] = useState("");
  const [submitNotes, setSubmitNotes] = useState("");

  const loadCashSubmissions = useCallback(async () => {
    if (!staffId) return;
    setIsLoadingSubmissions(true);
    setSubmissionsError(null);
    try {
      const data = await staffService.getCashSubmissions(staffId);
      setCashSubmissions(data);
    } catch (err: unknown) {
      setCashSubmissions(null);
      setSubmissionsError(err instanceof Error ? err.message : "Failed to load cash submissions");
    } finally {
      setIsLoadingSubmissions(false);
    }
  }, [staffId]);

  useEffect(() => {
    void loadCashSubmissions();
  }, [loadCashSubmissions]);

  const submissionItems = cashSubmissions?.items ?? [];
  const submissionSummary = cashSubmissions?.summary ?? {
    totalCollected: 0,
    totalSubmitted: 0,
    totalPending: 0,
    pendingCount: 0,
    totalCount: 0,
  };

  const effectiveSubmitCash = useSettleCash ? Math.max(0, Number(submitCash || 0)) : 0;
  const effectiveSubmitUpi = useSettleUpi ? Math.max(0, Number(submitUpi || 0)) : 0;
  const submitTotal = effectiveSubmitCash + effectiveSubmitUpi;
  const submitRemainingDue = Math.max(0, submissionSummary.totalPending - submitTotal);

  useEffect(() => {
    if (!isSettleOpen) return;
    if (submitTotal > submissionSummary.totalPending) {
      const nextCash = useSettleCash
        ? Math.min(effectiveSubmitCash, submissionSummary.totalPending)
        : 0;
      const nextUpi = useSettleUpi
        ? Math.min(effectiveSubmitUpi, Math.max(0, submissionSummary.totalPending - nextCash))
        : 0;
      if (nextCash !== submitCash) setSubmitCash(nextCash);
      if (nextUpi !== submitUpi) setSubmitUpi(nextUpi);
    }
  }, [
    isSettleOpen,
    submissionSummary.totalPending,
    submitTotal,
    useSettleCash,
    useSettleUpi,
    effectiveSubmitCash,
    effectiveSubmitUpi,
    submitCash,
    submitUpi,
  ]);

  const fifoAllocationPreview = useMemo(
    () => computeStaffFifoAllocations(submissionItems, submitTotal),
    [submissionItems, submitTotal],
  );

  const handleSaveCollection = async () => {
    if (submitTotal <= 0) {
      toast.error("Please enter a valid Cash or UPI amount greater than ₹0.");
      return;
    }
    if (submitTotal > submissionSummary.totalPending) {
      toast.error(
        `Submitted amount (${money(submitTotal)}) cannot exceed total pending (${money(submissionSummary.totalPending)}).`,
      );
      return;
    }
    setIsSettlingPayout(true);
    try {
      const explicitAllocations = fifoAllocationPreview
        .filter((item) => item.appliedAmount > 0)
        .map((item) => ({
          serviceRequestId: item.serviceRequestId,
          amount: item.appliedAmount,
        }));
      const result = await staffService.settleCashSubmissions(staffId, {
        submittedCash: effectiveSubmitCash,
        submittedUpi: effectiveSubmitUpi,
        shortfallReason: submitRemainingDue > 0 && submitReason.trim() ? submitReason.trim() : null,
        settlementNotes: submitNotes.trim() || null,
        allocations: explicitAllocations.length > 0 ? explicitAllocations : undefined,
      });
      setIsSettleOpen(false);
      await loadCashSubmissions();
      toast.success(
        `Settled ${money(result.settledAmount)} across ${result.settledCount} ${
          result.settledCount === 1 ? "invoice" : "invoices"
        }!`,
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to settle staff payout");
      // Re-fetch latest cash submissions so any concurrent settlement or stale state is reflected immediately
      void loadCashSubmissions();
    } finally {
      setIsSettlingPayout(false);
    }
  };

  const collectionCols: Column<StaffCashSubmissionItem & { id: string }>[] = [
    {
      key: "invoiceNumber",
      header: "Invoice / Service #",
      cell: (r) => (
        <div>
          <span className="font-mono font-bold text-foreground">{r.invoiceNumber}</span>
          <span className="block text-[11px] font-mono text-muted-foreground">{r.requestNumber}</span>
        </div>
      ),
    },
    { key: "serviceDate", header: "Date", cell: (r) => <span className="font-medium whitespace-nowrap">{r.serviceDate}</span> },
    {
      key: "customerName",
      header: "Customer",
      cell: (r) => (
        <div>
          <span className="font-semibold text-foreground">{r.customerName}</span>
          {r.customerPhone && <span className="block text-[11px] font-mono text-muted-foreground">{r.customerPhone}</span>}
        </div>
      ),
    },
    { key: "paymentMode", header: "Mode", cell: (r) => r.paymentMode },
    { key: "collectedAmount", header: "Collected", align: "right", cell: (r) => <span className="font-mono">{money(r.collectedAmount)}</span> },
    { key: "submittedAmount", header: "Submitted to Office", align: "right", cell: (r) => <span className="font-mono text-emerald-600 font-semibold">{money(r.submittedAmount)}</span> },
    {
      key: "pendingAmount",
      header: "Pending to Submit",
      align: "right",
      cell: (r) => (
        <span className={r.pendingAmount > 0 ? "font-mono font-bold text-destructive" : "font-mono text-muted-foreground"}>
          {money(r.pendingAmount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <StatusBadge tone={r.status === "Settled" ? "success" : r.status === "Partial" ? "warning" : "destructive"}>
          {r.status}
        </StatusBadge>
      ),
    },
    {
      key: "shortfallReason",
      header: "Reason / Remarks",
      cell: (r) => (
        <div className="max-w-[200px] text-xs text-muted-foreground truncate" title={[r.shortfallReason, r.settlementNotes].filter(Boolean).join(" — ")}>
          {r.shortfallReason || r.settlementNotes || "—"}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Collected (Total)" value={money(submissionSummary.totalCollected)} icon={IndianRupee} tone="primary" />
        <StatCard label="Submitted to Office" value={money(submissionSummary.totalSubmitted)} icon={CheckCircle2} tone="success" />
        <StatCard label="Pending Submission" value={money(submissionSummary.totalPending)} icon={Wallet} tone="destructive" />
        <StatCard label="Pending Invoices" value={`${submissionSummary.pendingCount} / ${submissionSummary.totalCount}`} icon={FileText} tone="info" />
      </div>

      {/* Field Agent Handover Requests Awaiting Finance Verification */}
      {Array.isArray((cashSubmissions as any)?.handoverRequests) &&
        ((cashSubmissions as any).handoverRequests as any[]).some((h) => h.status === "Pending") && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Field Agent Handover Requests Pending Office Verification
            </div>
            {((cashSubmissions as any).handoverRequests as any[])
              .filter((h) => h.status === "Pending")
              .map((h) => (
                <div
                  key={h.handoverId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      Cash: {money(h.submittedCash)} · UPI: {money(h.submittedUpi)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {h.upiReference ? `Ref: ${h.upiReference} · ` : ""}
                      {h.notes || "Submitted via Staff Portal"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await staffService.rejectHandoverRequest(staffId, h.handoverId, "Rejected by Office Admin");
                        toast.success("Handover request rejected");
                        void loadCashSubmissions();
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        await staffService.approveHandoverRequest(staffId, h.handoverId);
                        toast.success("Handover verified & settled");
                        void loadCashSubmissions();
                      }}
                    >
                      Verify & Settle
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        )}

      {/* Pending Payout & Submission Alert Card */}
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-slate-800 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-destructive font-bold">
            <AlertCircle className="h-5 w-5" />
            <h4 className="font-bold text-sm">
              {submissionSummary.totalPending > 0
                ? "Pending Cash Submission to Office"
                : "All Service Collections Submitted"}
            </h4>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {submissionSummary.totalPending > 0
              ? `${submissionSummary.pendingCount} service ${submissionSummary.pendingCount === 1 ? "invoice has" : "invoices have"} unsubmitted cash ready to settle (FIFO oldest-first).`
              : "All completed service collections for this agent have been verified and submitted."}
          </p>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Pending Invoices</span>
              <span className="text-sm font-extrabold text-slate-900">{submissionSummary.pendingCount} pending</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Total Collected</span>
              <span className="text-sm font-extrabold text-slate-900">{money(submissionSummary.totalCollected)}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Submitted to Office</span>
              <span className="text-sm font-extrabold text-success">{money(submissionSummary.totalSubmitted)}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Pending to Submit</span>
              <span className="text-sm font-extrabold text-destructive">{money(submissionSummary.totalPending)}</span>
            </div>
          </div>
        </div>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => {
            setUseSettleCash(true);
            setUseSettleUpi(false);
            setSubmitCash(submissionSummary.totalPending);
            setSubmitUpi(0);
            setSubmitReason("");
            setSubmitNotes("");
            setIsSettleOpen(true);
          }}
          disabled={submissionSummary.totalPending <= 0}
          className="cursor-pointer font-bold h-9 text-xs font-semibold shrink-0"
        >
          <CheckCircle2 className="h-4 w-4 mr-1.5" />
          Settle / Submit Payout
        </Button>
      </div>

      {submissionsError ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs text-destructive">
          <span>{submissionsError}</span>
          <Button size="sm" variant="outline" onClick={() => void loadCashSubmissions()} className="h-7 text-xs cursor-pointer">
            Retry
          </Button>
        </div>
      ) : isLoadingSubmissions ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Loading service cash submissions…</span>
        </div>
      ) : (
        <DataTable
          columns={collectionCols}
          rows={submissionItems.map((c) => ({ ...c, id: c.serviceRequestId }))}
          hideCheckbox={true}
        />
      )}

      {/* Dialog for Settle / Submit Payout */}
      <Dialog open={isSettleOpen} onOpenChange={setIsSettleOpen}>
        <DialogContent className="sm:max-w-lg bg-background max-h-[88dvh] sm:max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Settle / Submit Payout</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-md bg-slate-50 p-3 border border-slate-100 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Total Pending to Submit:</span>
                <span className="font-extrabold text-slate-800">{money(submissionSummary.totalPending)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Submitting Now (Cash + UPI):</span>
                <span className="font-bold text-emerald-700">{money(submitTotal)}</span>
              </div>
              <div className="flex justify-between border-t pt-1.5 mt-1">
                <span className="text-slate-500 font-bold">Remaining Pending After Payout:</span>
                <span className="font-extrabold text-destructive">{money(submitRemainingDue)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border bg-background p-2.5 space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Checkbox
                    checked={useSettleCash}
                    onCheckedChange={(c) => {
                      const checked = Boolean(c);
                      setUseSettleCash(checked);
                      if (!checked) {
                        setSubmitCash(0);
                      } else {
                        setSubmitCash(
                          useSettleUpi
                            ? Math.max(0, submissionSummary.totalPending - submitUpi)
                            : submissionSummary.totalPending,
                        );
                      }
                    }}
                  />
                  <span>Cash Submitted (₹)</span>
                </label>
                <Input
                  type="number"
                  min={0}
                  max={submissionSummary.totalPending}
                  disabled={!useSettleCash}
                  value={useSettleCash ? submitCash : 0}
                  onChange={(e) => setSubmitCash(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-sm font-bold"
                />
              </div>
              <div className="rounded-md border bg-background p-2.5 space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Checkbox
                    checked={useSettleUpi}
                    onCheckedChange={(c) => {
                      const checked = Boolean(c);
                      setUseSettleUpi(checked);
                      if (!checked) {
                        setSubmitUpi(0);
                      } else {
                        setSubmitUpi(
                          useSettleCash
                            ? Math.max(0, submissionSummary.totalPending - submitCash)
                            : submissionSummary.totalPending,
                        );
                      }
                    }}
                  />
                  <span>PhonePe / UPI (₹)</span>
                </label>
                <Input
                  type="number"
                  min={0}
                  max={submissionSummary.totalPending}
                  disabled={!useSettleUpi}
                  value={useSettleUpi ? submitUpi : 0}
                  onChange={(e) => setSubmitUpi(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-sm font-bold"
                />
              </div>
            </div>

            {/* Live FIFO Invoice Allocation Preview */}
            {fifoAllocationPreview.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Invoice Allocation Preview (Oldest First)
                </div>
                <div className="rounded-md border divide-y max-h-40 overflow-y-auto text-xs">
                  {fifoAllocationPreview.map((item) => (
                    <div key={item.serviceRequestId} className="flex items-center justify-between px-3 py-2 gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-slate-900">{item.invoiceNumber}</span>
                        <span className="ml-2 text-[11px] text-slate-500">{item.customerName}</span>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <span className="text-emerald-700 font-bold">
                          +{money(item.appliedAmount)}
                        </span>
                        <span className="block text-[10px] text-slate-500">
                          {item.afterPending === 0 ? "Cleared" : `Left: ${money(item.afterPending)}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {submitRemainingDue > 0 && (
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Reason for Remaining Balance</Label>
                <Input
                  value={submitReason}
                  onChange={(e) => setSubmitReason(e.target.value)}
                  placeholder="e.g. Pending next-day office deposit"
                  className="h-9 text-xs"
                />
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Settlement Remarks (Optional)</Label>
              <textarea
                value={submitNotes}
                onChange={(e) => setSubmitNotes(e.target.value)}
                placeholder="Add office verification notes or reference..."
                className="w-full min-h-14 text-xs p-2 border rounded-md focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsSettleOpen(false)} disabled={isSettlingPayout}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={() => void handleSaveCollection()} disabled={isSettlingPayout || submitTotal <= 0}>
                {isSettlingPayout ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Settling...
                  </>
                ) : (
                  "Submit Payout"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

