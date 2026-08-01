import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useState, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Search,
  Users,
  IndianRupee,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Eye,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  Receipt,
  Layers,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/due-payments")({
  head: () => ({
    meta: [
      { title: "Due Payments — Service360" },
      {
        name: "description",
        content: "Track customer due balances, expected clearance dates, and settle due invoices.",
      },
    ],
  }),
  component: DuePaymentsPage,
});

/* ─────────────────── Types & Mock Data ─────────────────── */
export interface DueInvoice {
  invoiceNo: string;
  invoiceDate: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  expectedClearanceDate: string;
  status: "Overdue" | "Partially Paid" | "Pending Clearance";
}

export interface CustomerDueRecord {
  id: string;
  sl: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  activeDueInvoicesCount: number;
  totalDueAmount: number;
  earliestExpectedClearanceDate: string;
  invoices: DueInvoice[];
}

const initialDueCustomers: CustomerDueRecord[] = [
  {
    id: "CUS-1001",
    sl: "01",
    customerName: "Acme Manufacturing",
    phone: "+91 98450 12345",
    email: "rajesh.gupta@acmemfg.com",
    address: "Plot 42, Peenya Industrial Area 2nd Stage",
    city: "Bengaluru",
    activeDueInvoicesCount: 2,
    totalDueAmount: 239000,
    earliestExpectedClearanceDate: "2026-08-05",
    invoices: [
      {
        invoiceNo: "INV-9911",
        invoiceDate: "2026-06-15",
        totalAmount: 484000,
        paidAmount: 245000,
        dueAmount: 239000,
        expectedClearanceDate: "2026-08-05",
        status: "Partially Paid",
      },
    ],
  },
  {
    id: "CUS-1002",
    sl: "02",
    customerName: "Green Valley Apartments",
    phone: "+91 98765 43210",
    email: "society@greenvalleyapts.com",
    address: "Sy No 88, Borewell Road, Whitefield",
    city: "Bengaluru",
    activeDueInvoicesCount: 2,
    totalDueAmount: 94500,
    earliestExpectedClearanceDate: "2026-08-02",
    invoices: [
      {
        invoiceNo: "INV-9912",
        invoiceDate: "2026-06-20",
        totalAmount: 128500,
        paidAmount: 34000,
        dueAmount: 94500,
        expectedClearanceDate: "2026-08-02",
        status: "Partially Paid",
      },
    ],
  },
  {
    id: "CUS-1003",
    sl: "03",
    customerName: "Sunrise Hospital",
    phone: "+91 99887 65432",
    email: "billing@sunrisehospitals.org",
    address: "Outer Ring Road, Marathahalli",
    city: "Bengaluru",
    activeDueInvoicesCount: 3,
    totalDueAmount: 848000,
    earliestExpectedClearanceDate: "2026-08-10",
    invoices: [
      {
        invoiceNo: "INV-9913",
        invoiceDate: "2026-05-10",
        totalAmount: 640000,
        paidAmount: 300000,
        dueAmount: 340000,
        expectedClearanceDate: "2026-08-10",
        status: "Overdue",
      },
      {
        invoiceNo: "INV-9920",
        invoiceDate: "2026-07-01",
        totalAmount: 600000,
        paidAmount: 92000,
        dueAmount: 508000,
        expectedClearanceDate: "2026-08-18",
        status: "Partially Paid",
      },
    ],
  },
  {
    id: "CUS-1004",
    sl: "04",
    customerName: "Blue Star Hotels",
    phone: "+91 90080 11223",
    email: "accounts@bluestarhotels.in",
    address: "100 Feet Road, Indiranagar",
    city: "Bengaluru",
    activeDueInvoicesCount: 1,
    totalDueAmount: 370000,
    earliestExpectedClearanceDate: "2026-08-04",
    invoices: [
      {
        invoiceNo: "INV-9914",
        invoiceDate: "2026-06-28",
        totalAmount: 762000,
        paidAmount: 392000,
        dueAmount: 370000,
        expectedClearanceDate: "2026-08-04",
        status: "Partially Paid",
      },
    ],
  },
  {
    id: "CUS-1005",
    sl: "05",
    customerName: "Metro Residency",
    phone: "+91 98450 99876",
    email: "admin@metroresidency.com",
    address: "1st Block, Koramangala",
    city: "Bengaluru",
    activeDueInvoicesCount: 1,
    totalDueAmount: 96500,
    earliestExpectedClearanceDate: "2026-07-28",
    invoices: [
      {
        invoiceNo: "INV-9915",
        invoiceDate: "2026-06-01",
        totalAmount: 96500,
        paidAmount: 0,
        dueAmount: 96500,
        expectedClearanceDate: "2026-07-28",
        status: "Overdue",
      },
    ],
  },
  {
    id: "CUS-1007",
    sl: "06",
    customerName: "Sai Baba Medical",
    phone: "+91 90080 55443",
    email: "info@saibabamedical.com",
    address: "4th Main, Jayanagar 5th Block",
    city: "Bengaluru",
    activeDueInvoicesCount: 2,
    totalDueAmount: 180000,
    earliestExpectedClearanceDate: "2026-08-12",
    invoices: [
      {
        invoiceNo: "INV-9918",
        invoiceDate: "2026-06-18",
        totalAmount: 356000,
        paidAmount: 176000,
        dueAmount: 180000,
        expectedClearanceDate: "2026-08-12",
        status: "Pending Clearance",
      },
    ],
  },
];

/* ─────────────────── Helper tone mapper ─────────────────── */
function getInvoiceStatusTone(status: string): StatusTone {
  if (status === "Overdue") return "destructive";
  if (status === "Partially Paid") return "warning";
  return "info";
}

/* ─────────────────── Main Page ─────────────────── */
function DuePaymentsPage() {
  const [customers, setCustomers] = useState<CustomerDueRecord[]>(() => {
    if (typeof window === "undefined") return initialDueCustomers;
    const saved = localStorage.getItem("due_payments_customers_list");
    return saved ? JSON.parse(saved) : initialDueCustomers;
  });

  const [q, setQ] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Full page view state
  const [selectedCustId, setSelectedCustId] = useState<string | null>(null);

  // Single Invoice Clear State
  const [clearingInvoice, setClearingInvoice] = useState<{ custId: string; invoiceNo: string; currentDue: number } | null>(null);
  const [clearAmountInput, setClearAmountInput] = useState("");
  const [clearMethod, setClearMethod] = useState("UPI");

  // Global "Irrespective Invoices" Pop-up State
  const [isGlobalPopupOpen, setIsGlobalPopupOpen] = useState(false);
  const [globalClearAmount, setGlobalClearAmount] = useState("");
  const [globalNextPaymentDate, setGlobalNextPaymentDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [globalPaymentMethod, setGlobalPaymentMethod] = useState("Bank Transfer");

  useEffect(() => {
    setCurrentPage(1);
  }, [q]);

  // Overall Stats
  const stats = useMemo(() => {
    const totalDueCustomersCount = customers.filter((c) => c.totalDueAmount > 0).length;
    const totalDueValue = customers.reduce((acc, curr) => acc + curr.totalDueAmount, 0);
    const totalActiveDueInvoices = customers.reduce((acc, curr) => acc + curr.activeDueInvoicesCount, 0);

    return {
      totalDueCustomersCount,
      totalDueValue,
      totalActiveDueInvoices,
    };
  }, [customers]);

  // Filtered List
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (c.totalDueAmount <= 0) return false;
      return (
        !q ||
        c.customerName.toLowerCase().includes(q.toLowerCase()) ||
        c.phone.includes(q) ||
        c.id.toLowerCase().includes(q.toLowerCase()) ||
        c.city.toLowerCase().includes(q.toLowerCase())
      );
    });
  }, [customers, q]);

  // Pagination
  const totalItems = filteredCustomers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex);

  // Find currently selected customer record for Full Page View
  const selectedCustomerRecord = useMemo(() => {
    if (!selectedCustId) return null;
    return customers.find((c) => c.id === selectedCustId) || null;
  }, [customers, selectedCustId]);

  /* ────────────── Action: Clear Specific Invoice Due ────────────── */
  const handleClearSpecificInvoice = () => {
    if (!clearingInvoice) return;
    const amt = Number(clearAmountInput);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid payment clearance amount");
      return;
    }
    if (amt > clearingInvoice.currentDue) {
      toast.error(`Clearance amount cannot exceed current invoice due amount (₹${clearingInvoice.currentDue.toLocaleString("en-IN")})`);
      return;
    }

    setCustomers((prev) =>
      prev.map((cust) => {
        if (cust.id !== clearingInvoice.custId) return cust;

        const updatedInvoices = cust.invoices.map((inv) => {
          if (inv.invoiceNo !== clearingInvoice.invoiceNo) return inv;
          const newPaid = inv.paidAmount + amt;
          const newDue = inv.totalAmount - newPaid;
          return {
            ...inv,
            paidAmount: newPaid,
            dueAmount: newDue,
            status: newDue === 0 ? ("Pending Clearance" as const) : ("Partially Paid" as const),
          };
        }).filter((inv) => inv.dueAmount > 0); // remove fully paid invoices from active due list

        const newTotalDue = updatedInvoices.reduce((acc, i) => acc + i.dueAmount, 0);

        return {
          ...cust,
          totalDueAmount: newTotalDue,
          activeDueInvoicesCount: updatedInvoices.length,
          invoices: updatedInvoices,
        };
      })
    );

    toast.success(`Cleared ₹${amt.toLocaleString("en-IN")} for Invoice ${clearingInvoice.invoiceNo}`);
    setClearingInvoice(null);
    setClearAmountInput("");
  };

  /* ────────────── Action: Global Irrespective Invoices Payment ────────────── */
  const handleGlobalPaymentClearance = () => {
    if (!selectedCustomerRecord) return;
    const amt = Number(globalClearAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid payment clearance amount");
      return;
    }
    if (amt > selectedCustomerRecord.totalDueAmount) {
      toast.error(`Clearance amount cannot exceed total customer due (₹${selectedCustomerRecord.totalDueAmount.toLocaleString("en-IN")})`);
      return;
    }

    let remainingPaymentToDistribute = amt;

    setCustomers((prev) =>
      prev.map((cust) => {
        if (cust.id !== selectedCustomerRecord.id) return cust;

        const updatedInvoices = cust.invoices.map((inv) => {
          if (remainingPaymentToDistribute <= 0) return inv;
          const payForThisInv = Math.min(inv.dueAmount, remainingPaymentToDistribute);
          remainingPaymentToDistribute -= payForThisInv;

          const newPaid = inv.paidAmount + payForThisInv;
          const newDue = inv.totalAmount - newPaid;

          return {
            ...inv,
            paidAmount: newPaid,
            dueAmount: newDue,
            expectedClearanceDate: globalNextPaymentDate || inv.expectedClearanceDate,
            status: newDue === 0 ? ("Pending Clearance" as const) : ("Partially Paid" as const),
          };
        }).filter((inv) => inv.dueAmount > 0);

        const newTotalDue = updatedInvoices.reduce((acc, i) => acc + i.dueAmount, 0);

        return {
          ...cust,
          totalDueAmount: newTotalDue,
          activeDueInvoicesCount: updatedInvoices.length,
          earliestExpectedClearanceDate: globalNextPaymentDate || cust.earliestExpectedClearanceDate,
          invoices: updatedInvoices,
        };
      })
    );

    toast.success(`Cleared ₹${amt.toLocaleString("en-IN")} across invoices. Next payment date set to ${globalNextPaymentDate}`);
    setIsGlobalPopupOpen(false);
    setGlobalClearAmount("");
  };

  return (
    <AppShell
      title="Due Payments"
      subtitle={`${stats.totalDueCustomersCount} customers have active due payments`}
      actions={
        selectedCustId ? (
          <Button
            variant="outline"
            size="sm"
            className="font-bold gap-1 cursor-pointer"
            onClick={() => setSelectedCustId(null)}
          >
            <ArrowLeft className="h-4 w-4" /> Back to Due Customers List
          </Button>
        ) : null
      }
    >
      {/* ────────────────── FULL PAGE VIEW FOR SELECTED CUSTOMER ────────────────── */}
      {selectedCustId && selectedCustomerRecord ? (
        <div className="space-y-5 max-w-5xl mx-auto">
          {/* Top Bar for Customer Profile & Global Action */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-card p-5 rounded-xl border shadow-[var(--shadow-elegant)]">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">{selectedCustomerRecord.customerName}</h2>
                <span className="font-mono text-xs text-muted-foreground">({selectedCustomerRecord.id})</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-primary" /> {selectedCustomerRecord.phone}</span>
                <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-primary" /> {selectedCustomerRecord.email}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary" /> {selectedCustomerRecord.address}, {selectedCustomerRecord.city}</span>
              </div>
            </div>

            {/* Global Action Button */}
            <Button
              size="sm"
              className="h-9 font-bold gap-1.5 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm"
              onClick={() => setIsGlobalPopupOpen(true)}
            >
              <Sparkles className="h-4 w-4" /> Irrespective Invoices Payment
            </Button>
          </div>

          {/* Customer Due Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase">Total Active Due</div>
                  <div className="text-2xl font-black text-destructive mt-1">
                    ₹{selectedCustomerRecord.totalDueAmount.toLocaleString("en-IN")}
                  </div>
                </div>
                <IndianRupee className="h-8 w-8 text-destructive/40" />
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase">Active Due Invoices</div>
                  <div className="text-2xl font-black text-foreground mt-1">
                    {selectedCustomerRecord.activeDueInvoicesCount} Invoices
                  </div>
                </div>
                <Receipt className="h-8 w-8 text-primary/40" />
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase">Earliest Clearance Date</div>
                  <div className="text-xl font-bold text-foreground mt-1">
                    {selectedCustomerRecord.earliestExpectedClearanceDate}
                  </div>
                </div>
                <Calendar className="h-8 w-8 text-amber-500/40" />
              </CardContent>
            </Card>
          </div>

          {/* Active Due Invoices List Table */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
            <div className="p-4 border-b bg-muted/40 font-bold text-sm text-foreground flex items-center gap-2">
              <Receipt className="h-4 w-4 text-primary" /> Active Due Invoices Breakdown
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/20 text-left font-semibold text-muted-foreground uppercase">
                    <th className="p-3">Invoice #</th>
                    <th className="p-3">Invoice Date</th>
                    <th className="p-3 text-right">Total Amount</th>
                    <th className="p-3 text-right">Paid Amount</th>
                    <th className="p-3 text-right font-bold">Due Amount</th>
                    <th className="p-3">Expected Clearance</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedCustomerRecord.invoices.map((inv) => (
                    <tr key={inv.invoiceNo} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-3 font-mono font-bold text-primary">{inv.invoiceNo}</td>
                      <td className="p-3 text-muted-foreground">{inv.invoiceDate}</td>
                      <td className="p-3 text-right font-medium">₹{inv.totalAmount.toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right text-success font-medium">₹{inv.paidAmount.toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right font-bold text-destructive text-sm">
                        ₹{inv.dueAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="p-3 font-semibold text-foreground">{inv.expectedClearanceDate}</td>
                      <td className="p-3">
                        <StatusBadge tone={getInvoiceStatusTone(inv.status)}>{inv.status}</StatusBadge>
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs font-bold gap-1 cursor-pointer border-primary text-primary hover:bg-primary/10"
                          onClick={() => {
                            setClearingInvoice({
                              custId: selectedCustomerRecord.id,
                              invoiceNo: inv.invoiceNo,
                              currentDue: inv.dueAmount,
                            });
                            setClearAmountInput(String(inv.dueAmount));
                          }}
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Clear Due Payment
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {selectedCustomerRecord.invoices.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        All due payments cleared for this customer!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        /* ────────────────── MAIN DUE PAYMENTS CUSTOMERS LIST ────────────────── */
        <div className="space-y-4">
          {/* Top Cards Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground font-semibold">Due Payments Customers</div>
                  <div className="text-3xl font-black text-foreground mt-1">{stats.totalDueCustomersCount}</div>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
                  <Users className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground font-semibold">Total Due Amount Value</div>
                  <div className="text-3xl font-black text-destructive mt-1">
                    ₹{(stats.totalDueValue / 100000).toFixed(2)} Lakhs
                  </div>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-destructive/10 text-destructive">
                  <IndianRupee className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground font-semibold">Total Active Due Invoices</div>
                  <div className="text-3xl font-black text-foreground mt-1">{stats.totalActiveDueInvoices}</div>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-amber-500/10 text-amber-600">
                  <Receipt className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search Bar */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)]">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search due customer name, phone, or city…"
                className="h-10 rounded-full border-border/70 pl-9 text-xs"
              />
            </div>
          </div>

          {/* Customers Table */}
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">SL.No</th>
                    <th className="px-4 py-3">Customer Name</th>
                    <th className="px-4 py-3">Contact Number</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3 text-center">Active Due Invoices</th>
                    <th className="px-4 py-3 text-right">Total Due Amount</th>
                    <th className="px-4 py-3">Expected Clearance Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCustomers.map((c) => (
                    <tr key={c.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                      <td className="px-4 py-4 text-muted-foreground">{c.sl}</td>
                      <td className="px-4 py-4 font-bold text-foreground">
                        {c.customerName}
                        <div className="text-xs text-muted-foreground font-normal">{c.id}</div>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">{c.phone}</td>
                      <td className="px-4 py-4 text-muted-foreground">{c.city}</td>
                      <td className="px-4 py-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                          {c.activeDueInvoicesCount} Due Invoices
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right font-black text-destructive text-base">
                        ₹{c.totalDueAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-4 font-semibold text-foreground">
                        {c.earliestExpectedClearanceDate}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-bold gap-1 cursor-pointer"
                          onClick={() => setSelectedCustId(c.id)}
                        >
                          <Eye className="h-3.5 w-3.5" /> View Full Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {paginatedCustomers.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-muted-foreground">
                        No due payment customers found.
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
                  <ChevronLeft className="h-4 w-4" /> Prev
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
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ────────────────── DIALOG 1: CLEAR SINGLE INVOICE DUE ────────────────── */}
      <Dialog open={!!clearingInvoice} onOpenChange={(open) => !open && setClearingInvoice(null)}>
        <DialogContent className="sm:max-w-md p-5 bg-card border-border">
          {clearingInvoice && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-foreground">
                  Clear Due Payment — {clearingInvoice.invoiceNo}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Enter clearance amount for this specific invoice
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Invoice Number:</span>
                  <span className="font-mono font-bold text-primary">{clearingInvoice.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Current Active Due:</span>
                  <span className="font-bold text-destructive text-sm">
                    ₹{clearingInvoice.currentDue.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">Payment Clearance Amount (₹)</label>
                  <Input
                    type="number"
                    value={clearAmountInput}
                    onChange={(e) => setClearAmountInput(e.target.value)}
                    className="h-9 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">Payment Method</label>
                  <Select value={clearMethod} onValueChange={setClearMethod}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Payment Method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="Cheque">Cheque</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setClearingInvoice(null)}
                  className="h-9 px-4 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleClearSpecificInvoice}
                  className="h-9 px-5 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                >
                  Confirm Payment Clearance
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ────────────────── DIALOG 2: GLOBAL IRRESPECTIVE INVOICES POP-UP ────────────────── */}
      <Dialog open={isGlobalPopupOpen} onOpenChange={setIsGlobalPopupOpen}>
        <DialogContent className="sm:max-w-md p-5 bg-card border-border">
          {selectedCustomerRecord && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" /> Irrespective Invoices Payment
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Lump sum payment clearance for {selectedCustomerRecord.customerName}. Automatically settles oldest active due invoices.
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border bg-destructive/5 border-destructive/20 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Customer Total Due:</span>
                  <span className="font-black text-destructive text-sm">
                    ₹{selectedCustomerRecord.totalDueAmount.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Active Invoices:</span>
                  <span className="font-bold text-foreground">{selectedCustomerRecord.activeDueInvoicesCount}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">
                    Clearance Amount (How much he wants to clear) <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="number"
                    placeholder="Enter amount to clear"
                    value={globalClearAmount}
                    onChange={(e) => setGlobalClearAmount(e.target.value)}
                    className="h-9 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">
                    Remaining Payment Expected Date (When he wants to pay remaining)
                  </label>
                  <Input
                    type="date"
                    value={globalNextPaymentDate}
                    onChange={(e) => setGlobalNextPaymentDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground/70">Payment Channel</label>
                  <Select value={globalPaymentMethod} onValueChange={setGlobalPaymentMethod}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Bank Transfer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="Cheque">Cheque</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsGlobalPopupOpen(false)}
                  className="h-9 px-4 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleGlobalPaymentClearance}
                  className="h-9 px-5 text-xs font-bold bg-[#1a2744] text-white hover:bg-[#1a2744]/90 cursor-pointer shadow-sm"
                >
                  Clear Payment & Schedule Next
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
