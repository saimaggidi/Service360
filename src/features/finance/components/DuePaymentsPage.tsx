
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
import { Badge } from "@/components/ui/badge";
import { formatDisplayDate } from "@/lib/date-utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  Pencil,
  Check,
  X,
  Plus,
  FileText,
  LayoutGrid,
  List,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";

/* ─────────────────── Types & Mock Data ─────────────────── */
export interface DueInvoice {
  invoiceNo: string;
  invoiceDate: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  expectedClearanceDate: string;
  status: "Overdue" | "Partially Paid" | "Pending Clearance";
  category?: string;
}

export interface FeedbackNote {
  id: string;
  content: string;
  date: string;
  author: string;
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
  notes?: FeedbackNote[];
}

/* ─────────────────── Helper tone mapper ─────────────────── */
function getInvoiceStatusTone(status: string): StatusTone {
  if (status === "Overdue") return "destructive";
  if (status === "Partially Paid") return "warning";
  return "info";
}

/* ─────────────────── Main Page ─────────────────── */
export function DuePaymentsPage() {
  const [customers, setCustomers] = useState<CustomerDueRecord[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem("due_payments_customers_list");
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [filterType, setFilterType] = useState<"all" | "overdue">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const todayStr = "2026-08-04";

  // Full page view state
  const [selectedCustId, setSelectedCustId] = useState<string | null>(null);

  // Single Invoice Clear State
  const [clearingInvoice, setClearingInvoice] = useState<{ custId: string; invoiceNo: string; currentDue: number } | null>(null);
  const [clearAmountInput, setClearAmountInput] = useState("");
  const [clearMethod, setClearMethod] = useState("UPI");

  // Inline Expected Clearance Date Edit State
  const [editingInvoiceDate, setEditingInvoiceDate] = useState<{ invoiceNo: string; date: string } | null>(null);
  const [tempDateValue, setTempDateValue] = useState("");

  // New Note Feedback State
  const [newNoteText, setNewNoteText] = useState("");

  // Global "Irrespective Invoices" Pop-up State
  const [isGlobalPopupOpen, setIsGlobalPopupOpen] = useState(false);
  const [globalClearAmount, setGlobalClearAmount] = useState("");
  const [globalNextPaymentDate, setGlobalNextPaymentDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [globalPaymentMethod, setGlobalPaymentMethod] = useState("Bank Transfer");

  useEffect(() => {
    setCurrentPage(1);
  }, [q, filterType, categoryFilter]);

  // Load live due invoices from API across all transaction categories
  useEffect(() => {
    let isMounted = true;
    async function loadDueInvoices() {
      try {
        const liveDues = await unifiedInvoiceService.getDueInvoices();
        if (isMounted) {
          const customerMap = new Map<string, DueInvoice[]>();
          const customerMeta = new Map<string, { name: string; phone?: string; email?: string }>();

          (liveDues || []).forEach((inv) => {
            const custId = inv.customerId || "walkin";
            if (!customerMap.has(custId)) {
              customerMap.set(custId, []);
              customerMeta.set(custId, {
                name: inv.customerName || "Customer",
                phone: inv.customerPhone || "",
                email: inv.customerEmail || "",
              });
            }
            const dateStr = inv.invoiceDate
              ? (typeof inv.invoiceDate === "number" ? new Date(inv.invoiceDate * 1000).toISOString().split("T")[0] : String(inv.invoiceDate).split("T")[0])
              : new Date().toISOString().split("T")[0];
            const dueStr = inv.dueDate
              ? (typeof inv.dueDate === "number" ? new Date(inv.dueDate * 1000).toISOString().split("T")[0] : String(inv.dueDate).split("T")[0])
              : dateStr;

            customerMap.get(custId)!.push({
              invoiceNo: inv.invoiceNumber || inv.id,
              invoiceDate: dateStr,
              totalAmount: Number(inv.grandTotal) || 0,
              paidAmount: Number(inv.amountPaid) || 0,
              dueAmount: Number(inv.balanceDue) || 0,
              expectedClearanceDate: dueStr,
              status: inv.status === "Overdue" ? "Overdue" : inv.amountPaid > 0 ? "Partially Paid" : "Pending Clearance",
              category: inv.invoiceCategory,
            });
          });

          const freshCustomers: CustomerDueRecord[] = [];
          let sl = 1;
          customerMap.forEach((invoices, custId) => {
            const meta = customerMeta.get(custId)!;
            const totalDue = invoices.reduce((s, i) => s + i.dueAmount, 0);
            freshCustomers.push({
              id: custId,
              sl: String(sl++).padStart(2, "0"),
              customerName: meta.name,
              phone: meta.phone || "+91 98450 00000",
              email: meta.email || "",
              address: "Registered Address",
              city: "Bengaluru",
              activeDueInvoicesCount: invoices.length,
              totalDueAmount: totalDue,
              earliestExpectedClearanceDate: invoices[0]?.expectedClearanceDate || new Date().toISOString().split("T")[0],
              invoices,
            });
          });
          setCustomers(freshCustomers);
          if (typeof window !== "undefined") {
            localStorage.setItem("due_payments_customers_list", JSON.stringify(freshCustomers));
          }
        }
      } catch (err) {
        console.warn("Could not load live due invoices:", err);
      }
    }
    loadDueInvoices();
    return () => {
      isMounted = false;
    };
  }, []);

  // Overall Stats
  const stats = useMemo(() => {
    const totalDueCustomersCount = customers.filter((c) => c.totalDueAmount > 0).length;
    const totalDueValue = customers.reduce((acc, curr) => acc + curr.totalDueAmount, 0);

    const totalOverdueAmountValue = customers.reduce((acc, curr) => {
      const overdueInvoicesSum = curr.invoices
        .filter((inv) => inv.expectedClearanceDate < todayStr)
        .reduce((sum, inv) => sum + inv.dueAmount, 0);
      return acc + overdueInvoicesSum;
    }, 0);

    return {
      totalDueCustomersCount,
      totalDueValue,
      totalOverdueAmountValue,
    };
  }, [customers]);

  // Filtered & Sorted List (overdue profiles display on top)
  const filteredCustomers = useMemo(() => {
    const matches = customers.filter((c) => {
      if (c.totalDueAmount <= 0) return false;

      const matchesQuery =
        !q ||
        c.customerName.toLowerCase().includes(q.toLowerCase()) ||
        c.phone.includes(q) ||
        c.id.toLowerCase().includes(q.toLowerCase()) ||
        c.city.toLowerCase().includes(q.toLowerCase());

      if (!matchesQuery) return false;

      if (filterType === "overdue") {
        return c.earliestExpectedClearanceDate < todayStr;
      }

      if (categoryFilter !== "all") {
        const hasCategory = c.invoices.some((inv) => (inv.category || "General") === categoryFilter);
        if (!hasCategory) return false;
      }

      return true;
    });

    return matches.sort((a, b) => {
      const aOverdue = a.earliestExpectedClearanceDate < todayStr;
      const bOverdue = b.earliestExpectedClearanceDate < todayStr;
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      return a.earliestExpectedClearanceDate.localeCompare(b.earliestExpectedClearanceDate);
    });
  }, [customers, q, filterType, categoryFilter]);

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

    void unifiedInvoiceService.recordPayment(clearingInvoice.invoiceNo, {
      amount: amt,
      paymentMode: clearMethod,
      notes: "Due payments module clearance",
    }).catch((e) => console.warn("Failed recording payment via API:", e));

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

  /* ────────────── Action: Save Updated Invoice expectedClearanceDate ────────────── */
  const handleSaveInvoiceDate = (invoiceNo: string) => {
    if (!tempDateValue) {
      toast.error("Please select a valid date");
      return;
    }

    setCustomers((prev) => {
      const updated = prev.map((cust) => {
        if (cust.id !== selectedCustId) return cust;

        const updatedInvoices = cust.invoices.map((inv) => {
          if (inv.invoiceNo !== invoiceNo) return inv;
          return {
            ...inv,
            expectedClearanceDate: tempDateValue,
          };
        });

        const dates = updatedInvoices.map((i) => i.expectedClearanceDate).filter(Boolean);
        const earliest = dates.length ? dates.reduce((min, d) => (d < min ? d : min), dates[0]) : cust.earliestExpectedClearanceDate;

        return {
          ...cust,
          earliestExpectedClearanceDate: earliest,
          invoices: updatedInvoices,
        };
      });

      localStorage.setItem("due_payments_customers_list", JSON.stringify(updated));
      return updated;
    });

    toast.success(`Clearance date updated for Invoice ${invoiceNo}`);
    setEditingInvoiceDate(null);
  };

  /* ────────────── Action: Add Customer Feedback Note ────────────── */
  const handleAddNote = () => {
    if (!newNoteText.trim()) {
      toast.error("Please enter note text");
      return;
    }

    const newNoteObj = {
      id: "NTE-" + Date.now(),
      content: newNoteText.trim(),
      date: new Date().toISOString().split("T")[0] + " " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      author: "ERP Agent",
    };

    setCustomers((prev) => {
      const updated = prev.map((cust) => {
        if (cust.id !== selectedCustId) return cust;
        const existingNotes = cust.notes || [];
        return {
          ...cust,
          notes: [newNoteObj, ...existingNotes],
        };
      });

      localStorage.setItem("due_payments_customers_list", JSON.stringify(updated));
      return updated;
    });

    toast.success("Feedback note saved successfully");
    setNewNoteText("");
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

          {/* Profile Tabs */}
          <Tabs defaultValue="invoices" className="space-y-4">
            <TabsList>
              <TabsTrigger value="invoices">Active Due Invoices ({selectedCustomerRecord.invoices.length})</TabsTrigger>
              <TabsTrigger value="notes">Notes & Feedback ({selectedCustomerRecord.notes?.length || 0})</TabsTrigger>
            </TabsList>

            <TabsContent value="invoices">
              {/* Active Due Invoices List Table */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
                <div className="p-4 border-b bg-muted/40 font-bold text-sm text-foreground flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-primary" /> Active Due Invoices Breakdown
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                        <th className="px-4 py-3 font-semibold">Invoice #</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Invoice Date</th>
                        <th className="px-4 py-3 text-right font-semibold">Total Amount</th>
                        <th className="px-4 py-3 text-right font-semibold">Paid Amount</th>
                        <th className="px-4 py-3 text-right font-semibold">Due Amount</th>
                        <th className="px-4 py-3 font-semibold">Expected Clearance</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedCustomerRecord.invoices.map((inv) => (
                        <tr key={inv.invoiceNo} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{inv.invoiceNo}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border bg-muted text-foreground">
                              {inv.category || "General"}
                            </span>
                          </td>
                          <td className="px-4 py-3 tabular-nums text-xs text-muted-foreground">{formatDisplayDate(inv.invoiceDate)}</td>
                          <td className="px-4 py-3 text-right font-medium text-xs text-foreground">₹{inv.totalAmount.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-3 text-right text-xs font-medium text-emerald-600 dark:text-emerald-400">₹{inv.paidAmount.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-3 text-right text-xs font-semibold text-rose-600 dark:text-rose-400">
                            ₹{inv.dueAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-foreground">
                            {editingInvoiceDate?.invoiceNo === inv.invoiceNo ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="date"
                                  value={tempDateValue}
                                  onChange={(e) => setTempDateValue(e.target.value)}
                                  className="rounded border border-border/70 bg-background px-2 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                />
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-success hover:text-success hover:bg-success/10 cursor-pointer"
                                  onClick={() => handleSaveInvoiceDate(inv.invoiceNo)}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                                  onClick={() => setEditingInvoiceDate(null)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span>{inv.expectedClearanceDate}</span>
                                {inv.expectedClearanceDate < todayStr && (
                                  <span className="inline-flex items-center rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-black text-destructive uppercase tracking-wider border border-destructive/20 animate-pulse">
                                    Overdue
                                  </span>
                                )}
                                <button
                                  onClick={() => {
                                    setEditingInvoiceDate({ invoiceNo: inv.invoiceNo, date: inv.expectedClearanceDate });
                                    setTempDateValue(inv.expectedClearanceDate);
                                  }}
                                  className="text-muted-foreground hover:text-primary p-1 rounded hover:bg-muted/50 transition-colors cursor-pointer"
                                  title="Edit Expected Clearance Date"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </td>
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
            </TabsContent>

            <TabsContent value="notes">
              {/* Notes & Feedback Card */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <div className="p-4 border-b bg-muted/40 font-bold text-sm text-foreground flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" /> Notes & Feedback History
                </div>
                <CardContent className="p-5 space-y-4">
                  {/* Notes List */}
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {(selectedCustomerRecord.notes || []).length > 0 ? (
                      (selectedCustomerRecord.notes || []).map((note) => (
                        <div key={note.id} className="rounded-lg border bg-muted/30 p-3 space-y-1">
                          <div className="flex justify-between items-center text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">{note.author || "Agent"}</span>
                            <span>{note.date}</span>
                          </div>
                          <p className="text-sm text-foreground">{note.content}</p>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-muted-foreground text-xs">
                        No feedback notes recorded for this customer yet.
                      </div>
                    )}
                  </div>

                  {/* Add Note Form */}
                  <div className="space-y-2 border-t pt-4">
                    <div className="text-xs font-bold text-muted-foreground uppercase">Add Customer Request Feedback / Note</div>
                    <textarea
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Enter customer feedback, request details or settlement notes..."
                      className="w-full min-h-[80px] rounded-lg border border-border/70 bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                    <Button onClick={handleAddNote} size="sm" className="font-semibold gap-1.5 cursor-pointer">
                      <Plus className="h-4 w-4" /> Save Note
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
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
                  <div className="text-xs text-muted-foreground font-semibold">Total Overdue Amount Value</div>
                  <div className="text-3xl font-black text-destructive mt-1">
                    ₹{stats.totalOverdueAmountValue.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-destructive/10 text-destructive">
                  <Clock className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search & Filter Section */}
          <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search due customer name, phone, or city…"
                  className="h-10 rounded-full border-border/70 pl-9 text-xs"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <Select
                  value={categoryFilter}
                  onValueChange={(val) => {
                    setCategoryFilter(val);
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-10 w-48 bg-background text-xs">
                    <SelectValue placeholder="Category Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Product Sale">Product Sales</SelectItem>
                    <SelectItem value="Spare Part Sale">Spare Part Sales</SelectItem>
                    <SelectItem value="Combined Sale">Combined Sales</SelectItem>
                    <SelectItem value="AMC Subscription">AMC Subscriptions</SelectItem>
                    <SelectItem value="Warranty Service">Warranty Services</SelectItem>
                    <SelectItem value="Service Booking">Service Bookings</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={filterType}
                  onValueChange={(val) => {
                    setFilterType(val as "all" | "overdue");
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-10 w-44 bg-background">
                    <SelectValue placeholder="Filter Payment Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Due Payments</SelectItem>
                    <SelectItem value="overdue">Overdue Only</SelectItem>
                  </SelectContent>
                </Select>

                {/* View Mode Toggle */}
                <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                      viewMode === "table"
                        ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>Table</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("card")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                      viewMode === "card"
                        ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Cards</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Customers Table / Cards View */}
          {viewMode === "table" ? (
            <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">SL.No.</th>
                      <th className="px-4 py-3 font-semibold">Customer Name</th>
                      <th className="px-4 py-3 font-semibold">Contact Number</th>
                      <th className="px-4 py-3 font-semibold text-center">Active Due Invoices</th>
                      <th className="px-4 py-3 text-right font-semibold">Total Due Amount</th>
                      <th className="px-4 py-3 font-semibold">Expected Clearance Date</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCustomers.map((c, idx) => {
                      const serialNo = String((activePage - 1) * pageSize + idx + 1).padStart(2, "0");
                      const dateDisplay = c.earliestExpectedClearanceDate ? formatDisplayDate(c.earliestExpectedClearanceDate) : "—";
                      return (
                        <tr key={c.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{serialNo}</td>
                          <td className="px-4 py-4">
                            <div className="font-semibold text-foreground">{c.customerName}</div>
                            <div className="text-xs text-muted-foreground font-mono mt-0.5">{c.id}</div>
                          </td>
                          <td className="px-4 py-4 text-xs font-mono text-muted-foreground">{c.phone}</td>
                          <td className="px-4 py-4 text-center">
                            <Badge variant="secondary" className="font-semibold text-[10px] py-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                              {c.activeDueInvoicesCount} Due Invoices
                            </Badge>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="font-semibold text-rose-600 dark:text-rose-400">
                              ₹{c.totalDueAmount.toLocaleString("en-IN")}
                            </div>
                          </td>
                          <td className="px-4 py-4 tabular-nums text-xs text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              <span>{dateDisplay}</span>
                              {c.earliestExpectedClearanceDate < todayStr && (
                                <span className="px-1.5 py-0.5 rounded bg-destructive/10 text-destructive text-[9px] font-bold uppercase tracking-wider">
                                  Overdue
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground ml-auto"
                              onClick={() => setSelectedCustId(c.id)}
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                    {paginatedCustomers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-muted-foreground text-xs italic">
                          No due payment customers found matching current query.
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
                    <SelectTrigger className="h-7 w-[70px] bg-background border-border text-xs">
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
                        p === activePage && "bg-primary text-primary-foreground font-bold"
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
          ) : (
            <div className="space-y-4">
              {paginatedCustomers.length === 0 ? (
                <Card className="p-12 text-center text-muted-foreground border-border/70">
                  No due payment customers found.
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {paginatedCustomers.map((c) => {
                    const isOverdue = c.earliestExpectedClearanceDate < todayStr;
                    const initials = c.customerName
                      .split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    return (
                      <Card
                        key={c.id}
                        className="group overflow-hidden border-border/70 transition-all hover:border-primary/50 hover:shadow-md flex flex-col justify-between"
                      >
                        <CardContent className="p-5 space-y-4">
                          {/* Header: Avatar, Name, ID, Badges */}
                          <div className="flex items-start gap-3">
                            <Avatar className="h-10 w-10 shrink-0 border border-border/60">
                              <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-xs text-muted-foreground">{c.id}</span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                  {c.activeDueInvoicesCount} Due {c.activeDueInvoicesCount === 1 ? "Invoice" : "Invoices"}
                                </span>
                              </div>
                              <h4 className="mt-0.5 font-bold text-foreground text-sm truncate" title={c.customerName}>
                                {c.customerName}
                              </h4>
                              <p className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                                <MapPin className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                                <span>{c.city}</span>
                              </p>
                            </div>
                          </div>

                          {/* Contact Details */}
                          <div className="rounded-lg bg-muted/40 p-2.5 text-xs space-y-1">
                            <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                              <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                              <span className="truncate">{c.phone}</span>
                            </div>
                            {c.email && (
                              <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                                <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                                <span className="truncate">{c.email}</span>
                              </div>
                            )}
                          </div>

                          {/* Due Figures & Clearance Date */}
                          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/60 p-3 text-xs">
                            <div>
                              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                                Total Due
                              </span>
                              <span className="text-base font-black text-destructive">
                                ₹{c.totalDueAmount.toLocaleString("en-IN")}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                                Clearance
                              </span>
                              <div className="flex items-center justify-end gap-1 mt-0.5">
                                <span className="font-semibold text-foreground text-xs">{c.earliestExpectedClearanceDate}</span>
                                {isOverdue && (
                                  <span className="px-1.5 py-0.5 rounded bg-destructive/10 text-destructive text-[9px] font-black uppercase">
                                    Overdue
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="border-t pt-3 flex items-center justify-between">
                            <span className="text-[11px] text-muted-foreground font-mono">SL #{c.sl}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedCustId(c.id)}
                              className="h-8 gap-1.5 text-xs font-bold cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View Full Details</span>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Pagination Footer for Card View */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/70 bg-card px-4 py-3 text-xs text-muted-foreground shadow-[var(--shadow-elegant)]">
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
            </div>
          )}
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
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground/70">
                      Due Amount to Receive <span className="text-destructive">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setGlobalClearAmount(String(selectedCustomerRecord.totalDueAmount))}
                      className="text-[10px] text-primary hover:underline font-bold cursor-pointer"
                    >
                      Receive Full Due (₹{selectedCustomerRecord.totalDueAmount.toLocaleString("en-IN")})
                    </button>
                  </div>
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
