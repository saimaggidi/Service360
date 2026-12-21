import React, { useCallback, useEffect, useMemo, useState } from "react";
import { IndianRupee, Loader2, Receipt, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  const [payoutTypeFilter, setPayoutTypeFilter] = useState("all");

  const filteredPayoutLogs = useMemo(() => {
    const logs = data?.payoutLogs ?? [];
    return logs.filter((row) => {
      if (
        payoutTypeFilter !== "all" &&
        row.category.toLowerCase() !== payoutTypeFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [data?.payoutLogs, payoutTypeFilter]);

  const filteredPayoutSummary = useMemo(() => {
    const totalPaid = filteredPayoutLogs.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const salaryPaid = filteredPayoutLogs
      .filter((row) => row.category.toLowerCase().includes("salary"))
      .reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const otherPayouts = Math.max(0, totalPaid - salaryPaid);
    return {
      totalPaid,
      salaryPaid,
      otherPayouts,
      transactionCount: filteredPayoutLogs.length,
    };
  }, [filteredPayoutLogs]);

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

  return (
    <StaffPortalLayout title="Payrolls & Allowances" subtitle="Monthly salaries, allowances & payout records">
      <div className="flex items-center justify-between gap-2">
        <Input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="h-10 w-44 bg-white"
        />
        <Badge variant="outline" className="h-8 px-3 bg-white text-slate-700 font-semibold">
          {data?.monthYear || month}
        </Badge>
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
              {data.structure.medicalAllowance > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Medical Allowance</span>
                  <span className="font-semibold text-emerald-600">
                    +{formatInr(data.structure.medicalAllowance)}
                  </span>
                </div>
              )}
              {data.structure.specialAllowance > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Monthly Incentive / Special Allowance</span>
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
              Allowances ({data.allowances.length})
            </div>
            {data.allowances.length === 0 ? (
              <Card className="border-dashed border-slate-300">
                <CardContent className="p-5 text-center text-xs text-slate-500">
                  No additional allowances recorded for {data.monthYear}.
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

          {/* Live Payout Summary & Payroll/Payout Logs (Travel, TA, DA, Salaries, Expenses) */}
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-3 gap-2">
              <Card className="border-slate-200">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                    <span>Total Paid</span>
                    <Wallet className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <div className="text-base font-extrabold text-slate-900 mt-1">
                    {formatInr(filteredPayoutSummary.totalPaid)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {filteredPayoutSummary.transactionCount} txn(s)
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200">
                <CardContent className="p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Salary Paid</div>
                  <div className="text-base font-extrabold text-emerald-700 mt-1">
                    {formatInr(filteredPayoutSummary.salaryPaid)}
                  </div>
                  <div className="text-[10px] text-slate-500">Salary payouts</div>
                </CardContent>
              </Card>

              <Card className="border-slate-200">
                <CardContent className="p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Other Payouts</div>
                  <div className="text-base font-extrabold text-amber-700 mt-1">
                    {formatInr(filteredPayoutSummary.otherPayouts)}
                  </div>
                  <div className="text-[10px] text-slate-500">Travel, TA, DA &amp; claims</div>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                Payroll &amp; Payout Logs ({filteredPayoutLogs.length})
              </div>
              <div className="flex items-center gap-2">
                <Select value={payoutTypeFilter} onValueChange={setPayoutTypeFilter}>
                  <SelectTrigger className="h-8 w-[140px] bg-white text-xs">
                    <SelectValue placeholder="All Payments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Payments</SelectItem>
                    {(data.payoutSummary?.categories ?? []).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filteredPayoutLogs.length === 0 ? (
              <Card className="border-dashed border-slate-300">
                <CardContent className="p-5 text-center text-xs text-slate-500">
                  No salary, travel, TA, DA, or expense payouts recorded yet.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {filteredPayoutLogs.map((log) => (
                  <Card key={log.expenseId} className="border-slate-200">
                    <CardContent className="p-3.5 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">{log.expenseNumber}</span>
                          <Badge className="bg-emerald-100 text-emerald-800 border-0 text-[10px]">
                            {log.category}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Paid on <span className="font-medium text-slate-800">{log.expenseDate}</span> ·{" "}
                          {log.paymentMode}
                        </div>
                        {(log.description || log.notes) && (
                          <div className="text-[11px] text-slate-500 truncate">
                            {log.description || log.notes}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold text-slate-900">
                          {formatInr(log.amount)}
                        </div>
                        <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] mt-1">
                          {log.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </StaffPortalLayout>
  );
}
