
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  StatusBadge,
  AddDrawer,
  Field,
  type StatusTone,
} from "@/components/data-primitives";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Wallet,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Clock,
  FileText,
  Building,
  User,
  Calendar,
  Download,
  Check,
  X,
  LayoutGrid,
  List,
} from "lucide-react";
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";
import { toast } from "sonner";
import { cn } from "@/lib/utils";



// Initial mock seed matching new columns
const initialExpenses = [
  {
    id: "EXP-2026-001",
    date: "2026-07-20",
    category: "Travel & Fuel",
    amount: 2450,
    submittedBy: "Amit Kumar",
    expenseFor: "Technician",
    technician: "Amit Sharma",
    status: "Approved",
    description: "Fuel reimbursement for AC service visit at electronic city phase 2.",
    paymentMethod: "Cash",
    notes: "Receipt attached. Approved by Finance.",
    paidTo: "Shell Petrol Station",
    receiptAttached: "shell_fuel_receipt_102.pdf",
  },
  {
    id: "EXP-2026-002",
    date: "2026-07-24",
    category: "Spare Parts",
    amount: 18500,
    submittedBy: "Amit Kumar",
    expenseFor: "Technician",
    technician: "Rohan Das",
    status: "Pending",
    description: "Purchase of spare HVAC compressor valves & copper tubing.",
    paymentMethod: "Corporate Card",
    notes: "Requires manager signature.",
    paidTo: "Cooling Spares India Ltd",
    receiptAttached: "compressor_valves_inv.pdf",
  },
  {
    id: "EXP-2026-003",
    date: "2026-07-25",
    category: "Consumables",
    amount: 3200,
    submittedBy: "Amit Kumar",
    expenseFor: "Technician",
    technician: "Sanjay Kumar",
    status: "Approved",
    description: "Refrigerant gas cylinder (R32) refill.",
    paymentMethod: "Cash",
    notes: "Refilled from local vendor.",
    paidTo: "Venkateswara Gas Supplies",
    receiptAttached: "r32_refill_receipt.jpg",
  },
  {
    id: "EXP-2026-004",
    date: "2026-07-26",
    category: "Operations",
    amount: 45000,
    submittedBy: "Amit Kumar",
    expenseFor: "Office",
    technician: "",
    status: "Pending",
    description: "Office server rack battery backup ups unit.",
    paymentMethod: "Bank Transfer",
    notes: "Pending manager clearance.",
    paidTo: "APC Systems distributor",
    receiptAttached: "ups_unit_order_spec.pdf",
  },
  {
    id: "EXP-2026-005",
    date: "2026-07-26",
    category: "Marketing",
    amount: 12000,
    submittedBy: "Amit Kumar",
    expenseFor: "Office",
    technician: "",
    status: "Rejected",
    description: "Local print leaflets and service flyers.",
    paymentMethod: "Reimbursement",
    notes: "Rejected due to lack of standard purchase invoice.",
    paidTo: "QuickPrint Flex Graphics",
    receiptAttached: "",
  },
  {
    id: "EXP-2026-006",
    date: "2026-07-27",
    category: "Rent & Utilities",
    amount: 65000,
    submittedBy: "Amit Kumar",
    expenseFor: "Office",
    technician: "",
    status: "Approved",
    description: "Office high-speed fiber internet & electricity bill.",
    paymentMethod: "Bank Transfer",
    notes: "Cleared directly.",
    paidTo: "Bescom & Act Fibernet",
    receiptAttached: "act_bill_july.pdf",
  },
];

function StatBlock({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: any;
  tone: "primary" | "success" | "info" | "warning" | "destructive";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning-foreground",
    destructive: "bg-destructive/10 text-destructive",
  };

  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const statusToneMap: Record<string, StatusTone> = {
  Approved: "success",
  Pending: "warning",
  Rejected: "destructive",
};

export function ExpensesPage() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");

  const activeFilterCount = (statusFilter !== "All" ? 1 : 0) + (categoryFilter !== "All" ? 1 : 0);

  // Form states matching user request sequence
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
  const [newCategory, setNewCategory] = useState("Travel & Fuel");
  const [newAmount, setNewAmount] = useState("");
  const [newPaymentMethod, setNewPaymentMethod] = useState("Cash");
  const [newExpenseFor, setNewExpenseFor] = useState("Office");
  const [newTechnician, setNewTechnician] = useState("Amit Sharma");
  const [newPaidTo, setNewPaidTo] = useState("");
  const [newSubmittedBy] = useState("Amit Kumar"); // Auto-filled with logged-in user
  const [newDescription, setNewDescription] = useState("");
  const [receiptAttached, setReceiptAttached] = useState<File | null>(null);

  // Detail Modal states
  const [selectedExpense, setSelectedExpense] = useState<any>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);

  // Synchronize with local storage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("expenses_list");
      if (saved) {
        setExpenses(JSON.parse(saved));
      } else {
        localStorage.setItem("expenses_list", JSON.stringify(initialExpenses));
        setExpenses(initialExpenses);
      }
    }
  }, []);

  const saveToStorage = (newList: any[]) => {
    setExpenses(newList);
    if (typeof window !== "undefined") {
      localStorage.setItem("expenses_list", JSON.stringify(newList));
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, categoryFilter]);

  // KPI Calculations
  const totalAmount = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const approvedAmount = expenses
    .filter((e) => e.status === "Approved")
    .reduce((acc, curr) => acc + curr.amount, 0);
  const pendingCount = expenses.filter((e) => e.status === "Pending").length;
  const rejectedAmount = expenses
    .filter((e) => e.status === "Rejected")
    .reduce((acc, curr) => acc + curr.amount, 0);

  // Filtering
  const filtered = expenses.filter((row) => {
    const matchesSearch =
      !search ||
      row.id.toLowerCase().includes(search.toLowerCase()) ||
      row.submittedBy.toLowerCase().includes(search.toLowerCase()) ||
      (row.technician && row.technician.toLowerCase().includes(search.toLowerCase())) ||
      row.description.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === "All" || row.status === statusFilter;
    const matchesCategory = categoryFilter === "All" || row.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = filtered.slice(startIndex, endIndex);

  const handleCreateClaim = () => {
    if (!newAmount) {
      toast.error("Please enter a valid expense Amount.");
      return;
    }

    const amt = parseFloat(newAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }

    const newClaim = {
      id: `EXP-2026-${String(expenses.length + 1).padStart(3, "0")}`,
      date: newDate,
      category: newCategory,
      amount: amt,
      submittedBy: newSubmittedBy, // Amit Kumar
      expenseFor: newExpenseFor,
      technician: newExpenseFor === "Technician" ? newTechnician : "",
      status: "Pending",
      description: newDescription,
      paymentMethod: newPaymentMethod,
      notes: "Submitted via expense request portal.",
      paidTo: newPaidTo.trim(),
      receiptAttached: receiptAttached ? receiptAttached.name : "",
      receiptUrl: receiptAttached ? URL.createObjectURL(receiptAttached) : "",
    };

    const updated = [newClaim, ...expenses];
    saveToStorage(updated);
    setIsNewOpen(false);

    // Reset fields
    setNewDate(new Date().toISOString().split("T")[0]);
    setNewCategory("Travel & Fuel");
    setNewAmount("");
    setNewPaymentMethod("Cash");
    setNewExpenseFor("Office");
    setNewTechnician("Amit Sharma");
    setNewPaidTo("");
    setNewDescription("");
    setReceiptAttached(null);

    toast.success("Expense claim submitted successfully!");
  };

  const handleApprove = (id: string) => {
    const updated = expenses.map((e) => {
      if (e.id === id) {
        return {
          ...e,
          status: "Approved",
          notes: `Approved on ${new Date().toLocaleDateString("en-IN")} at ${new Date().toLocaleTimeString("en-IN")}.`,
        };
      }
      return e;
    });
    saveToStorage(updated);
    setIsDetailOpen(false);
    setShowRejectInput(false);
    setRejectReason("");
    toast.success("Expense claim approved successfully!");
  };

  const handleRejectSubmit = () => {
    if (!rejectReason) {
      toast.error("Please enter a rejection reason.");
      return;
    }
    const updated = expenses.map((e) => {
      if (e.id === selectedExpense.id) {
        return {
          ...e,
          status: "Rejected",
          notes: `Rejected: ${rejectReason}`,
        };
      }
      return e;
    });
    saveToStorage(updated);
    setIsDetailOpen(false);
    setShowRejectInput(false);
    setRejectReason("");
    toast.error("Expense claim has been rejected.");
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <AppShell
      title="Expenses & Claims"
      subtitle="Track employee expense claims, travel reimbursements, and parts sourcing costs."
      actions={
        <AddDrawer
          title="New Expense Claim"
          open={isNewOpen}
          onOpenChange={setIsNewOpen}
          onSave={handleCreateClaim}
          onCancel={() => setIsNewOpen(false)}
          trigger={
            <Button size="sm" onClick={() => setIsNewOpen(true)} className="cursor-pointer">
              <Plus className="h-4 w-4 mr-1" />
              New Expense Claim
            </Button>
          }
        >
          <div className="space-y-4">
            {/* Section 1: Basic Information */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-4 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-500">1. Basic Information</h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Expense Date" required>
                  <Input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                  />
                </Field>

                <Field label="Payment Mode" required>
                  <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="Corporate Card">Corporate Card</SelectItem>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                      <SelectItem value="Reimbursement">Reimbursement</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Expense Category" required>
                  <Select value={newCategory} onValueChange={setNewCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Travel & Fuel">Travel & Fuel</SelectItem>
                      <SelectItem value="Spare Parts">Spare Parts</SelectItem>
                      <SelectItem value="Consumables">Consumables</SelectItem>
                      <SelectItem value="Operations">Operations</SelectItem>
                      <SelectItem value="Marketing">Marketing</SelectItem>
                      <SelectItem value="Rent & Utilities">Rent & Utilities</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Amount (₹)" required>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                  />
                </Field>
              </div>
            </div>

            {/* Section 2: Allocation & Beneficiary */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-4 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-500">2. Allocation & Payout</h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Expense For" required>
                  <Select value={newExpenseFor} onValueChange={setNewExpenseFor}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Office">Office</SelectItem>
                      <SelectItem value="Technician">Technician</SelectItem>
                      <SelectItem value="Operations">Operations</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                {newExpenseFor === "Technician" ? (
                  <Field label="Select Technician" required>
                    <Select value={newTechnician} onValueChange={setNewTechnician}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Amit Sharma">Amit Sharma</SelectItem>
                        <SelectItem value="Rohan Das">Rohan Das</SelectItem>
                        <SelectItem value="Sanjay Kumar">Sanjay Kumar</SelectItem>
                        <SelectItem value="Preeti Singh">Preeti Singh</SelectItem>
                        <SelectItem value="Siddharth Roy">Siddharth Roy</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                ) : (
                  <div className="flex items-center text-[10px] text-muted-foreground italic pl-1 pt-6">
                    Billed to corporate office
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Paid To (Vendor)">
                  <Input
                    placeholder="Local supplier name"
                    value={newPaidTo}
                    onChange={(e) => setNewPaidTo(e.target.value)}
                  />
                </Field>

                <Field label="Paid By (Logged-in User)">
                  <Input
                    value={newSubmittedBy}
                    readOnly
                    className="bg-slate-100/60 cursor-not-allowed select-none text-slate-500 font-medium"
                  />
                </Field>
              </div>
            </div>

            {/* Section 3: Justification & Attachments */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-4 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-500">3. Proof & Remarks</h3>
              </div>

              <Field label="Remark / Justification">
                <Textarea
                  placeholder="Enter details or notes regarding this expense..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  rows={2}
                />
              </Field>

              <Field label="Attach Bill / Receipt">
                <div className="border border-dashed border-slate-300 rounded-lg p-4 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100/50 cursor-pointer transition-colors text-center relative">
                  <Download className="h-5 w-5 text-slate-400 mb-1.5 rotate-180" />
                  <span className="text-[11px] font-semibold text-slate-700">Click to upload bill file</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">PDF, PNG, JPG files up to 5MB</span>
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        setReceiptAttached(e.target.files[0]);
                        toast.info(`Bill attached: ${e.target.files[0].name}`);
                      }
                    }}
                  />
                  {receiptAttached && (
                    <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-semibold animate-in fade-in">
                      <Check className="h-3 w-3" />
                      {receiptAttached.name}
                    </div>
                  )}
                </div>
              </Field>
            </div>
          </div>
        </AddDrawer>
      }
    >
      {/* Stat Blocks matching Leads style */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Total Logged" value={`₹${totalAmount.toLocaleString("en-IN")}`} hint={`${expenses.length} claims submitted`} icon={Wallet} tone="primary" />
        <StatBlock label="Approved Claims" value={`₹${approvedAmount.toLocaleString("en-IN")}`} hint="Cleared for payout" icon={CheckCircle2} tone="success" />
        <StatBlock label="Pending Claims" value={String(pendingCount)} hint="Awaiting authorization" icon={Clock} tone="warning" />
        <StatBlock label="Rejected Claims" value={`₹${rejectedAmount.toLocaleString("en-IN")}`} hint="Rejected invoices" icon={AlertCircle} tone="destructive" />
      </div>

      {/* Search & Expandable Filters */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee, technician, category..."
              className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            <Button
              variant="outline"
              onClick={handleExportPDF}
              className="h-9 text-xs border-border/70 cursor-pointer flex items-center gap-1.5 px-3 bg-background shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export</span>
            </Button>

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

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={() => {
            setStatusFilter("All");
            setCategoryFilter("All");
          }}
          cols={2}
        >
          <FilterField label="Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Status</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Category">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 w-full bg-background border-border text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                <SelectItem value="Travel & Fuel">Travel & Fuel</SelectItem>
                <SelectItem value="Spare Parts">Spare Parts</SelectItem>
                <SelectItem value="Consumables">Consumables</SelectItem>
                <SelectItem value="Operations">Operations</SelectItem>
                <SelectItem value="Marketing">Marketing</SelectItem>
                <SelectItem value="Rent & Utilities">Rent & Utilities</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* Table View */}
      {viewMode === "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Claim ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Expense For</th>
                  <th className="px-4 py-3">Technician</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right no-print">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((e) => (
                  <tr key={e.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-4 font-mono text-primary font-bold">{e.id}</td>
                    <td className="px-4 py-4 text-muted-foreground">{e.date}</td>
                    <td className="px-4 py-4">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border text-[10px]">
                        {e.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-slate-600 font-medium">{e.expenseFor || "Office"}</td>
                    <td className="px-4 py-4 text-slate-800 font-semibold">{e.technician || "-"}</td>
                    <td className="px-4 py-4 font-extrabold text-slate-900 text-right">
                      ₹{e.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-4 text-right no-print">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedExpense(e);
                          setIsDetailOpen(true);
                        }}
                        className="flex items-center gap-1 cursor-pointer ml-auto"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
                {paginatedRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-muted-foreground italic">
                      No matching expense claims found.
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
                    p === activePage && "bg-primary text-primary-foreground",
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

      {/* Card View */}
      {viewMode === "card" && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedRows.map((e) => (
              <Card
                key={e.id}
                className="overflow-hidden border border-border/70 hover:border-primary/40 transition shadow-[var(--shadow-elegant)] hover:shadow-md cursor-pointer bg-card flex flex-col justify-between"
                onClick={() => {
                  setSelectedExpense(e);
                  setIsDetailOpen(true);
                }}
              >
                <div>
                  <div className="bg-muted/40 p-4 border-b border-border/50 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-bold text-primary">{e.id}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{e.date}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block px-2 py-0.5 rounded bg-muted text-foreground font-semibold border text-[10px]">
                        {e.category}
                      </span>
                      <StatusBadge tone={e.status === "Approved" ? "success" : e.status === "Pending" ? "warning" : "destructive"}>
                        {e.status}
                      </StatusBadge>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-muted-foreground">Claim Amount</span>
                      <span className="text-lg font-black text-foreground">₹{e.amount.toLocaleString("en-IN")}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Expense For</span>
                        <span className="font-medium text-foreground">{e.expenseFor || "Office"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Technician</span>
                        <span className="font-semibold text-foreground truncate block">{e.technician || "—"}</span>
                      </div>
                    </div>

                    {e.description && (
                      <div className="text-xs text-muted-foreground bg-muted/20 p-2 rounded border border-border/40 line-clamp-2">
                        {e.description}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="truncate">{e.paymentMethod || "Bank Transfer"}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(evt) => {
                        evt.stopPropagation();
                        setSelectedExpense(e);
                        setIsDetailOpen(true);
                      }}
                      className="h-7 text-xs font-semibold gap-1 cursor-pointer"
                    >
                      <Eye className="h-3 w-3" /> View
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

            {paginatedRows.length === 0 && (
              <div className="col-span-full p-12 text-center text-muted-foreground border rounded-xl bg-card">
                <Wallet className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm font-medium">No matching expense claims found.</p>
              </div>
            )}
          </div>

          {/* Pagination Footer for Card View */}
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-xs text-muted-foreground">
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
                      p === activePage && "bg-primary text-primary-foreground",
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
        </div>
      )}

      {/* Expense Detail dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-md border-border bg-card max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-1.5">
              <FileText className="h-4.5 w-4.5 text-primary" />
              Expense Claim Details
            </DialogTitle>
          </DialogHeader>

          {selectedExpense && (
            <div className="space-y-4 py-1 text-slate-800 text-xs">
              {/* Top Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Claim Reference ID</span>
                  <span className="font-mono font-bold block text-slate-900">{selectedExpense.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Status</span>
                  <StatusBadge tone={statusToneMap[selectedExpense.status]}>{selectedExpense.status}</StatusBadge>
                </div>
              </div>

              {/* Grid Info */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 border-b pb-3">
                  <div className="flex gap-2">
                    <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-500 block">Submitted / Paid By</span>
                      <span className="font-semibold text-slate-900">{selectedExpense.submittedBy}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-500 block">Expense Date</span>
                      <span className="font-semibold text-slate-900">{selectedExpense.date}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-b pb-3">
                  <div className="flex gap-2">
                    <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-500 block">Expense For</span>
                      <span className="font-semibold text-slate-900">
                        {selectedExpense.expenseFor === "Technician" ? (
                          <span>Technician: {selectedExpense.technician}</span>
                        ) : (
                          selectedExpense.expenseFor || "Office"
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Wallet className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-500 block">Payment Method</span>
                      <span className="font-semibold text-slate-900">{selectedExpense.paymentMethod}</span>
                    </div>
                  </div>
                </div>

                <div className="border-b pb-3">
                  <span className="font-bold text-slate-500 block">Claim Category</span>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border text-[10px]">
                    {selectedExpense.category}
                  </span>
                </div>

                {selectedExpense.paidTo && (
                  <div className="border-b pb-3 animate-in fade-in">
                    <span className="font-bold text-slate-500 block">Paid To (Vendor)</span>
                    <span className="font-semibold text-slate-900">{selectedExpense.paidTo}</span>
                  </div>
                )}

                {selectedExpense.receiptAttached && (
                  <div className="border-b pb-3 animate-in fade-in">
                    <span className="font-bold text-slate-500 block mb-2">Receipt / Bill Attachment</span>
                    
                    {/* Visual paper receipt layout */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 shadow-sm relative overflow-hidden font-mono text-[10px] text-slate-600 space-y-2">
                      <div className="absolute top-0 right-0 bg-primary/10 text-primary px-2.5 py-1 rounded-bl-xl text-[9px] font-sans font-bold uppercase tracking-wider">
                        Receipt
                      </div>
                      
                      <div className="border-b border-dashed border-slate-300 pb-2.5">
                        <div className="font-sans font-black text-xs text-slate-900 uppercase tracking-tight flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <span>EXPENSE RECEIPT</span>
                        </div>
                        <div className="text-[9px] text-slate-400 font-sans mt-0.5">Date: {selectedExpense.date}</div>
                      </div>

                      <div className="space-y-1.5 font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Claim ID:</span>
                          <span className="font-bold text-slate-950">{selectedExpense.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Merchant/Vendor:</span>
                          <span className="font-bold text-slate-950">{selectedExpense.paidTo || "Standard Cash Vendor"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Claim Category:</span>
                          <span className="font-bold text-slate-950">{selectedExpense.category}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Claimed By:</span>
                          <span className="font-bold text-slate-950">{selectedExpense.submittedBy}</span>
                        </div>
                        {selectedExpense.technician && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Technician:</span>
                            <span className="font-bold text-slate-950">{selectedExpense.technician}</span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-dashed border-slate-300 pt-2 mt-2 text-slate-900 text-xs font-bold font-sans">
                          <span>RECEIPT TOTAL:</span>
                          <span className="text-primary">₹{selectedExpense.amount.toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-center gap-1.5 bg-white border border-slate-200 p-2 rounded-lg text-slate-700 font-sans font-semibold text-[10px] shadow-sm">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate max-w-[200px]">{selectedExpense.receiptAttached}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="border-b pb-3">
                  <span className="font-bold text-slate-500 block">Remark / Justification</span>
                  <p className="text-slate-700 leading-relaxed mt-1">{selectedExpense.description || "No description provided."}</p>
                </div>

                <div className="border-b pb-3">
                  <span className="font-bold text-slate-500 block">Audit Logs / Remarks</span>
                  <p className="text-slate-600 italic mt-1 font-mono text-[11px]">{selectedExpense.notes}</p>
                </div>

                <div className="bg-primary/5 rounded-lg border border-primary/10 p-3 flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">Total Claim Amount</span>
                  <span className="font-black text-sm text-primary">
                    ₹{selectedExpense.amount.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Bottom Section: Bill / Receipt Image Preview */}
                {selectedExpense.receiptAttached && (
                  <div className="pt-3 border-t mt-3 animate-in fade-in">
                    <span className="font-bold text-slate-500 block mb-2 text-xs">Bill Receipt Document Preview</span>
                    <div className="rounded-xl border border-slate-200 bg-slate-100 p-3 flex flex-col items-center justify-center relative overflow-hidden group min-h-[160px]">
                      {selectedExpense.receiptUrl ? (
                        <div className="w-full text-center relative group">
                          <img
                            src={selectedExpense.receiptUrl}
                            alt="Uploaded Bill Receipt"
                            className="max-h-56 w-full object-contain rounded-lg shadow-sm border bg-white p-1"
                          />
                          <span className="text-[10px] text-slate-500 font-semibold mt-2 block">{selectedExpense.receiptAttached}</span>
                          
                          {/* Hover overlay to update image */}
                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                            <Button variant="secondary" size="sm" className="relative cursor-pointer">
                              <Plus className="h-3 w-3 mr-1" />
                              Update Bill Image
                              <input
                                type="file"
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                onChange={(ev) => {
                                  if (ev.target.files && ev.target.files.length > 0) {
                                    const file = ev.target.files[0];
                                    const localUrl = URL.createObjectURL(file);
                                    
                                    // Update state & localStorage
                                    const updated = expenses.map(item => {
                                      if (item.id === selectedExpense.id) {
                                        return {
                                          ...item,
                                          receiptAttached: file.name,
                                          receiptUrl: localUrl
                                        };
                                      }
                                      return item;
                                    });
                                    saveToStorage(updated);
                                    setSelectedExpense({
                                      ...selectedExpense,
                                      receiptAttached: file.name,
                                      receiptUrl: localUrl
                                    });
                                    toast.success("Receipt image updated successfully!");
                                  }
                                }}
                              />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full flex flex-col items-center justify-center text-center text-slate-400">
                          <div className="w-28 h-36 bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col justify-between p-3 font-mono text-[6px] text-slate-500 hover:scale-105 transition-transform duration-150">
                            <div className="border-b pb-1 font-sans font-black text-[7px] text-slate-800 text-center">RECEIPT</div>
                            <div className="space-y-1 mt-2">
                              <div className="flex justify-between"><span>CLAIM ID:</span><span className="font-sans font-bold">{selectedExpense.id}</span></div>
                              <div className="flex justify-between"><span>TOTAL:</span><span className="font-sans font-bold">₹{selectedExpense.amount}</span></div>
                              <div className="flex justify-between"><span>BY:</span><span className="font-sans font-bold">Amit Kumar</span></div>
                            </div>
                            <div className="border-t border-dashed pt-2 mt-4 font-sans font-black text-slate-800 text-center text-[7px]">NEXUS ERP SYSTEM</div>
                          </div>
                          <span className="text-[10px] text-slate-700 font-bold mt-3 block">{selectedExpense.receiptAttached}</span>
                          
                          <Button variant="outline" size="sm" className="mt-2 relative cursor-pointer text-[10px] h-7">
                            <Plus className="h-3 w-3 mr-1" />
                            Upload Bill Image
                            <input
                              type="file"
                              className="absolute inset-0 opacity-0 cursor-pointer"
                              onChange={(ev) => {
                                if (ev.target.files && ev.target.files.length > 0) {
                                  const file = ev.target.files[0];
                                  const localUrl = URL.createObjectURL(file);
                                  
                                  // Update state & localStorage
                                  const updated = expenses.map(item => {
                                    if (item.id === selectedExpense.id) {
                                      return {
                                        ...item,
                                        receiptAttached: file.name,
                                        receiptUrl: localUrl
                                      };
                                    }
                                    return item;
                                  });
                                  saveToStorage(updated);
                                  setSelectedExpense({
                                    ...selectedExpense,
                                    receiptAttached: file.name,
                                    receiptUrl: localUrl
                                  });
                                  toast.success("Receipt image uploaded successfully!");
                                }
                              }}
                            />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Rejection input overlay */}
              {showRejectInput && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-2">
                  <label className="font-bold text-red-800 block">Rejection Reason *</label>
                  <Input
                    placeholder="Enter reason for rejecting this cost..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="h-8 text-xs bg-white border-red-300"
                  />
                  <div className="flex justify-end gap-1.5 pt-1">
                    <Button variant="ghost" size="sm" onClick={() => setShowRejectInput(false)} className="text-slate-500 text-[10px] cursor-pointer">
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleRejectSubmit} className="bg-destructive hover:bg-destructive/90 text-white text-[10px] cursor-pointer">
                      Confirm Rejection
                    </Button>
                  </div>
                </div>
              )}

              {/* Foot actions */}
              {!showRejectInput && selectedExpense.status === "Pending" && (
                <DialogFooter className="flex gap-2 pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowRejectInput(true)}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1 text-destructive hover:bg-red-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject Claim
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleApprove(selectedExpense.id)}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1 bg-emerald-600 hover:bg-emerald-600/90 text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve Claim
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
