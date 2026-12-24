import React, { useCallback, useEffect, useState } from "react";
import { Clock, FileText, FileWarning, Loader2, Send, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { FieldAgentInvoiceSheet } from "../components/FieldAgentInvoiceSheet";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

const formatInr = (v: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Number(v || 0),
  );

type PaymentTab = "collections" | "pending_approval" | "customer_dues";

export function FieldAgentPaymentsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<PaymentTab>("collections");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [cash, setCash] = useState("0");
  const [upi, setUpi] = useState("0");
  const [upiRef, setUpiRef] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [invoiceServiceId, setInvoiceServiceId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await staffPortalService.getPayments());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load payment collections");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmitHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(cash || 0) + Number(upi || 0);
    if (total <= 0) {
      toast.error("Enter a Cash or UPI amount greater than zero");
      return;
    }
    if (total > availableToSubmit) {
      toast.error(`Amount exceeds available pending balance (${formatInr(availableToSubmit)})`);
      return;
    }
    try {
      setSubmitting(true);
      await staffPortalService.submitPaymentHandover({
        submittedCash: Number(cash || 0),
        submittedUpi: Number(upi || 0),
        upiReference: upiRef.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success("Handover request sent for Office Verification");
      setSubmitOpen(false);
      setCash("0");
      setUpi("0");
      setUpiRef("");
      setNotes("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Handover submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const pendingTotal = Number(data?.summary?.totalPending ?? 0);
  const handoverRequests: any[] = data?.handoverRequests ?? [];
  const pendingClaimedTotal = handoverRequests
    .filter((h) => h.status === "Pending")
    .reduce((sum, h) => sum + Number(h.submittedCash || 0) + Number(h.submittedUpi || 0), 0);
  const availableToSubmit = Math.max(0, pendingTotal - pendingClaimedTotal);
  const pendingApprovalInvoices: any[] = data?.pendingApprovalInvoices ?? [];
  const customerPendingDues: any[] = data?.customerPendingDues ?? [];
  const collectionItems: any[] = data?.items ?? [];

  return (
    <StaffPortalLayout title="Payments & Invoices">
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e3a5f]" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Primary Handover Banner */}
          <Card className="border-0 bg-gradient-to-br from-[#1e3a5f] to-slate-900 text-white shadow-md">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-sky-200">Pending Handover to Office</div>
                <div className="text-2xl font-extrabold mt-0.5">{formatInr(pendingTotal)}</div>
                <div className="text-[11px] text-sky-200/80 mt-1">
                  Collected: {formatInr(data?.summary?.totalCollected ?? 0)} · Verified:{" "}
                  {formatInr(data?.summary?.totalSubmitted ?? 0)}
                  {pendingClaimedTotal > 0 ? ` · Awaiting Approval: ${formatInr(pendingClaimedTotal)}` : ""}
                </div>
              </div>
              <Button
                disabled={availableToSubmit <= 0}
                onClick={() => {
                  setCash(String(availableToSubmit));
                  setSubmitOpen(true);
                }}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5 shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                Submit
              </Button>
            </CardContent>
          </Card>

          {/* 3-Card Financial Breakdown */}
          <div className="grid grid-cols-3 gap-2">
            <Card className="border-slate-200">
              <CardContent className="p-3">
                <div className="text-[10px] font-medium text-slate-500">Total Collected</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatInr(data?.summary?.totalCollected ?? 0)}
                </div>
              </CardContent>
            </Card>
            <Card className="border-amber-200 bg-amber-50/50">
              <CardContent className="p-3">
                <div className="text-[10px] font-medium text-amber-800">Pending Approval</div>
                <div className="mt-0.5 text-sm font-bold text-amber-950">
                  {pendingApprovalInvoices.length} ·{" "}
                  {formatInr(data?.summary?.pendingApprovalTotal ?? 0)}
                </div>
              </CardContent>
            </Card>
            <Card className="border-rose-200 bg-rose-50/50">
              <CardContent className="p-3">
                <div className="text-[10px] font-medium text-rose-800">Customer Dues</div>
                <div className="mt-0.5 text-sm font-bold text-rose-950">
                  {formatInr(data?.summary?.customerPendingDuesTotal ?? 0)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Segment Tabs */}
          {handoverRequests.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Handover Requests ({handoverRequests.length})
              </div>
              {handoverRequests.slice(0, 5).map((hr: any) => (
                <Card key={hr.handoverId} className="border-slate-200">
                  <CardContent className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">
                        Cash {formatInr(hr.submittedCash)} · UPI {formatInr(hr.submittedUpi)}
                      </div>
                      {hr.upiReference && (
                        <div className="text-[11px] text-slate-500">Ref: {hr.upiReference}</div>
                      )}
                      {hr.rejectionReason && (
                        <div className="text-[11px] text-rose-600">{hr.rejectionReason}</div>
                      )}
                    </div>
                    <Badge
                      className={
                        hr.status === "Approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : hr.status === "Rejected"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }
                    >
                      {hr.status === "Pending" ? "Pending Office Verification" : hr.status}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("collections")}
              className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                tab === "collections" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Handover ({collectionItems.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("pending_approval")}
              className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                tab === "pending_approval"
                  ? "bg-white text-amber-800 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Pending Inv ({pendingApprovalInvoices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("customer_dues")}
              className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                tab === "customer_dues" ? "bg-white text-rose-700 shadow-sm" : "text-slate-600"
              }`}
            >
              Cust Dues ({customerPendingDues.length})
            </button>
          </div>

          {tab === "collections" && (
            <div className="space-y-2">
              {collectionItems.length === 0 ? (
                <Card className="border-dashed border-slate-300">
                  <CardContent className="p-6 text-center text-xs text-slate-500">
                    {pendingApprovalInvoices.length > 0
                      ? `No approved collections yet. You have ${pendingApprovalInvoices.length} submitted invoice(s) awaiting office approval in the Pending Inv tab.`
                      : "No approved service payment collections yet."}
                  </CardContent>
                </Card>
              ) : (
                collectionItems.map((item: any) => (
                  <Card key={item.serviceRequestId} className="border-slate-200">
                    <CardContent className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                            <Wallet className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="font-bold text-slate-900">{item.requestNumber}</div>
                            <div className="text-[11px] text-slate-500">{item.customerName}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">{formatInr(item.collectedAmount)}</div>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] mt-0.5 ${
                              Number(item.pendingAmount) > 0
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {Number(item.pendingAmount) > 0
                              ? `Pending ${formatInr(item.pendingAmount)}`
                              : "Settled"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex justify-end pt-1 border-t border-slate-100">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 rounded-lg text-[11px] font-semibold"
                          onClick={() => setInvoiceServiceId(item.serviceRequestId)}
                        >
                          <FileText className="h-3 w-3 mr-1" /> Invoice / PDF / WhatsApp
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === "pending_approval" && (
            <div className="space-y-2">
              {pendingApprovalInvoices.length === 0 ? (
                <Card className="border-dashed border-slate-300">
                  <CardContent className="p-6 text-center text-xs text-slate-500">
                    No pending approval invoices.
                  </CardContent>
                </Card>
              ) : (
                pendingApprovalInvoices.map((inv: any) => (
                  <Card key={inv.serviceRequestId} className="border-amber-200">
                    <CardContent className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
                            <Clock className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="font-bold text-slate-900">
                              {inv.billNumber} · {inv.serviceType}
                            </div>
                            <div className="text-[11px] text-slate-500">{inv.customerName}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">{formatInr(inv.totalCharges)}</div>
                          <div className="text-[10px] text-slate-500">
                            Paid {formatInr(inv.customerPaidAmount)}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end pt-1 border-t border-amber-100">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 rounded-lg text-[11px] font-semibold"
                          onClick={() => setInvoiceServiceId(inv.serviceRequestId)}
                        >
                          <FileText className="h-3 w-3 mr-1" /> Invoice / PDF / WhatsApp
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === "customer_dues" && (
            <div className="space-y-2">
              {customerPendingDues.length === 0 ? (
                <Card className="border-dashed border-slate-300">
                  <CardContent className="p-6 text-center text-xs text-slate-500">
                    No pending customer dues.
                  </CardContent>
                </Card>
              ) : (
                customerPendingDues.map((due: any) => (
                  <Card key={due.serviceRequestId} className="border-rose-200">
                    <CardContent className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-rose-50 text-rose-600">
                            <FileWarning className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="font-bold text-slate-900">{due.requestNumber}</div>
                            <div className="text-[11px] text-slate-500">
                              {due.customerName}
                              {due.customerPhone ? ` · ${due.customerPhone}` : ""}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-rose-600">
                            Due {formatInr(due.customerBalanceDue)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Bill {formatInr(due.totalCharges)}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end pt-1 border-t border-rose-100">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 rounded-lg text-[11px] font-semibold"
                          onClick={() => setInvoiceServiceId(due.serviceRequestId)}
                        >
                          <FileText className="h-3 w-3 mr-1" /> Invoice / PDF / WhatsApp
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <Sheet open={submitOpen} onOpenChange={setSubmitOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl max-w-2xl mx-auto">
          <SheetHeader>
            <SheetTitle>Submit Cash / UPI Handover</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleSubmitHandover} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Cash Amount (INR)</Label>
                <Input type="number" min="0" value={cash} onChange={(e) => setCash(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">UPI Amount (INR)</Label>
                <Input type="number" min="0" value={upi} onChange={(e) => setUpi(e.target.value)} />
              </div>
            </div>
            <div>
              <Label className="text-xs">UPI Reference (Optional)</Label>
              <Input value={upiRef} onChange={(e) => setUpiRef(e.target.value)} placeholder="UTR / Ref" />
            </div>
            <div>
              <Label className="text-xs">Notes (Optional)</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <Button type="submit" disabled={submitting} className="w-full min-h-11 bg-[#1e3a5f] text-white">
              {submitting ? "Submitting..." : "Confirm Handover"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
      <FieldAgentInvoiceSheet
        open={Boolean(invoiceServiceId)}
        serviceRequestId={invoiceServiceId}
        onClose={() => setInvoiceServiceId(null)}
      />
    </StaffPortalLayout>
  );
}
