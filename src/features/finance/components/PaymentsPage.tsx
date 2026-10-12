import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { payments as mockPayments } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";


/* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Extended Payment Item Interface ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
interface PaymentItem {
  id: string;
  invoice: string;
  customer: string;
  method: string;
  amount: number;
  date: string;
  ref: string;
  status: string;
  type: "Credit" | "Debit";
  category: "Sale Payment" | "Advance Payment" | "Due Cleared" | "Spare Parts Sale" | "Expenses" | "Spare Parts Purchase" | "Refund" | "Payout";
  remarks?: string;
}

/* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Helper tone mapper ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
function getPaymentStatusTone(status: string): StatusTone {
  if (status === "Success" || status === "Completed") return "success";
  if (status === "Pending") return "warning";
  return "destructive";
}

type ViewMode = "table" | "card";

const initialPayments: PaymentItem[] = [
  { id: "TXN-1001", invoice: "INV-9911", customer: "Acme Manufacturing", method: "Bank Transfer", amount: 245000, date: "2026-07-20", ref: "UTR7823910", status: "Success", type: "Credit", category: "Sale Payment", remarks: "Final milestone payment for industrial HVAC installation" },
  { id: "TXN-1002", invoice: "INV-9912", customer: "Green Valley Apts", method: "UPI", amount: 34000, date: "2026-07-19", ref: "UPI-6621902", status: "Success", type: "Credit", category: "Advance Payment", remarks: "50% advance for water filter AMC contract renewal" },
  { id: "TXN-1003", invoice: "INV-9914", customer: "Blue Star Hotels", method: "Card", amount: 392000, date: "2026-07-18", ref: "CRD-9928", status: "Success", type: "Credit", category: "Due Cleared", remarks: "Cleared outstanding balance for hospital grade chillers" },
  { id: "TXN-1004", invoice: "INV-9910", customer: "Prakash Industries", method: "Cheque", amount: 875000, date: "2026-07-17", ref: "CHQ-8829", status: "Pending", type: "Credit", category: "Sale Payment", remarks: "Commercial setup deployment fees" },
  { id: "TXN-1005", invoice: "EXP-3001", customer: "Rent & Utilities", method: "Bank Transfer", amount: 45000, date: "2026-07-16", ref: "UTR9928311", status: "Success", type: "Debit", category: "Expenses", remarks: "Office rent and warehouse electricity bill" },
  { id: "TXN-1006", invoice: "PUR-2044", customer: "Techno Distribution", method: "Bank Transfer", amount: 120000, date: "2026-07-15", ref: "UTR8829311", status: "Success", type: "Debit", category: "Spare Parts Purchase", remarks: "Bulk procurement of compressor units and filters" },
  { id: "TXN-1007", invoice: "INV-9918", customer: "Sunrise Hospital", method: "UPI", amount: 15000, date: "2026-07-14", ref: "UPI-8829103", status: "Success", type: "Credit", category: "Spare Parts Sale", remarks: "Supplied medical Grade copper coils and connectors" },
  { id: "TXN-1008", invoice: "RFD-4001", customer: "Metro Residency", method: "UPI", amount: 8500, date: "2026-07-13", ref: "UPI-9928311", status: "Success", type: "Debit", category: "Refund", remarks: "Refunded service booking deposit on client request cancellation" },
  { id: "TXN-1009", invoice: "INV-9919", customer: "Blue Star Hotels", method: "Bank Transfer", amount: 145000, date: "2026-07-12", ref: "UTR8829000", status: "Success", type: "Credit", category: "Due Cleared", remarks: "Annual service package billing clearance" },
  { id: "TXN-1010", invoice: "EXP-3002", customer: "Fuel & Travel", method: "Cash", amount: 12500, date: "2026-07-11", ref: "CSH-0992", status: "Success", type: "Debit", category: "Expenses", remarks: "Technician conveyance allowance payout" },
  { id: "TXN-1011", invoice: "INV-9921", customer: "Priya Nair", method: "UPI", amount: 62000, date: "2026-07-10", ref: "UPI-7711209", status: "Success", type: "Credit", category: "Advance Payment", remarks: "AMC advance for apartment cooling systems" },
  { id: "TXN-1012", invoice: "PUR-2045", customer: "Aakash Tooling Corp", method: "Bank Transfer", amount: 68000, date: "2026-07-09", ref: "UTR8819022", status: "Success", type: "Debit", category: "Spare Parts Purchase", remarks: "Procured copper pipe cutter and manifold gauge tools" },
  { id: "TXN-1013", invoice: "INV-9923", customer: "Sunrise Hospital", method: "Bank Transfer", amount: 180000, date: "2026-07-08", ref: "UTR8819033", status: "Success", type: "Credit", category: "Sale Payment", remarks: "Chiller replacement work billing" },
  { id: "TXN-1014", invoice: "EXP-3003", customer: "Marketing Agency", method: "Card", amount: 30000, date: "2026-07-07", ref: "CRD-8829", status: "Success", type: "Debit", category: "Expenses", remarks: "SEO and digital advertising monthly retainer" },
];

export function PaymentsPage() {
  const [activeTab, setActiveTab] = useState<"transactions" | "ledger">("transactions");
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  // Filters state
  const [q, setQ] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  // Customized Date Filter States
  const [datePreset, setDatePreset] = useState("all");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");

  const activeFilterCount =
    (methodFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  // Ledger Specific Filters
  const [ledgerPeriod, setLedgerPeriod] = useState("all");
  const [ledgerTxnType, setLedgerTxnType] = useState("all");
  const [ledgerFromDate, setLedgerFromDate] = useState("");
  const [ledgerToDate, setLedgerToDate] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Payments list state loaded from localStorage or seeded with initialPayments
  const [paymentsList, setPaymentsList] = useState<PaymentItem[]>(() => {
    if (typeof window === "undefined") return initialPayments;
    const saved = localStorage.getItem("service360_payments_data");
    return saved ? JSON.parse(saved) : initialPayments;
  });

  // Selected Transaction for Dialog Detail View
  const [viewTransaction, setViewTransaction] = useState<PaymentItem | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, methodFilter, statusFilter, datePreset, customFromDate, customToDate, categoryFilter]);

  /* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Safe Date Filtering Logic ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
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

  /* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Filtered Transactions ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
  const filteredPayments = useMemo(() => {
    return paymentsList.filter((p) => {
      const matchesSearch =
        !q ||
        p.id.toLowerCase().includes(q.toLowerCase()) ||
        p.customer.toLowerCase().includes(q.toLowerCase()) ||
        p.invoice.toLowerCase().includes(q.toLowerCase()) ||
        (p.remarks && p.remarks.toLowerCase().includes(q.toLowerCase())) ||
        p.ref.toLowerCase().includes(q.toLowerCase());

      const matchesMethod =
        methodFilter === "all" || p.method.toLowerCase() === methodFilter.toLowerCase();

      const matchesStatus =
        statusFilter === "all" || p.status.toLowerCase() === statusFilter.toLowerCase();

      const matchesDate = matchesDateRange(p.date, datePreset, customFromDate, customToDate);

      const matchesCategory =
        categoryFilter === "all" ||
        (categoryFilter === "Credit" && p.type === "Credit") ||
        (categoryFilter === "Debit" && p.type === "Debit") ||
        p.category.toLowerCase() === categoryFilter.toLowerCase();

      return matchesSearch && matchesMethod && matchesStatus && matchesDate && matchesCategory;
    });
  }, [paymentsList, q, methodFilter, statusFilter, datePreset, customFromDate, customToDate, categoryFilter]);

  /* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Pagination Computation ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
  const totalItems = filteredPayments.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedPayments = filteredPayments.slice(startIndex, endIndex);

  /* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Ledger Calculation & Day-wise Closing Balances ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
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

  /* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Download Ledger Handler ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */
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

          {/* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ TAB 1: PAYMENTS TRANSACTIONS LIST ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */}
          <TabsContent value="transactions" className="pt-4 space-y-4">
            
            {/* Filter Section */}
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative min-w-[240px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search payment #, customer, invoice, ref…"
                    className="h-10 rounded-full border-border pl-9"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <FilterToggleButton
                    isOpen={showFilters}
                    onToggle={() => setShowFilters(!showFilters)}
                    activeCount={activeFilterCount}
                  />

                  {/* View Mode Switcher */}
                  <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
                    <Button
                      variant={viewMode === "table" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("table")}
                      className={cn("h-7 gap-1 px-2.5 text-xs font-semibold cursor-pointer", viewMode === "table" && "bg-muted shadow-xs")}
                    >
                      <List className="h-3.5 w-3.5" />
                      Table
                    </Button>
                    <Button
                      variant={viewMode === "card" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("card")}
                      className={cn("h-7 gap-1 px-2.5 text-xs font-semibold cursor-pointer", viewMode === "card" && "bg-muted shadow-xs")}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Cards
                    </Button>
                  </div>
                </div>
              </div>

              <FilterExpandablePanel
                isOpen={showFilters}
                activeCount={activeFilterCount}
                onReset={() => {
                  setMethodFilter("all");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                  setDatePreset("all");
                  setCustomFromDate("");
                  setCustomToDate("");
                }}
                cols={datePreset === "custom" ? 4 : 4}
              >
                <FilterField label="Payment Method">
                  <Select value={methodFilter} onValueChange={setMethodFilter}>
                    <SelectTrigger className="h-9 w-full bg-background border-border/70 text-xs">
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
                </FilterField>

                <FilterField label="Status">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-9 w-full bg-background border-border/70 text-xs">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="success">Success</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label="Category">
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="h-9 w-full bg-background border-border/70 text-xs">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="Credit">Incoming (Credit)</SelectItem>
                      <SelectItem value="Debit">Outgoing (Debit)</SelectItem>
                      <SelectItem value="sale payment">Sale Payments</SelectItem>
                      <SelectItem value="advance payment">Advance Payments</SelectItem>
                      <SelectItem value="due cleared">Due Cleared</SelectItem>
                      <SelectItem value="spare parts sale">Spare Parts Sale</SelectItem>
                      <SelectItem value="expenses">Operating Expenses</SelectItem>
                      <SelectItem value="spare parts purchase">Parts Purchases</SelectItem>
                      <SelectItem value="refund">Customer Refunds</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField label="Date Period">
                  <Select value={datePreset} onValueChange={setDatePreset}>
                    <SelectTrigger className="h-9 w-full bg-background border-border/70 text-xs">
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
                </FilterField>

                {datePreset === "custom" && (
                  <FilterField label="Custom Range" className="col-span-full">
                    <div className="flex items-center gap-2">
                      <Input
                        type="date"
                        value={customFromDate}
                        onChange={(e) => setCustomFromDate(e.target.value)}
                        className="h-9 text-xs bg-background"
                      />
                      <span className="text-xs text-muted-foreground">to</span>
                      <Input
                        type="date"
                        value={customToDate}
                        onChange={(e) => setCustomToDate(e.target.value)}
                        className="h-9 text-xs bg-background"
                      />
                    </div>
                  </FilterField>
                )}
              </FilterExpandablePanel>
            </div>

            {/* TABLE VIEW */}
            {viewMode === "table" && (
              <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-3">Payment #</th>
                        <th className="px-4 py-3">Invoice</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Method</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedPayments.map((r) => (
                        <tr key={r.id} className="border-b last:border-0 align-middle hover:bg-muted/30">
                          <td className="px-4 py-4 font-mono font-bold text-primary">{r.id}</td>
                          <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{r.invoice}</td>
                          <td className="px-4 py-4 font-semibold text-foreground">{r.customer}</td>
                          <td className="px-4 py-4">
                            <Badge variant="outline" className={cn(
                              "text-[10px] font-semibold border-0 py-0.5 px-2",
                              r.type === "Debit" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                            )}>
                              {r.category}
                            </Badge>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge tone="muted">{r.method}</StatusBadge>
                          </td>
                          <td className="px-4 py-4 text-right font-black">
                            <span className={r.type === "Debit" ? "text-rose-600" : "text-emerald-600"}>
                              {r.type === "Debit" ? "-" : "+"}₹{r.amount.toLocaleString("en-IN")}
                            </span>
                          </td>
                          <td className="px-4 py-4 tabular-nums text-muted-foreground">{r.date}</td>
                          <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{r.ref}</td>
                          <td className="px-4 py-4">
                            <StatusBadge tone={getPaymentStatusTone(r.status)}>{r.status}</StatusBadge>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewTransaction(r)}
                              className="h-7 text-[10px] font-extrabold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs"
                            >
                              View Invoice
                            </Button>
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

          {/* ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ TAB 2: DAY-WISE LEDGER & CLOSING BALANCES ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ */}
          <TabsContent value="ledger" className="pt-4 space-y-4">
            
            {/* Ledger Filters Bar */}
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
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
            <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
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
      {/* View Transaction / Invoice Details Dialog Pop-up */}
      <Dialog open={!!viewTransaction} onOpenChange={(v) => !v && setViewTransaction(null)}>
        <DialogContent className="sm:max-w-[480px] bg-card border-border shadow-xl">
          <DialogHeader className="pb-3 border-b">
            <DialogTitle className="text-base font-black tracking-tight text-foreground flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary shrink-0" />
              Payment Transaction Details
            </DialogTitle>
          </DialogHeader>

          {viewTransaction && (
            <div className="space-y-4 pt-3 text-xs">
              {/* Receipt Reference Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3.5 border">
                <div>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase block">Transaction Reference ID</span>
                  <span className="text-sm font-mono font-extrabold text-foreground">{viewTransaction.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase block">Payment Status</span>
                  <StatusBadge tone={getPaymentStatusTone(viewTransaction.status)}>{viewTransaction.status}</StatusBadge>
                </div>
              </div>

              {/* Detail Items List */}
              <div className="space-y-3 rounded-lg border p-4 bg-muted/5">
                <div className="grid grid-cols-2 gap-y-3.5 gap-x-4">
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Customer</span>
                    <span className="font-semibold text-foreground text-sm mt-0.5 block">{viewTransaction.customer}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Related Invoice</span>
                    <span className="font-mono font-bold text-primary text-sm mt-0.5 block">{viewTransaction.invoice}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Transaction Category</span>
                    <span className="mt-0.5 block">
                      <Badge variant="outline" className={cn(
                        "text-[10px] font-semibold border-0 py-0.5 px-2",
                        viewTransaction.type === "Debit" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                      )}>
                        {viewTransaction.category} ({viewTransaction.type === "Debit" ? "Outgoing" : "Incoming"})
                      </Badge>
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Payment Method</span>
                    <span className="font-semibold text-foreground mt-0.5 block">{viewTransaction.method}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Transaction Date</span>
                    <span className="font-medium text-slate-700 mt-0.5 block">{viewTransaction.date}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Payment Reference</span>
                    <span className="font-mono text-slate-700 mt-0.5 block">{viewTransaction.ref}</span>
                  </div>
                </div>

                {viewTransaction.remarks && (
                  <div className="border-t pt-3 mt-3">
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Remarks / Notes</span>
                    <p className="text-slate-600 mt-1 leading-relaxed">{viewTransaction.remarks}</p>
                  </div>
                )}
              </div>

              {/* Total Amount Summary Box */}
              <div className="rounded-lg bg-primary/5 border border-primary/10 p-3.5 flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Total Transaction Amount</span>
                <span className={cn(
                  "font-black text-lg",
                  viewTransaction.type === "Debit" ? "text-rose-600" : "text-emerald-600"
                )}>
                  {viewTransaction.type === "Debit" ? "-" : "+"}₹{viewTransaction.amount.toLocaleString("en-IN")}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-end pt-3 border-t mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    toast.success("Receipt invoice downloaded successfully!");
                  }}
                  className="cursor-pointer h-9 text-xs font-bold px-3 border-slate-200 text-slate-700"
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  PDF Invoice
                </Button>
                <Button
                  size="sm"
                  onClick={() => setViewTransaction(null)}
                  className="cursor-pointer h-9 text-xs font-bold px-4 bg-primary text-white"
                >
                  Close Details
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
