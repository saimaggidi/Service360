import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  FileText,
  IndianRupee,
  CalendarDays,
  AlertCircle,
  MoreHorizontal,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/emi")({
  head: () => ({
    meta: [
      { title: "EMI & Installments — Nexus ERP" },
      {
        name: "description",
        content: "Track customer loan installations, monthly payments, interest rates, and active schedules.",
      },
    ],
  }),
  component: EMIPage,
});

// Image-matched mock data
const initialAgreements = [
  {
    id: "EMI-4401",
    customer: "Green Valley Apartments",
    product: "SolarMax 5kW Kit",
    principal: 285000,
    monthlyEmi: 12500,
    paidMonths: 8,
    totalMonths: 24,
    nextDueDate: "2026-08-05",
    status: "On Track",
    rate: 0,
    startDate: "2025-12-05",
  },
  {
    id: "EMI-4402",
    customer: "Metro Residency",
    product: "AC Bulk Install",
    principal: 480000,
    monthlyEmi: 22000,
    paidMonths: 4,
    totalMonths: 24,
    nextDueDate: "2026-07-28",
    status: "Overdue",
    rate: 0,
    startDate: "2026-03-28",
  },
  {
    id: "EMI-4403",
    customer: "Sai Baba Medical",
    product: "Medical Refrigerator",
    principal: 168000,
    monthlyEmi: 8400,
    paidMonths: 20,
    totalMonths: 20,
    nextDueDate: "—",
    status: "Completed",
    rate: 0,
    startDate: "2024-11-01",
  },
  {
    id: "EMI-4404",
    customer: "Coastal Foods Ltd",
    product: "Deep Freezer x4",
    principal: 640000,
    monthlyEmi: 28000,
    paidMonths: 6,
    totalMonths: 24,
    nextDueDate: "2026-08-12",
    status: "On Track",
    rate: 0,
    startDate: "2026-02-12",
  },
  {
    id: "EMI-4405",
    customer: "Blue Star Hotels",
    product: "HVAC Retrofit",
    principal: 1250000,
    monthlyEmi: 42000,
    paidMonths: 14,
    totalMonths: 36,
    nextDueDate: "2026-08-01",
    status: "On Track",
    rate: 0,
    startDate: "2025-06-01",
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

const statusTone: Record<string, StatusTone> = {
  "On Track": "success",
  Completed: "muted",
  Overdue: "destructive",
};

function EMIPage() {
  const [agreements, setAgreements] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // New Agreement form drawer states
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [newPrincipal, setNewPrincipal] = useState("");
  const [newDownPayment, setNewDownPayment] = useState("");
  const [newRate, setNewRate] = useState("0");
  const [newTenure, setNewTenure] = useState("24");
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split("T")[0]);

  // Detail Repayment Schedule modal state
  const [selectedAgreement, setSelectedAgreement] = useState<any>(null);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  // Sync with storage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("emi_agreements_list");
      if (saved) {
        setAgreements(JSON.parse(saved));
      } else {
        localStorage.setItem("emi_agreements_list", JSON.stringify(initialAgreements));
        setAgreements(initialAgreements);
      }
    }
  }, []);

  const saveToStorage = (newList: any[]) => {
    setAgreements(newList);
    if (typeof window !== "undefined") {
      localStorage.setItem("emi_agreements_list", JSON.stringify(newList));
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter]);

  // Calculations for New Form (EMI formula)
  const calcPrincipal = parseFloat(newPrincipal) || 0;
  const calcDownPayment = parseFloat(newDownPayment) || 0;
  const loanAmt = Math.max(0, calcPrincipal - calcDownPayment);
  const rateAnnual = parseFloat(newRate) || 0;
  const months = parseInt(newTenure) || 24;

  let computedEmi = 0;
  let totalInterest = 0;
  if (loanAmt > 0) {
    if (rateAnnual === 0) {
      computedEmi = Math.round(loanAmt / months);
    } else {
      const r = rateAnnual / 12 / 100;
      computedEmi = Math.round((loanAmt * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
      totalInterest = Math.max(0, computedEmi * months - loanAmt);
    }
  }

  const handleCreateAgreement = () => {
    if (!newCustomer || !newProduct || calcPrincipal <= 0) {
      toast.error("Please fill in all mandatory details.");
      return;
    }

    if (calcDownPayment >= calcPrincipal) {
      toast.error("Down payment cannot exceed or equal principal amount.");
      return;
    }

    const newAg = {
      id: `EMI-${String(agreements.length + 4406)}`,
      customer: newCustomer,
      product: newProduct,
      principal: calcPrincipal,
      monthlyEmi: computedEmi,
      paidMonths: 0,
      totalMonths: months,
      nextDueDate: newStartDate,
      status: "On Track",
      rate: rateAnnual,
      startDate: newStartDate,
    };

    const updated = [newAg, ...agreements];
    saveToStorage(updated);
    setIsNewOpen(false);

    // Reset fields
    setNewCustomer("");
    setNewProduct("");
    setNewPrincipal("");
    setNewDownPayment("");
    setNewRate("0");
    setNewTenure("24");

    toast.success("New EMI scheme registered successfully!");
  };

  const handlePayInstallment = () => {
    if (!selectedAgreement) return;

    if (selectedAgreement.paidMonths >= selectedAgreement.totalMonths) {
      toast.warning("All installments are already paid.");
      return;
    }

    const updatedPaidMonths = selectedAgreement.paidMonths + 1;
    const isCompleted = updatedPaidMonths >= selectedAgreement.totalMonths;
    const newStatus = isCompleted ? "Completed" : "On Track";

    let nextDueDate = "—";
    if (!isCompleted) {
      const dateObj = new Date(selectedAgreement.nextDueDate === "—" ? selectedAgreement.startDate : selectedAgreement.nextDueDate);
      dateObj.setMonth(dateObj.getMonth() + 1);
      nextDueDate = dateObj.toISOString().split("T")[0];
    }

    const updatedAgreement = {
      ...selectedAgreement,
      paidMonths: updatedPaidMonths,
      status: newStatus,
      nextDueDate: nextDueDate,
    };

    const updatedList = agreements.map((item) => {
      if (item.id === selectedAgreement.id) {
        return updatedAgreement;
      }
      return item;
    });

    saveToStorage(updatedList);
    setSelectedAgreement(updatedAgreement);
    toast.success(`Received installation payment of ₹${selectedAgreement.monthlyEmi.toLocaleString("en-IN")}!`);
  };

  const filtered = agreements.filter((row) => {
    const matchesSearch =
      !q ||
      row.id.toLowerCase().includes(q.toLowerCase()) ||
      row.customer.toLowerCase().includes(q.toLowerCase()) ||
      row.product.toLowerCase().includes(q.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "ontrack" && row.status === "On Track") ||
      (statusFilter === "overdue" && row.status === "Overdue") ||
      (statusFilter === "completed" && row.status === "Completed");

    return matchesSearch && matchesStatus;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = filtered.slice(startIndex, endIndex);

  return (
    <AppShell
      title="EMI & Installments"
      subtitle="Customer financing, schedules and collections"
      actions={
        <AddDrawer
          title="New EMI Plan"
          open={isNewOpen}
          onOpenChange={setIsNewOpen}
          onSave={handleCreateAgreement}
          onCancel={() => setIsNewOpen(false)}
          trigger={
            <Button size="sm" onClick={() => setIsNewOpen(true)} className="cursor-pointer">
              <Plus className="h-4 w-4" />
              New EMI Plan
            </Button>
          }
        >
          <Field label="Customer Profile Name" required>
            <Input
              placeholder="Green Valley Apartments"
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
            />
          </Field>

          <Field label="Asset Covered" required>
            <Input
              placeholder="SolarMax 5kW Kit"
              value={newProduct}
              onChange={(e) => setNewProduct(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Principal Asset Value (₹)" required>
              <Input
                type="number"
                placeholder="0"
                value={newPrincipal}
                onChange={(e) => setNewPrincipal(e.target.value)}
              />
            </Field>

            <Field label="Down Payment (₹)">
              <Input
                type="number"
                placeholder="0"
                value={newDownPayment}
                onChange={(e) => setNewDownPayment(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Interest Rate">
              <Select value={newRate} onValueChange={setNewRate}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0% Interest</SelectItem>
                  <SelectItem value="10">10% p.a.</SelectItem>
                  <SelectItem value="12">12% p.a.</SelectItem>
                  <SelectItem value="15">15% p.a.</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Tenure (Months)">
              <Select value={newTenure} onValueChange={setNewTenure}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 Months</SelectItem>
                  <SelectItem value="6">6 Months</SelectItem>
                  <SelectItem value="12">12 Months</SelectItem>
                  <SelectItem value="18">18 Months</SelectItem>
                  <SelectItem value="24">24 Months</SelectItem>
                  <SelectItem value="36">36 Months</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Start Date">
              <Input
                type="date"
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
              />
            </Field>
          </div>

          {loanAmt > 0 && (
            <div className="bg-slate-50 border rounded-lg p-3 space-y-2 mt-2 text-xs">
              <h5 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Calculated Repayments</h5>
              <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                <div className="text-slate-500">Financed Loan Amount:</div>
                <div className="font-bold text-slate-900 text-right">₹{loanAmt.toLocaleString("en-IN")}</div>
                <div className="text-slate-500">Interest Payable:</div>
                <div className="font-bold text-indigo-600 text-right">₹{totalInterest.toLocaleString("en-IN")}</div>
                <div className="text-slate-500 border-t pt-1">Monthly Installment (EMI):</div>
                <div className="font-extrabold text-primary text-right border-t pt-1">₹{computedEmi.toLocaleString("en-IN")} / mo</div>
              </div>
            </div>
          )}
        </AddDrawer>
      }
    >
      {/* Stat blocks matching Leads design */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Active Plans" value="128" hint="Across 4 branches" icon={FileText} tone="primary" />
        <StatBlock label="Collection This Month" value="₹18.4L" hint="+12% MoM" icon={IndianRupee} tone="success" />
        <StatBlock label="Upcoming (7 Days)" value="₹6.2L" hint="42 installments" icon={CalendarDays} tone="info" />
        <StatBlock label="Overdue" value="₹1.9L" hint="9 accounts" icon={AlertCircle} tone="destructive" />
      </div>

      {/* Search & Filter section matching Leads design */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, agreement ID, or product name…"
              className="h-10 rounded-full border-border/70 pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 w-full rounded-md sm:w-40 bg-background border-border">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="ontrack">On Track</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => window.print()} className="h-10 text-xs border-border/70 cursor-pointer flex items-center gap-1.5 px-4 bg-background">
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Table matching Leads border, spacing, fonts & headers */}
      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">EMI #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Principal</th>
                <th className="px-4 py-3 text-right">EMI / Month</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Next Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRows.map((item) => {
                const percentage = Math.round((item.paidMonths / item.totalMonths) * 100);
                return (
                  <tr key={item.id} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-4 font-mono text-primary font-bold">{item.id}</td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-900 leading-tight">{item.customer}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 font-medium">{item.product}</div>
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-700 text-right">
                      ₹{item.principal.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-4 font-extrabold text-slate-900 text-right">
                      ₹{item.monthlyEmi.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-4 w-48">
                      <div className="flex justify-between items-center text-xs text-slate-600 font-medium mb-1.5">
                        <span>{item.paidMonths}/{item.totalMonths} paid</span>
                        <span className="font-bold text-slate-800">{percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-slate-800 h-1.5 rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-600">{item.nextDueDate}</td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={statusTone[item.status]}>{item.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-4 text-right no-print">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedAgreement(item);
                          setIsScheduleOpen(true);
                        }}
                        className="flex items-center gap-1 cursor-pointer ml-auto"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {paginatedRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-muted-foreground italic">
                    No active installation agreements found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer matching Leads exactly */}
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
              className="h-8 px-2"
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
                  "h-8 w-8 p-0",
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
              className="h-8 px-2"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Dialog: EMI Instalment Schedule / Payments */}
      <Dialog open={isScheduleOpen} onOpenChange={setIsScheduleOpen}>
        <DialogContent className="max-w-md border-slate-100 bg-card rounded-xl shadow-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-1.5">
              <FileText className="h-4.5 w-4.5 text-primary" />
              Repayment Schedule — {selectedAgreement?.id}
            </DialogTitle>
          </DialogHeader>

          {selectedAgreement && (
            <div className="space-y-4 py-1 text-slate-800 text-xs">
              {/* Header Info */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border">
                <div>
                  <span className="font-bold text-slate-500 block text-[9px] uppercase tracking-wide">Customer</span>
                  <span className="font-bold text-slate-800">{selectedAgreement.customer}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">{selectedAgreement.product}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-500 block text-[9px] uppercase tracking-wide">Installment Details</span>
                  <span className="font-extrabold text-slate-950 block">₹{selectedAgreement.monthlyEmi.toLocaleString("en-IN")} / Month</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Paid: {selectedAgreement.paidMonths} of {selectedAgreement.totalMonths} months</span>
                </div>
              </div>

              {/* Progress Summary bar */}
              <div className="bg-slate-50 p-3 rounded-lg border space-y-2">
                <div className="flex justify-between items-center font-bold text-slate-700">
                  <span>Repayment Progress</span>
                  <span>
                    ₹{(selectedAgreement.monthlyEmi * selectedAgreement.paidMonths).toLocaleString("en-IN")} / ₹{(selectedAgreement.monthlyEmi * selectedAgreement.totalMonths).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-800 h-2 transition-all duration-300"
                    style={{ width: `${Math.min(100, (selectedAgreement.paidMonths / selectedAgreement.totalMonths) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-slate-500 block">Next Due Date</span>
                    <span className="font-semibold text-slate-900">{selectedAgreement.nextDueDate}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 block">Agreement Status</span>
                    <StatusBadge tone={statusTone[selectedAgreement.status]}>{selectedAgreement.status}</StatusBadge>
                  </div>
                </div>

                <div className="border-t pt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsScheduleOpen(false)}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer"
                  >
                    Close Schedule
                  </Button>
                  {selectedAgreement.paidMonths < selectedAgreement.totalMonths && (
                    <Button
                      size="sm"
                      onClick={handlePayInstallment}
                      className="flex-1 text-xs font-bold h-9 cursor-pointer bg-slate-900 hover:bg-slate-800 text-white"
                    >
                      Collect Next Instalment
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
