import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Download,
  ExternalLink,
  Info,
  Loader2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateISO } from "@/lib/date-utils";
import { useCompanyBranding } from "@/features/settings";
import { paymentsLedgerService } from "../services/payments-ledger.service";
import { formatInrAmount } from "../utils/payment-calculations";
import { exportPaymentsBreakdownPdf } from "../utils/payments-breakdown-pdf";
import type { OrgPaymentsOverview } from "@/types/payment.types";

type BreakdownPreset = "today" | "yesterday" | "custom";

export interface TodayBreakdownModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultOverview: OrgPaymentsOverview | null;
}

const getOffsetDateISO = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return formatDateISO(d);
};

export function TodayBreakdownModal({
  open,
  onOpenChange,
  defaultOverview,
}: TodayBreakdownModalProps) {
  const { branding } = useCompanyBranding();
  const router = useRouter();
  const todayISO = useMemo(() => getOffsetDateISO(0), []);
  const yesterdayISO = useMemo(() => getOffsetDateISO(-1), []);

  const [preset, setPreset] = useState<BreakdownPreset>("today");
  const [customFrom, setCustomFrom] = useState<string>(todayISO);
  const [customTo, setCustomTo] = useState<string>(todayISO);
  const [activeOverview, setActiveOverview] = useState<OrgPaymentsOverview | null>(defaultOverview);
  const [loading, setLoading] = useState(false);

  const selectedRange = useMemo(() => {
    if (preset === "today") return { fromDate: todayISO, toDate: todayISO };
    if (preset === "yesterday") return { fromDate: yesterdayISO, toDate: yesterdayISO };
    const from = customFrom || todayISO;
    const to = customTo && customTo >= from ? customTo : from;
    return { fromDate: from, toDate: to };
  }, [preset, todayISO, yesterdayISO, customFrom, customTo]);

  useEffect(() => {
    if (!open) return;
    if (preset === "today" && defaultOverview?.todayBreakdown?.fromDateKey === todayISO && defaultOverview?.todayBreakdown?.toDateKey === todayISO) {
      setActiveOverview(defaultOverview);
      return;
    }

    let cancelled = false;
    setLoading(true);
    paymentsLedgerService
      .getOverview({
        fromDate: selectedRange.fromDate,
        toDate: selectedRange.toDate,
      })
      .then((data) => {
        if (!cancelled) setActiveOverview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Failed to load breakdown data");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, preset, selectedRange.fromDate, selectedRange.toDate, defaultOverview, todayISO]);

  const bd = activeOverview?.todayBreakdown;
  const channels = bd?.channels ?? activeOverview?.todayChannels ?? [];
  const staffList = activeOverview?.todaySummary?.staffCashHoldingList ?? [];

  const periodLabel =
    selectedRange.fromDate === selectedRange.toDate
      ? selectedRange.fromDate
      : `${selectedRange.fromDate} → ${selectedRange.toDate}`;

  const openFullReport = (reportKey: string) => {
    onOpenChange(false);
    const qs = new URLSearchParams({
      report: reportKey,
      fromDate: selectedRange.fromDate,
      toDate: selectedRange.toDate,
    }).toString();
    void router.navigate({ to: `/reports?${qs}` as never });
  };

  const handleDownloadPdf = () => {
    if (!bd) {
      toast.error("Breakdown data is not loaded yet.");
      return;
    }
    const companyAddress = [branding?.addressLine1, branding?.addressLine2]
      .filter(Boolean)
      .join(", ");
    exportPaymentsBreakdownPdf(
      bd,
      {
        name: branding?.companyName,
        phone: branding?.companyPhone,
        email: branding?.companyEmail,
        gstin: branding?.gstin || undefined,
        address: companyAddress || undefined,
      },
      {
        openingCash: activeOverview?.todaySummary?.openingCash,
        closingCash: activeOverview?.todaySummary?.closingCash,
        staffCashHoldingList: staffList,
      }
    );
    toast.success("Downloaded Financial Breakdown PDF");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[820px] max-h-[90dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="pb-3 border-b space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                <span>Financial Breakdown</span>
                <Badge variant="outline" className="text-[11px] font-mono font-semibold">
                  {periodLabel}
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Modes, services, Warranty/AMC coverage, B2B/B2C &amp; category sales, credit notes, advances, dues, and outflows.
              </DialogDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs font-semibold cursor-pointer"
              onClick={handleDownloadPdf}
              disabled={loading || !bd}
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </Button>
          </div>

          {/* Date Filter Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            {(["today", "yesterday", "custom"] as const).map((p) => (
              <Button
                key={p}
                type="button"
                size="sm"
                variant={preset === p ? "default" : "outline"}
                className="h-7 px-3 text-xs font-semibold cursor-pointer capitalize"
                onClick={() => setPreset(p)}
              >
                {p === "custom" ? "Custom Date" : p}
              </Button>
            ))}
            {preset === "custom" && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Input
                  type="date"
                  value={customFrom}
                  max={todayISO}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCustomFrom(next);
                    if (customTo < next) setCustomTo(next);
                  }}
                  className="h-7 w-[135px] text-xs"
                />
                <span className="text-muted-foreground">to</span>
                <Input
                  type="date"
                  value={customTo}
                  min={customFrom}
                  max={todayISO}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-7 w-[135px] text-xs"
                />
              </div>
            )}
          </div>
        </DialogHeader>

        {loading || !bd ? (
          <div className="flex flex-col items-center justify-center py-14 text-xs text-muted-foreground gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Loading breakdown for {periodLabel}...
          </div>
        ) : (
          <Tabs defaultValue="overview" className="mt-2">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto gap-1 bg-muted/60 p-1">
              <TabsTrigger value="overview" className="text-xs font-semibold py-1.5">
                Overview &amp; Modes
              </TabsTrigger>
              <TabsTrigger value="services" className="text-xs font-semibold py-1.5">
                Services &amp; Coverage
              </TabsTrigger>
              <TabsTrigger value="sales" className="text-xs font-semibold py-1.5">
                Sales &amp; Categories
              </TabsTrigger>
              <TabsTrigger value="advances" className="text-xs font-semibold py-1.5">
                Advances, CN &amp; Dues
              </TabsTrigger>
              <TabsTrigger value="expenses" className="text-xs font-semibold py-1.5">
                Expenses &amp; POs
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: Overview & Payment Modes */}
            <TabsContent value="overview" className="space-y-4 mt-3">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
                  onClick={() => openFullReport("payment-mode-ledger")}
                >
                  Open Full Report <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                <div className="rounded-lg border bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <TrendingUp className="h-3 w-3" /> Received (+)
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    +{formatInrAmount(bd.receivedToday)}
                  </div>
                </div>
                <div className="rounded-lg border bg-rose-50/50 dark:bg-rose-950/20 p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-destructive">
                    <TrendingDown className="h-3 w-3" /> Paid Out (−)
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-destructive">
                    -{formatInrAmount(bd.paidOutToday)}
                  </div>
                </div>
                <div className="rounded-lg border bg-muted/40 p-3">
                  <div className="text-[11px] font-medium text-muted-foreground">Net Period Value</div>
                  <div className="mt-1 font-mono text-base font-bold text-foreground">
                    {formatInrAmount(bd.netToday)}
                  </div>
                </div>
                <div className="rounded-lg border bg-sky-50/50 dark:bg-sky-950/20 p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-400">
                    <Wallet className="h-3 w-3" /> Office Collected
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-sky-700 dark:text-sky-300">
                    {formatInrAmount(bd.officeCollectedToday)}
                  </div>
                </div>
                <div className="rounded-lg border bg-amber-50/50 dark:bg-amber-950/20 p-3">
                  <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Due (Overall)</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-700 dark:text-amber-300">
                    {formatInrAmount(
                      bd.salesBySegment.b2b.dueAmount +
                        bd.salesBySegment.b2c.dueAmount +
                        bd.services.customerDueAmount
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs rounded-lg border bg-muted/20 px-3 py-2">
                <div>
                  <span className="text-muted-foreground">Opening: </span>
                  <span className="font-mono font-semibold">{formatInrAmount(activeOverview?.todaySummary?.openingCash ?? 0)}</span>
                </div>
                <div className="text-center">
                  <span className="text-muted-foreground">Staff Held: </span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                    {formatInrAmount(bd.services.staffHeldAmount)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground">Closing: </span>
                  <span className="font-mono font-semibold">{formatInrAmount(activeOverview?.todaySummary?.closingCash ?? 0)}</span>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-[11px] uppercase text-muted-foreground font-semibold">
                      <th className="px-3 py-2">Payment Mode</th>
                      <th className="px-3 py-2 text-right">Received (+)</th>
                      <th className="px-3 py-2 text-right">Paid Out (−)</th>
                      <th className="px-3 py-2 text-right">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {channels.map((ch) => (
                      <tr key={ch.channel}>
                        <td className="px-3 py-2 font-semibold text-foreground">
                          {ch.channel}
                          <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">({ch.count})</span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">
                          +{formatInrAmount(ch.creditAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                          -{formatInrAmount(ch.debitAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-foreground">
                          {formatInrAmount(ch.netAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 bg-muted/40 font-bold text-foreground">
                      <td className="px-3 py-2.5">
                        Total
                        <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                          ({channels.reduce((s, c) => s + Number(c.count || 0), 0)})
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-emerald-600">
                        +{formatInrAmount(channels.reduce((s, c) => s + Number(c.creditAmount || 0), 0))}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-destructive">
                        -{formatInrAmount(channels.reduce((s, c) => s + Number(c.debitAmount || 0), 0))}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">
                        {formatInrAmount(channels.reduce((s, c) => s + Number(c.netAmount || 0), 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg border p-2.5">
                  <div className="text-[10px] text-muted-foreground uppercase">Due Cleared</div>
                  <div className="mt-0.5 font-mono font-bold text-emerald-600">
                    +{formatInrAmount(bd.advancesAndDues.dueClearedAmount)} ({bd.advancesAndDues.dueClearedCount})
                  </div>
                </div>
                <div className="rounded-lg border p-2.5">
                  <div className="text-[10px] text-muted-foreground uppercase">Expenses</div>
                  <div className="mt-0.5 font-mono font-bold text-destructive">
                    -{formatInrAmount(bd.outflows.expenseAmount)} ({bd.outflows.expenseCount})
                  </div>
                </div>
                <div className="rounded-lg border p-2.5">
                  <div className="text-[10px] text-muted-foreground uppercase">Stock PO Paid</div>
                  <div className="mt-0.5 font-mono font-bold text-destructive">
                    -{formatInrAmount(bd.outflows.purchaseOrderAmount)} ({bd.outflows.purchaseOrderCount})
                  </div>
                </div>
                <div className="rounded-lg border p-2.5">
                  <div className="text-[10px] text-muted-foreground uppercase">Refunds Given</div>
                  <div className="mt-0.5 font-mono font-bold text-destructive">
                    -{formatInrAmount(bd.advancesAndDues.refundReturnAmount)} ({bd.advancesAndDues.refundReturnCount})
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Services & Warranty / AMC Coverage */}
            <TabsContent value="services" className="space-y-4 mt-3">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
                  onClick={() => openFullReport("service-billing-coverage")}
                >
                  Open Full Report <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Wrench className="h-3 w-3" /> Completed &amp; Billed
                  </div>
                  <div className="mt-1 font-mono text-base font-bold">{bd.services.completedCount}</div>
                  <div className="text-[10px] text-muted-foreground">
                    Billed: {formatInrAmount(bd.services.billedAmount)}
                  </div>
                </div>
                <div className="rounded-lg border bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Customer Paid</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {formatInrAmount(bd.services.customerPaidAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.services.paidServiceCount} paid · {bd.services.zeroBillingCount} zero-bill
                  </div>
                </div>
                <div className="rounded-lg border bg-rose-50/50 dark:bg-rose-950/20 p-3">
                  <div className="text-[11px] text-destructive">Customer Due (Open)</div>
                  <div className="mt-1 font-mono text-base font-bold text-destructive">
                    {formatInrAmount(bd.services.customerDueAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.services.openInvoiceCount ?? 0} open invoice(s)
                  </div>
                </div>
                <div className="rounded-lg border bg-amber-50/50 dark:bg-amber-950/20 p-3">
                  <div className="text-[11px] text-amber-700 dark:text-amber-400">Held with Staff</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-700 dark:text-amber-300">
                    {formatInrAmount(bd.services.staffHeldAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Pending office handover
                  </div>
                </div>
                <div className="rounded-lg border bg-sky-50/50 dark:bg-sky-950/20 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-400">
                    <Wallet className="h-3 w-3" /> Office Collected
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-sky-700 dark:text-sky-300">
                    {formatInrAmount(bd.services.officeCollectedAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Paid − Staff Held
                  </div>
                </div>
              </div>

              {/* Complaints & Remarks Top Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border bg-rose-50/40 dark:bg-rose-950/15 px-3 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-muted-foreground">Complaints Raised</div>
                    <div className="text-[10px] text-muted-foreground">Linked service calls in period</div>
                  </div>
                  <div className="font-mono text-lg font-bold text-destructive">
                    {bd.services.complaintsCount ?? 0}
                  </div>
                </div>
                <div className="rounded-lg border bg-purple-50/40 dark:bg-purple-950/15 px-3 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-muted-foreground">Remarks (Recall)</div>
                    <div className="text-[10px] text-muted-foreground">Repeat complaints within recycle window</div>
                  </div>
                  <div className="font-mono text-lg font-bold text-purple-700 dark:text-purple-400">
                    {bd.services.remarksCount ?? 0}
                  </div>
                </div>
              </div>

              {/* Services by Product Category Table */}
              {(bd.services.byProductCategory?.length ?? 0) > 0 && (
                <div className="overflow-x-auto border rounded-lg">
                  <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Services by Product Category (Calls, Billing &amp; Coverage)
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[10px] uppercase text-muted-foreground">
                        <th className="px-2.5 py-2">Product Category</th>
                        <th className="px-2 py-2 text-right">Calls</th>
                        <th className="px-2 py-2 text-right">Paid</th>
                        <th className="px-2 py-2 text-right">Zero</th>
                        <th className="px-2.5 py-2 text-right">Actual Billing</th>
                        <th className="px-2.5 py-2 text-right">Collected</th>
                        <th className="px-2.5 py-2 text-right">Due</th>
                        <th className="px-2.5 py-2 text-right">Covered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {(bd.services.byProductCategory ?? []).map((pc) => (
                        <tr key={pc.category}>
                          <td className="px-2.5 py-2 font-semibold">{pc.category}</td>
                          <td className="px-2 py-2 text-right font-mono">{pc.callCount}</td>
                          <td className="px-2 py-2 text-right font-mono text-emerald-600">{pc.paidCount}</td>
                          <td className="px-2 py-2 text-right font-mono text-muted-foreground">{pc.zeroBillingCount}</td>
                          <td className="px-2.5 py-2 text-right font-mono font-semibold">{formatInrAmount(pc.billedAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-emerald-600">{formatInrAmount(pc.collectedAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-destructive">{formatInrAmount(pc.dueAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-amber-700 dark:text-amber-400">{formatInrAmount(pc.coveredValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Services by Category Table */}
              {(bd.services.byCategory?.length ?? 0) > 0 && (
                <div className="overflow-x-auto border rounded-lg">
                  <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Services by Category (Calls, Actual Billing &amp; Coverage)
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[10px] uppercase text-muted-foreground">
                        <th className="px-2.5 py-2">Category</th>
                        <th className="px-2 py-2 text-right">Calls</th>
                        <th className="px-2 py-2 text-right">Paid</th>
                        <th className="px-2 py-2 text-right">Zero</th>
                        <th className="px-2.5 py-2 text-right">Actual Billing</th>
                        <th className="px-2.5 py-2 text-right">Collected</th>
                        <th className="px-2.5 py-2 text-right">Due</th>
                        <th className="px-2.5 py-2 text-right">Covered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {(bd.services.byCategory ?? []).map((sc) => (
                        <tr key={sc.category}>
                          <td className="px-2.5 py-2 font-semibold">{sc.category}</td>
                          <td className="px-2 py-2 text-right font-mono">{sc.callCount}</td>
                          <td className="px-2 py-2 text-right font-mono text-emerald-600">{sc.paidCount}</td>
                          <td className="px-2 py-2 text-right font-mono text-muted-foreground">{sc.zeroBillingCount}</td>
                          <td className="px-2.5 py-2 text-right font-mono font-semibold">{formatInrAmount(sc.billedAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-emerald-600">{formatInrAmount(sc.collectedAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-destructive">{formatInrAmount(sc.dueAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-amber-700 dark:text-amber-400">{formatInrAmount(sc.coveredValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Category-level Services List */}
              {(bd.services.items?.length ?? 0) > 0 && (
                <div className="overflow-x-auto border rounded-lg">
                  <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Category-Level Services List ({bd.services.items?.length})
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[10px] uppercase text-muted-foreground">
                        <th className="px-2.5 py-2">SR / Invoice</th>
                        <th className="px-2.5 py-2">Customer</th>
                        <th className="px-2.5 py-2">Category</th>
                        <th className="px-2 py-2">Type</th>
                        <th className="px-2.5 py-2 text-right">Billing</th>
                        <th className="px-2.5 py-2 text-right">Paid</th>
                        <th className="px-2.5 py-2 text-right">Due</th>
                        <th className="px-2.5 py-2 text-right">Covered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {(bd.services.items ?? []).map((item) => (
                        <tr key={item.id}>
                          <td className="px-2.5 py-2 font-mono text-[11px]">
                            <div className="font-semibold text-foreground">{item.requestNumber || item.invoiceNumber}</div>
                            {item.requestNumber && (
                              <div className="text-[10px] text-muted-foreground">{item.invoiceNumber}</div>
                            )}
                          </td>
                          <td className="px-2.5 py-2 truncate max-w-[120px]">{item.customerName}</td>
                          <td className="px-2.5 py-2 text-[11px] text-muted-foreground">{item.category}</td>
                          <td className="px-2 py-2">
                            <Badge
                              variant="outline"
                              className={
                                item.serviceType === "Warranty"
                                  ? "border-amber-300 bg-amber-50 text-amber-700 text-[10px] px-1.5 py-0"
                                  : item.serviceType === "AMC"
                                    ? "border-sky-300 bg-sky-50 text-sky-700 text-[10px] px-1.5 py-0"
                                    : item.serviceType === "Open"
                                      ? "border-rose-300 bg-rose-50 text-destructive text-[10px] px-1.5 py-0"
                                      : "border-emerald-300 bg-emerald-50 text-emerald-700 text-[10px] px-1.5 py-0"
                              }
                            >
                              {item.serviceType}
                            </Badge>
                          </td>
                          <td className="px-2.5 py-2 text-right font-mono">{formatInrAmount(item.billedAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-emerald-600">{formatInrAmount(item.paidAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-destructive">{formatInrAmount(item.dueAmount)}</td>
                          <td className="px-2.5 py-2 text-right font-mono text-amber-700 dark:text-amber-400">{formatInrAmount(item.coveredValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="overflow-x-auto border rounded-lg">
                <div className="flex items-center gap-1.5 border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Zero-Billing Coverage Value Given (Warranty &amp; AMC)
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/20 text-left text-[11px] uppercase text-muted-foreground">
                      <th className="px-3 py-2">Coverage Type</th>
                      <th className="px-3 py-2 text-right">Services Count</th>
                      <th className="px-3 py-2 text-right">Value / Worth Given (Waived)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    <tr>
                      <td className="px-3 py-2 font-semibold">Warranty Covered</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.services.warrantyCount}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-amber-700 dark:text-amber-400">
                        {formatInrAmount(bd.services.warrantyValueGiven)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-semibold">AMC Covered</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.services.amcCount}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-sky-700 dark:text-sky-400">
                        {formatInrAmount(bd.services.amcValueGiven)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 bg-muted/40 font-bold">
                      <td className="px-3 py-2">Total Covered Value</td>
                      <td className="px-3 py-2 text-right font-mono">
                        {bd.services.warrantyCount + bd.services.amcCount}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {formatInrAmount(bd.services.warrantyValueGiven + bd.services.amcValueGiven)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {staffList.length > 0 && (
                <div className="overflow-x-auto border rounded-lg">
                  <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Cash Held with Staff (Pending Handover)
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[11px] uppercase text-muted-foreground">
                        <th className="px-3 py-2">Staff</th>
                        <th className="px-3 py-2 text-right">Collected</th>
                        <th className="px-3 py-2 text-right">Submitted</th>
                        <th className="px-3 py-2 text-right">To Submit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {staffList.map((st) => (
                        <tr key={st.staffId || st.staffName}>
                          <td className="px-3 py-2 font-semibold">{st.staffName}</td>
                          <td className="px-3 py-2 text-right font-mono">{formatInrAmount(st.collectedAmount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-600">{formatInrAmount(st.submittedAmount)}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-amber-600">{formatInrAmount(st.remainingAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>

            {/* TAB 3: Sales (B2B / B2C & Category-wise) */}
            <TabsContent value="sales" className="space-y-4 mt-3">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
                  onClick={() => openFullReport("sales-segment-category-report")}
                >
                  Open Full Report <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
              <div className="overflow-x-auto border rounded-lg">
                <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  B2B vs B2C Billing Summary
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/20 text-left text-[11px] uppercase text-muted-foreground">
                      <th className="px-3 py-2">Segment</th>
                      <th className="px-3 py-2 text-right">Invoices</th>
                      <th className="px-3 py-2 text-right">Total Billed</th>
                      <th className="px-3 py-2 text-right">Collected</th>
                      <th className="px-3 py-2 text-right">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    <tr>
                      <td className="px-3 py-2 font-semibold">B2B Sales</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.salesBySegment.b2b.count}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatInrAmount(bd.salesBySegment.b2b.billedAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">{formatInrAmount(bd.salesBySegment.b2b.collectedAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">{formatInrAmount(bd.salesBySegment.b2b.dueAmount)}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-semibold">B2C Sales</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.salesBySegment.b2c.count}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatInrAmount(bd.salesBySegment.b2c.billedAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">{formatInrAmount(bd.salesBySegment.b2c.collectedAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">{formatInrAmount(bd.salesBySegment.b2c.dueAmount)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 bg-muted/40 font-bold">
                      <td className="px-3 py-2">Total</td>
                      <td className="px-3 py-2 text-right font-mono">
                        {bd.salesBySegment.b2b.count + bd.salesBySegment.b2c.count}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {formatInrAmount(bd.salesBySegment.b2b.billedAmount + bd.salesBySegment.b2c.billedAmount)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-600">
                        {formatInrAmount(bd.salesBySegment.b2b.collectedAmount + bd.salesBySegment.b2c.collectedAmount)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-destructive">
                        {formatInrAmount(bd.salesBySegment.b2b.dueAmount + bd.salesBySegment.b2c.dueAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {(bd.salesByProductCategory?.length ?? 0) > 0 && (
                <div className="overflow-x-auto border rounded-lg">
                  <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Product Category-wise Sales &amp; Due Breakdown
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[11px] uppercase text-muted-foreground">
                        <th className="px-3 py-2">Product Category</th>
                        <th className="px-3 py-2 text-right">Count</th>
                        <th className="px-3 py-2 text-right">Total Sale</th>
                        <th className="px-3 py-2 text-right">Collected</th>
                        <th className="px-3 py-2 text-right">Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {(bd.salesByProductCategory ?? []).map((pc) => (
                        <tr key={pc.category}>
                          <td className="px-3 py-2 font-semibold">{pc.category}</td>
                          <td className="px-3 py-2 text-right font-mono">{pc.count}</td>
                          <td className="px-3 py-2 text-right font-mono">{formatInrAmount(pc.billedAmount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">{formatInrAmount(pc.collectedAmount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">{formatInrAmount(pc.dueAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="overflow-x-auto border rounded-lg">
                <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  Category-wise Sales &amp; Due Breakdown
                </div>
                {bd.salesByCategory.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    No sales invoices recorded for {periodLabel}.
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[11px] uppercase text-muted-foreground">
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2 text-right">Count</th>
                        <th className="px-3 py-2 text-right">Total Sale</th>
                        <th className="px-3 py-2 text-right">Collected</th>
                        <th className="px-3 py-2 text-right">Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {bd.salesByCategory.map((cat) => (
                        <tr key={cat.category}>
                          <td className="px-3 py-2 font-semibold">{cat.category}</td>
                          <td className="px-3 py-2 text-right font-mono">{cat.count}</td>
                          <td className="px-3 py-2 text-right font-mono">{formatInrAmount(cat.billedAmount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-600 font-semibold">{formatInrAmount(cat.collectedAmount)}</td>
                          <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">{formatInrAmount(cat.dueAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </TabsContent>

            {/* TAB 4: Advances, Credit Notes, Dues & Expenses */}
            <TabsContent value="advances" className="space-y-4 mt-3">
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
                  onClick={() => openFullReport("credit-note-advance-ledger")}
                >
                  Advances &amp; CN Report <ExternalLink className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
                  onClick={() => openFullReport("payments-collection")}
                >
                  Due Clearance Report <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border bg-emerald-50/40 dark:bg-emerald-950/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Product Credit Notes Received</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                    +{formatInrAmount(bd.advancesAndDues.productCreditNoteAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{bd.advancesAndDues.productCreditNoteCount} deposit(s)</div>
                </div>
                <div className="rounded-lg border bg-sky-50/40 dark:bg-sky-950/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Direct Advance Payments Received</div>
                  <div className="mt-1 font-mono text-base font-bold text-sky-700 dark:text-sky-300">
                    +{formatInrAmount(bd.advancesAndDues.directAdvanceAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{bd.advancesAndDues.directAdvanceCount} advance(s)</div>
                </div>
                <div className="rounded-lg border bg-rose-50/40 dark:bg-rose-950/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Advance / CN Refunds Returned</div>
                  <div className="mt-1 font-mono text-base font-bold text-destructive">
                    -{formatInrAmount(bd.advancesAndDues.refundReturnAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{bd.advancesAndDues.refundReturnCount} refund(s)</div>
                </div>
                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="text-[11px] text-muted-foreground">Due Cleared</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-600">
                    +{formatInrAmount(bd.advancesAndDues.dueClearedAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.advancesAndDues.dueClearedCount} cleared · {bd.advancesAndDues.dueCollectionCount} partial ({formatInrAmount(bd.advancesAndDues.dueCollectionAmount)})
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  Expenses &amp; Outflows Breakdown
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/20 text-left text-[11px] uppercase text-muted-foreground">
                      <th className="px-3 py-2">Outflow Type</th>
                      <th className="px-3 py-2 text-right">Count</th>
                      <th className="px-3 py-2 text-right">Worth (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    <tr>
                      <td className="px-3 py-2 font-semibold">Operating Expenses</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.outflows.expenseCount}</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                        -{formatInrAmount(bd.outflows.expenseAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-semibold">Stock Purchase (PO) Payments</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.outflows.purchaseOrderCount}</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                        -{formatInrAmount(bd.outflows.purchaseOrderAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-semibold">Customer Refunds</td>
                      <td className="px-3 py-2 text-right font-mono">{bd.advancesAndDues.refundReturnCount}</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                        -{formatInrAmount(bd.outflows.refundAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-semibold">Sales Return Refunds</td>
                      <td className="px-3 py-2 text-right font-mono">—</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                        -{formatInrAmount(bd.outflows.salesReturnRefundAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-semibold">Referral Payouts</td>
                      <td className="px-3 py-2 text-right font-mono">—</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive font-semibold">
                        -{formatInrAmount(bd.outflows.referralPayoutAmount)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 bg-muted/40 font-bold">
                      <td className="px-3 py-2">Total Outflows</td>
                      <td className="px-3 py-2 text-right font-mono">—</td>
                      <td className="px-3 py-2 text-right font-mono text-destructive">
                        -{formatInrAmount(bd.outflows.totalOutflowAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </TabsContent>

            {/* TAB 5: Expenses, Product Purchases & All Outflows */}
            <TabsContent value="expenses" className="space-y-4 mt-3">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
                  onClick={() => openFullReport("expense-summary")}
                >
                  Open Full Report <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-lg border bg-rose-50/50 dark:bg-rose-950/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Operating Expenses</div>
                  <div className="mt-1 font-mono text-base font-bold text-destructive">
                    -{formatInrAmount(bd.outflows.expenseAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.outflows.expenseCount} expense(s)
                  </div>
                </div>
                <div className="rounded-lg border bg-amber-50/50 dark:bg-amber-950/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Product Purchases (PO)</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-700 dark:text-amber-300">
                    -{formatInrAmount(bd.outflows.purchaseOrderAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.outflows.purchaseOrderCount} payment(s)
                  </div>
                </div>
                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="text-[11px] text-muted-foreground">Refunds &amp; Payouts</div>
                  <div className="mt-1 font-mono text-base font-bold text-destructive">
                    -{formatInrAmount(
                      bd.outflows.refundAmount +
                        bd.outflows.salesReturnRefundAmount +
                        bd.outflows.referralPayoutAmount
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.advancesAndDues.refundReturnCount} refund(s)
                  </div>
                </div>
                <div className="rounded-lg border bg-rose-100/60 dark:bg-rose-950/40 p-3">
                  <div className="text-[11px] font-medium text-destructive">Total Spent Out</div>
                  <div className="mt-1 font-mono text-base font-bold text-destructive">
                    -{formatInrAmount(bd.outflows.totalOutflowAmount)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bd.outflows.items?.length ?? 0} total transaction(s)
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <div className="border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
                  All Expenses, Product Purchases &amp; Outflows ({bd.outflows.items?.length ?? 0})
                </div>
                {(bd.outflows.items?.length ?? 0) === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    No expenses or purchase outflows recorded for {periodLabel}.
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/20 text-left text-[10px] uppercase text-muted-foreground">
                        <th className="px-2.5 py-2">Ref / Code</th>
                        <th className="px-2.5 py-2">Type</th>
                        <th className="px-2.5 py-2">Party / Payee</th>
                        <th className="px-2.5 py-2">Mode</th>
                        <th className="px-2.5 py-2">Details / Remarks</th>
                        <th className="px-2.5 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {(bd.outflows.items ?? []).map((item) => (
                        <tr key={item.id}>
                          <td className="px-2.5 py-2 font-mono text-[11px] font-semibold text-foreground">
                            {item.documentNumber}
                          </td>
                          <td className="px-2.5 py-2">
                            <Badge
                              variant="outline"
                              className={
                                item.category === "Supplier Purchase"
                                  ? "border-amber-300 bg-amber-50 text-amber-700 text-[10px] px-1.5 py-0"
                                  : item.category === "Operating Expense"
                                    ? "border-rose-300 bg-rose-50 text-destructive text-[10px] px-1.5 py-0"
                                    : "border-slate-300 bg-slate-50 text-slate-700 text-[10px] px-1.5 py-0"
                              }
                            >
                              {item.category}
                            </Badge>
                          </td>
                          <td className="px-2.5 py-2 truncate max-w-[120px]">{item.partyName}</td>
                          <td className="px-2.5 py-2 text-[11px] text-muted-foreground">{item.paymentMode}</td>
                          <td className="px-2.5 py-2 text-[11px] text-muted-foreground truncate max-w-[160px]">
                            {item.remarks || "—"}
                          </td>
                          <td className="px-2.5 py-2 text-right font-mono font-bold text-destructive">
                            -{formatInrAmount(item.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 bg-muted/40 font-bold">
                        <td className="px-2.5 py-2" colSpan={5}>
                          Total Outflows
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono text-destructive">
                          -{formatInrAmount(bd.outflows.totalOutflowAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
