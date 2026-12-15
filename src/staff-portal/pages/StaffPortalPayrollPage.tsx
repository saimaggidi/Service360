import React, { useCallback, useEffect, useState } from "react";
import { IndianRupee, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService, type StaffPortalPayrollDto } from "../services/staff-portal.service";

const formatInr = (v: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Number(v || 0),
  );

export function StaffPortalPayrollPage() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [data, setData] = useState<StaffPortalPayrollDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [claimOpen, setClaimOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await staffPortalService.getPayroll(month));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load payroll");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await staffPortalService.createAllowanceClaim({
        title: title.trim(),
        category: "Reimbursement",
        amount: Number(amount),
        monthYear: month,
        notes: notes.trim() || undefined,
      });
      toast.success("Allowance claim submitted");
      setClaimOpen(false);
      setTitle("");
      setAmount("");
      setNotes("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit allowance claim");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StaffPortalLayout title="Payroll & Allowances" subtitle="Monthly salary slip & reimbursement claims">
      <div className="flex items-center justify-between gap-2">
        <Input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="h-10 w-44 bg-white"
        />
        <Button
          size="sm"
          onClick={() => setClaimOpen(true)}
          className="h-10 bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Claim Allowance
        </Button>
      </div>

      {loading || !data ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e3a5f]" />
        </div>
      ) : (
        <>
          <Card className="border-0 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-100 font-medium">Net Payable ({data.monthYear})</div>
                <div className="text-2xl font-extrabold mt-1">{formatInr(data.slip.netPay)}</div>
                <div className="text-[11px] text-emerald-100/90 mt-1">
                  {data.slip.presentDays} present days · {data.slip.leaveDays} leaves
                </div>
              </div>
              <Badge className="bg-white/20 text-white border-0">{data.slip.paymentStatus}</Badge>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardContent className="p-4 space-y-2.5 text-xs">
              <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <IndianRupee className="h-4 w-4 text-emerald-600" />
                Earnings & Deductions
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Monthly Base Salary</span>
                <span className="font-semibold">{formatInr(data.slip.basicPay)}</span>
              </div>
              {data.slip.hra > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">House Rent Allowance (HRA)</span>
                  <span className="font-semibold text-emerald-600">+{formatInr(data.slip.hra)}</span>
                </div>
              )}
              {data.structure.conveyanceAllowance > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Conveyance Allowance</span>
                  <span className="font-semibold text-emerald-600">
                    +{formatInr(data.structure.conveyanceAllowance)}
                  </span>
                </div>
              )}
              {data.structure.specialAllowance > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Monthly Incentive</span>
                  <span className="font-semibold text-emerald-600">
                    +{formatInr(data.structure.specialAllowance)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Total Allowances</span>
                <span className="font-semibold text-emerald-600">+{formatInr(data.slip.allowancesTotal)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Deductions (PF / ESI / TDS)</span>
                <span className="font-semibold text-rose-600">-{formatInr(data.slip.deductionsTotal)}</span>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Allowance Claims ({data.allowances.length})
            </div>
            {data.allowances.length === 0 ? (
              <Card className="border-dashed border-slate-300">
                <CardContent className="p-5 text-center text-xs text-slate-500">
                  No allowance claims for {data.monthYear}.
                </CardContent>
              </Card>
            ) : (
              data.allowances.map((item) => (
                <Card key={item.allowanceId} className="border-slate-200">
                  <CardContent className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500">{item.category}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{formatInr(item.amount)}</div>
                      <Badge variant="secondary" className="text-[10px] mt-0.5">
                        {item.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </>
      )}

      <Sheet open={claimOpen} onOpenChange={setClaimOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl max-w-2xl mx-auto">
          <SheetHeader>
            <SheetTitle>Submit Allowance Claim</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleSubmitClaim} className="mt-4 space-y-3">
            <div>
              <Label className="text-xs">Title (e.g. Fuel / Travel Allowance)</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div>
              <Label className="text-xs">Amount (INR)</Label>
              <Input
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="text-xs">Notes (Optional)</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <Button type="submit" disabled={submitting} className="w-full min-h-11 bg-emerald-600 text-white">
              {submitting ? "Submitting..." : "Submit Claim"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </StaffPortalLayout>
  );
}
