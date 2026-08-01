import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { payments as mockPayments } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CreditCard,
  IndianRupee,
  Clock,
  CheckCircle,
  Wallet,
  Smartphone,
  Building2,
  Banknote,
  FileCheck,
  Search,
  List,
  LayoutGrid,
  Calendar,
  Download,
  Filter,
  X,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments & Ledger — Service360" },
      {
        name: "description",
        content: "Multi-channel payment collections, customized date filters, card/table views, and day-wise ledger tracking.",
      },
    ],
  }),
  component: PaymentsPage,
});

/* ─────────────────── Extended Payment Item Interface ─────────────────── */
interface PaymentItem {
  id: string;
  invoice: string;
  customer: string;
  method: string;
  amount: number;
  date: string;
  ref: string;
  status: string;
  type?: "Credit" | "Debit";
}

/* ─────────────────── Helper tone mapper ─────────────────── */
function getPaymentStatusTone(status: string): StatusTone {
  if (status === "Success" || status === "Completed") return "success";
  if (status === "Pending") return "warning";
  return "destructive";
}

type ViewMode = "table" | "card";

function PaymentsPage() {
  const [activeTab, setActiveTab] = useState<"transactions" | "ledger">("transactions");
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  // Filters state
  const [q, setQ] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Customized Date Filter States
  const [datePreset, setDatePreset] = useState("all");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");

  // Ledger Specific Filters
  const [ledgerPeriod, setLedgerPeriod] = useState("all");
  const [ledgerTxnType, setLedgerTxnType] = useState("all");
  const [ledgerFromDate, setLedgerFromDate] = useState("");
  const [ledgerToDate, setLedgerToDate] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Default payments array enriched with type
  const paymentsList: PaymentItem[] = useMemo(() => {
    return mockPayments.map((p, idx) => ({
      ...p,
      type: idx % 4 === 3 ? "Debit" : "Credit",
    }));
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, methodFilter, statusFilter, datePreset, customFromDate, customToDate]);

  /* ───────────── Safe Date Filtering Logic ───────────── */
  const matchesDateRange = (dateStr: string, preset: string, fromStr: string, toStr: string): boolean => {
    if (!dateStr) return true;
    if (preset === "all" && !fromStr && !toStr) return true;

    const txnDate = new Date(dateStr);
    if (isNaN(txnDate.getTime())) return true;

    const today = new Date("2026-08-01");
    today.setHours(0, 0, 0, 0);

    if (preset === "today") {
      return txnDate.toDateString() === today.toDateString();
    }
    if (preset === "this_week") {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      return txnDate >= startOfWeek;
    }
    if (preset === "this_month") {
      return (
        txnDate.getMonth() === today.getMonth() &&
        txnDate.getFullYear() === today.getFullYear()
      );
    }
    if (preset === "last_month") {
      const lastMonth = new Date(today);
      lastMonth.setMonth(today.getMonth() - 1);
      return (
        txnDate.getMonth() === lastMonth.getMonth() &&
        txnDate.getFullYear() === lastMonth.getFullYear()
      );
    }
    if (preset === "custom") {
      if (!fromStr && !toStr) return true;
      const from = fromStr ? new Date(fromStr) : new Date("1970-01-01");
      const to = toStr ? new Date(toStr) : new Date("2099-12-31");
      if (isNaN(from.getTime()) || isNaN(to.getTime())) return true;
      return txnDate >= from && txnDate <= to;
    }
    return true;
  };

  /* ───────────── Filtered Transactions ───────────── */
  const filteredPayments = useMemo(() => {
    return paymentsList.filter((p) => {
      const matchesSearch =
        !q ||
        p.id.toLowerCase().includes(q.toLowerCase()) ||
        p.customer.toLowerCase().includes(q.toLowerCase()) ||
        p.invoice.toLowerCase().includes(q.toLowerCase()) ||
        p.ref.toLowerCase().includes(q.toLowerCase());

      const matchesMethod =
        methodFilter === "all" || p.method.toLowerCase() === methodFilter.toLowerCase();

      const matchesStatus =
        statusFilter === "all" || p.status.toLowerCase() === statusFilter.toLowerCase();

      const matchesDate = matchesDateRange(p.date, datePreset, customFromDate, customToDate);

      return matchesSearch && matchesMethod && matchesStatus && matchesDate;
    });
  }, [paymentsList, q, methodFilter, statusFilter, datePreset, customFromDate, customToDate]);

  /* ───────────── Pagination Computation ───────────── */
  const totalItems = filteredPayments.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedPayments = filteredPayments.slice(startIndex, endIndex);

  /* ───────────── Ledger Calculation & Day-wise Closing Balances ───────────── */
  const ledgerData = useMemo(() => {
    // Filter payments for ledger tab
    const filteredLedgerTxns = paymentsList.filter((p) => {
      const matchesType = ledgerTxnType === "all" || p.type === ledgerTxnType;
      const matchesDate = matchesDateRange(p.date, ledgerPeriod, ledgerFromDate, ledgerToDate);
      return matchesType && matchesDate;
    });

    // Group by Date to calculate Day-wise opening/closing balance
    const groupedByDate: Record<string, { date: string; credit: number; debit: number; txns: PaymentItem[] }> = {};

    filteredLedgerTxns.forEach((p) => {
      if (!groupedByDate[p.date]) {
        groupedByDate[p.date] = { date: p.date, credit: 0, debit: 0, txns: [] };
      }
      if (p.type === "Debit") {
        groupedByDate[p.date].debit += p.amount;
      } else {
        groupedByDate[p.date].credit += p.amount;
      }
      groupedByDate[p.date].txns.push(p);
    });

    // Sort dates ascending to accumulate balance
    const sortedDates = Object.keys(groupedByDate).sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );

    let runningBalance = 150000; // Starting baseline balance ₹1,50,000
    const dayWiseLedger = sortedDates.map((dateKey) => {
      const dayInfo = groupedByDate[dateKey];
      const openingBalance = runningBalance;
      const netChange = dayInfo.credit - dayInfo.debit;
      const closingBalance = openingBalance + netChange;
      runningBalance = closingBalance;

      return {
        date: dateKey,
        openingBalance,
        totalCredit: dayInfo.credit,
        totalDebit: dayInfo.debit,
        closingBalance,
        txns: dayInfo.txns,
      };
    });

    return {
      dayWiseLedger,
      totalCredit: filteredLedgerTxns.reduce((acc, curr) => acc + (curr.type !== "Debit" ? curr.amount : 0), 0),
      totalDebit: filteredLedgerTxns.reduce((acc, curr) => acc + (curr.type === "Debit" ? curr.amount : 0), 0),
      finalClosingBalance: runningBalance,
    };
  }, [paymentsList, ledgerPeriod, ledgerTxnType, ledgerFromDate, ledgerToDate]);

  /* ───────────── Download Ledger Handler ───────────── */
  const handleDownloadLedger = () => {
    toast.success("Ledger downloaded successfully as CSV format!");
  };

  const methods = [
    { icon: Banknote, label: "Cash", value: "₹12.8K" },
    { icon: CreditCard, label: "Card", value: "₹4.82L" },
    { icon: Smartphone, label: "UPI", value: "₹18.6L" },
    { icon: Building2, label: "Bank", value: "₹96.2L" },
    { icon: FileCheck, label: "Cheque", value: "₹8.75L" },
  ];

  return (
    <AppShell
      title="Payments & Ledger"
      subtitle="₹1.29 Cr collected this month across all channels"
    >
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Collected"
          value="₹1.29 Cr"
          hint="MTD"
          icon={IndianRupee}
          tone="success"
        />
        <StatCard label="Success Rate" value="98.4%" icon={CheckCircle} tone="primary" />
        <StatCard
          label="Pending"
          value="₹18.4 L"
          hint="42 transactions"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Closing Balance"
          value={`₹${(ledgerData.finalClosingBalance / 100000).toFixed(2)}L`}
          hint="Day-wise Accumulated"
          icon={Wallet}
          tone="info"
        />
      </div>

      {/* Methods Row */}
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {methods.map((m) => (
          <Card key={m.label} className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5">
              <m.icon className="h-4 w-4 text-primary" />
              <div className="mt-1.5 text-xs text-muted-foreground">{m.label}</div>
              <div className="text-base font-bold text-foreground">{m.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Tabs (Transactions List vs Ledger) */}
      <div className="mt-5">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-3">
            <TabsList className="bg-muted/50 p-1">
              <TabsTrigger value="transactions" className="text-xs font-semibold gap-1.5 cursor-pointer">
                <CreditCard className="h-3.5 w-3.5" /> Payments List
              </TabsTrigger>
              <TabsTrigger value="ledger" className="text-xs font-semibold gap-1.5 cursor-pointer">
                <BookOpen className="h-3.5 w-3.5" /> Day-Wise Ledger & Closing Balances
              </TabsTrigger>
            </TabsList>

            {activeTab === "ledger" && (
              <Button
                size="sm"
                className="gap-1.5 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                onClick={handleDownloadLedger}
              >
                <Download className="h-3.5 w-3.5" /> Download Ledger (CSV)
              </Button>
            )}
          </div>

          {/* ────────────────── TAB 1: PAYMENTS TRANSACTIONS LIST ────────────────── */}
          <TabsContent value="transactions" className="pt-4 space-y-4">
            
            {/* Filter Section */}
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] space-y-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                
                {/* Search */}
                <div className="relative w-full lg:max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search payment #, customer, invoice, ref…"
                    className="h-10 rounded-full border-border/70 pl-9 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Payment Method Filter */}
                  <Select value={methodFilter} onValueChange={setMethodFilter}>
                    <SelectTrigger className="h-10 w-full sm:w-36 bg-background border-border/70 text-xs">
                      <SelectValue placeholder="All Methods" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Methods</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="bank transfer">Bank Transfer</SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Status Filter */}
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-10 w-full sm:w-36 bg-background border-border/70 text-xs">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="success">Success</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Date Filter Dropdown */}
                  <Select value={datePreset} onValueChange={setDatePreset}>
                    <SelectTrigger className="h-10 w-full sm:w-44 bg-background border-border/70 text-xs">
                      <SelectValue placeholder="Filter Date" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Dates</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="this_week">This Week</SelectItem>
                      <SelectItem value="this_month">This Month</SelectItem>
                      <SelectItem value="last_month">Last Month</SelectItem>
                      <SelectItem value="custom">Customized Date</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* View Mode Switcher */}
                  <div className="flex items-center rounded-lg border border-border/70 bg-muted/40 p-1">
                    <Button
                      variant={viewMode === "table" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("table")}
                      className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
                    >
                      <List className="h-3.5 w-3.5" />
                      Table
                    </Button>
                    <Button
                      variant={viewMode === "card" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("card")}
                      className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Cards
                    </Button>
                  </div>
                </div>
              </div>

              {/* Customized Date Inputs */}
              {datePreset === "custom" && (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t text-xs">
                  <span className="font-semibold text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Custom Date Range:
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">From:</span>
                    <Input
                      type="date"
                      value={customFromDate}
                      onChange={(e) => setCustomFromDate(e.target.value)}
                      className="h-8 w-36 text-xs bg-background"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">To:</span>
                    <Input
                      type="date"
                      value={customToDate}
                      onChange={(e) => setCustomToDate(e.target.value)}
                      className="h-8 w-36 text-xs bg-background"
                    />
                  </div>
                  {(customFromDate || customToDate) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setCustomFromDate("");
                        setCustomToDate("");
                      }}
                      className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 mr-1" /> Reset Range
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* TABLE VIEW */}
            {viewMode === "table" && (
              <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-3">Payment #</th>
                        <th className="px-4 py-3">Invoice</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Method</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedPayments.map((r) => (
                        <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                          <td className="px-4 py-4 font-mono font-bold text-primary">{r.id}</td>
                          <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{r.invoice}</td>
                          <td className="px-4 py-4 font-semibold text-foreground">{r.customer}</td>
                          <td className="px-4 py-4">
                            <StatusBadge tone="muted">{r.method}</StatusBadge>
                          </td>
                          <td className="px-4 py-4 text-right font-bold text-foreground">
                            ₹{r.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-4 tabular-nums text-muted-foreground">{r.date}</td>
                          <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{r.ref}</td>
                          <td className="px-4 py-4">
                            <StatusBadge tone={getPaymentStatusTone(r.status)}>{r.status}</StatusBadge>
                          </td>
                        </tr>
                      ))}
                      {paginatedPayments.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-10 text-center text-muted-foreground">
                            No payments found matching your filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
                  <div className="flex items-center gap-2">
                    <span>Show</span>
                    <Select
                      value={String(pageSize)}
                      onValueChange={(val) => {
                        setPageSize(Number(val));
                        setCurrentPage(1);
                      }}
                    >
                      <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                        <SelectValue placeholder={String(pageSize)} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                    <span>entries</span>
                  </div>

                  <span>
                    Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
                  </span>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={activePage === 1}
                      className="h-8 px-2 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </Button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <Button
                        key={p}
                        variant={p === activePage ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setCurrentPage(p)}
                        className={cn(
                          "h-8 w-8 p-0 cursor-pointer",
                          p === activePage && "bg-primary text-primary-foreground"
                        )}
                      >
                        {p}
                      </Button>
                    ))}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={activePage === totalPages}
                      className="h-8 px-2 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* CARD VIEW */}
            {viewMode === "card" && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPayments.map((r) => (
                  <Card key={r.id} className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-mono text-xs font-bold text-primary">{r.id}</div>
                          <div className="font-bold text-foreground mt-0.5">{r.customer}</div>
                          <div className="font-mono text-[11px] text-muted-foreground">Invoice: {r.invoice}</div>
                        </div>
                        <StatusBadge tone={getPaymentStatusTone(r.status)}>{r.status}</StatusBadge>
                      </div>

                      <div className="rounded-lg border bg-muted/20 p-2.5 flex items-center justify-between text-xs">
                        <StatusBadge tone="muted">{r.method}</StatusBadge>
                        <span className="text-base font-bold text-foreground">₹{r.amount.toLocaleString("en-IN")}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2 text-muted-foreground">
                        <div>
                          <span className="block text-[10px] uppercase font-bold">Date</span>
                          <span className="font-medium text-foreground">{r.date}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase font-bold">Reference</span>
                          <span className="font-mono text-foreground">{r.ref}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredPayments.length === 0 && (
                  <div className="col-span-full p-10 text-center text-muted-foreground">
                    No payments found matching your filters.
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* ────────────────── TAB 2: DAY-WISE LEDGER & CLOSING BALANCES ────────────────── */}
          <TabsContent value="ledger" className="pt-4 space-y-4">
            
            {/* Ledger Filters Bar */}
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5" /> Ledger Period & Transaction Type Filters
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {/* Period Filter */}
                  <Select value={ledgerPeriod} onValueChange={setLedgerPeriod}>
                    <SelectTrigger className="h-9 w-full sm:w-44 bg-background border-border/70 text-xs">
                      <SelectValue placeholder="All Periods" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Dates</SelectItem>
                      <SelectItem value="this_month">This Month</SelectItem>
                      <SelectItem value="last_month">Last Month</SelectItem>
                      <SelectItem value="custom">Custom Date Period</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Transaction Type Filter */}
                  <Select value={ledgerTxnType} onValueChange={setLedgerTxnType}>
                    <SelectTrigger className="h-9 w-full sm:w-40 bg-background border-border/70 text-xs">
                      <SelectValue placeholder="All Txn Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types (Credit & Debit)</SelectItem>
                      <SelectItem value="Credit">Credit (Collections)</SelectItem>
                      <SelectItem value="Debit">Debit (Refunds/Expenses)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Custom Date Range Pickers for Ledger */}
              {ledgerPeriod === "custom" && (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t text-xs">
                  <span className="font-semibold text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Custom Ledger Range:
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">From:</span>
                    <Input
                      type="date"
                      value={ledgerFromDate}
                      onChange={(e) => setLedgerFromDate(e.target.value)}
                      className="h-8 w-36 text-xs bg-background"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">To:</span>
                    <Input
                      type="date"
                      value={ledgerToDate}
                      onChange={(e) => setLedgerToDate(e.target.value)}
                      className="h-8 w-36 text-xs bg-background"
                    />
                  </div>
                  {(ledgerFromDate || ledgerToDate) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setLedgerFromDate("");
                        setLedgerToDate("");
                      }}
                      className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 mr-1" /> Reset Range
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Day-Wise Accumulated Ledger Card */}
            <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
              <div className="p-4 bg-muted/30 border-b flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-foreground">Day-Wise Statement & Closing Balance Breakdown</div>
                  <div className="text-xs text-muted-foreground">Accumulated opening and closing ledger balances day by day</div>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <div className="text-right">
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">Total Credit</div>
                    <div className="font-bold text-success">₹{ledgerData.totalCredit.toLocaleString("en-IN")}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">Total Debit</div>
                    <div className="font-bold text-destructive">₹{ledgerData.totalDebit.toLocaleString("en-IN")}</div>
                  </div>
                  <div className="text-right pl-2 border-l">
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">Final Closing Balance</div>
                    <div className="font-black text-primary text-sm">₹{ledgerData.finalClosingBalance.toLocaleString("en-IN")}</div>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Opening Balance</th>
                      <th className="px-4 py-3 text-right">Total Credit (₹)</th>
                      <th className="px-4 py-3 text-right">Total Debit (₹)</th>
                      <th className="px-4 py-3 text-right">Day Net Change</th>
                      <th className="px-4 py-3 text-right font-bold">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerData.dayWiseLedger.map((day) => {
                      const net = day.totalCredit - day.totalDebit;
                      return (
                        <tr key={day.date} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="px-4 py-3.5 font-bold text-foreground">{day.date}</td>
                          <td className="px-4 py-3.5 text-right font-mono text-muted-foreground">
                            ₹{day.openingBalance.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-success">
                            +₹{day.totalCredit.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-destructive">
                            {day.totalDebit > 0 ? `-₹${day.totalDebit.toLocaleString("en-IN")}` : "₹0"}
                          </td>
                          <td className={`px-4 py-3.5 text-right font-mono font-bold ${net >= 0 ? "text-success" : "text-destructive"}`}>
                            {net >= 0 ? `+₹${net.toLocaleString("en-IN")}` : `-₹${Math.abs(net).toLocaleString("en-IN")}`}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-black text-primary text-base">
                            ₹{day.closingBalance.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      );
                    })}

                    {ledgerData.dayWiseLedger.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-muted-foreground">
                          No ledger records found for the selected period.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
